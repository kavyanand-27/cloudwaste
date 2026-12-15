import { normalizeToUtcMidnight } from '../utils/date.js';
import { ANALYSIS_THRESHOLDS } from '../config/analysisThresholds.js';
import { inTransaction } from '../utils/transaction.js';
import { withFreshness, RIGHTSIZING_VERSION } from './freshness.js';
import Resource from '../models/Resource.js';
import UsageMetric from '../models/UsageMetric.js';
import Recommendation from '../models/Recommendation.js';
import { verifyResourceOwnership } from './resource.service.js';
import { analyzeHistoricalUtilization } from './utilizationAnalysis.service.js';
import { classifyResourceUtilization } from './classification.service.js';
import { generateRecommendation } from './recommendation.service.js';
import { AppError } from '../utils/AppError.js';

const persistRecommendation = async (ownerId, resourceId, rec, session) => {
  const existingActive = await Recommendation.findOne({
    owner: ownerId,
    resource: resourceId,
    isActive: true,
  }).session(session);

  const payload = {
    configurationKey: rec.configurationKey,
    rightsizingVersion: RIGHTSIZING_VERSION,
    inputRevision: rec.inputRevision,
    analysisPeriod: rec.analysisPeriod,
    owner: ownerId,
    resource: resourceId,
    classification: rec.classification,
    recommendedAction: rec.recommendedAction,
    explanation: rec.explanation,
    heuristicConfidenceScore: rec.heuristicConfidenceScore,
    currentMonthlyCost: rec.currentMonthlyCost,
    estimatedOptimizedMonthlyCost: rec.estimatedOptimizedMonthlyCost,
    estimatedMonthlySavings: rec.potentialMonthlySavings,
    estimatedAnnualSavings: rec.potentialAnnualSavings,
    savingsPercent: rec.savingsPercent,
    suggestedInstanceType: rec.suggestedInstance,
    currentInstanceType: rec.currentInstance,
    riskLevel: rec.riskLevel,
    priorityScore: rec.priorityScore,
    implementationEffort: rec.implementationEffort,
    projectedUtilization: rec.projectedUtilization,
    pricingAssumptions: rec.pricingAssumptions,
    warnings: rec.warnings,
    advisoryOnly: true,
    evidence: rec.evidence,
    completeness: rec.completeness,
    confidenceNote: rec.confidenceNote,
    analyzedAt: new Date(),
    isActive: true,
  };

  if (existingActive) {
    const materiallyChanged =
      existingActive.configurationKey !== rec.configurationKey ||
      (rec.classification === 'UNDERUTILIZED' && existingActive.rightsizingVersion !== RIGHTSIZING_VERSION) ||
      existingActive.classification !== rec.classification ||
      existingActive.suggestedInstanceType !== rec.suggestedInstance;

    if (!materiallyChanged) {
      Object.assign(existingActive, payload);
      await existingActive.save({ session });
      return existingActive;
    }

    existingActive.isActive = false;
    await existingActive.save({ session });
  }

  return new Recommendation({
    ...payload,
    actionStatus: 'Pending',
  }).save({ session });
};

export const analyzeSingleResource = (resourceId, ownerId, options = {}) =>
  inTransaction(async (session) => {
    const resource = await verifyResourceOwnership(resourceId, ownerId, session);
    const endDate = normalizeToUtcMidnight(options.endDate ?? new Date());
    const days = options.windowDays ?? options.thresholds?.ANALYSIS_WINDOW_DAYS ?? ANALYSIS_THRESHOLDS.ANALYSIS_WINDOW_DAYS;
    const start = new Date(+endDate - (days - 1) * 86400000);
    const metrics = await UsageMetric.find({ resource: resourceId, date: { $gte: start, $lte: endDate } })
      .select('date cpuUtilizationPercent memoryUtilizationPercent').sort({ date: 1 }).session(session).lean();
    const analysis = analyzeHistoricalUtilization(metrics, { ...options, endDate });
    const decision = generateRecommendation(classifyResourceUtilization(analysis), analysis, resource);
    const saved = await persistRecommendation(ownerId, resourceId, {
      ...decision,
      configurationKey: JSON.stringify([resource.cloudProvider, resource.region, resource.instanceType,
        resource.resourceType, resource.vcpuCount, resource.memoryCapacityGb, resource.environment, resource.monthlyCostUsd]),
      inputRevision: resource.inputRevision,
      analysisPeriod: analysis.period,
    }, session);
    return analysisResponse(resource, saved);
  }, key => key?.owner === 1 && key.resource === 1);

function analysisResponse(resource, saved) {
  const recommendation = withFreshness(saved, resource);
  return {
    resource,
    isStale: recommendation.isStale,
    analysisPeriod: saved.analysisPeriod,
    completeness: saved.completeness,
    statistics: saved.evidence && { cpu: saved.evidence.cpu, memory: saved.evidence.memory },
    recommendation,
  };
}

export const analyzeAllUserResources = async (ownerId, options = {}) => {
  const resources = await Resource.find({ owner: ownerId }).select('_id').sort({ _id: 1 }).lean();
  const outcomes = new Array(resources.length);
  let cursor = 0;
  async function worker() {
    while (cursor < resources.length) {
      const index = cursor++;
      const resourceId = String(resources[index]._id);
      try {
        outcomes[index] = { result: await analyzeSingleResource(resourceId, ownerId, options) };
      } catch {
        outcomes[index] = { failure: { resourceId, message: 'Analysis failed. Refresh and retry this resource.' } };
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(3, resources.length) }, worker));
  const results = outcomes.filter(row => row.result).map(row => row.result);
  const failures = outcomes.filter(row => row.failure).map(row => row.failure);
  return { analyzedCount: results.length, failedCount: failures.length, failures, results };
};

export const getLatestResourceAnalysis = async (resourceId, ownerId) => {
  const activeRec = await Recommendation.findOne({ owner: ownerId, resource: resourceId, isActive: true });
  const resource = await verifyResourceOwnership(resourceId, ownerId);
  if (!activeRec) throw new AppError('No analysis found for this resource. Run analysis first.', 404);
  return analysisResponse(resource, activeRec);
};
