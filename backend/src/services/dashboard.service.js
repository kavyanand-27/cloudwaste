import { dashboardRows } from './freshness.js';
import Resource from '../models/Resource.js';
import UsageMetric from '../models/UsageMetric.js';
import Recommendation from '../models/Recommendation.js';
import { CLASSIFICATIONS } from './classification.service.js';
import { normalizeToUtcMidnight } from '../utils/date.js';

const OPTIMIZABLE_CLASSIFICATIONS = new Set([
  CLASSIFICATIONS.IDLE,
  CLASSIFICATIONS.UNDERUTILIZED,
  CLASSIFICATIONS.BURSTY,
  CLASSIFICATIONS.OVERLOADED,
]);

export const getDashboardSummary = async (ownerId) => {
  const rows = await Recommendation.find({ owner: ownerId, isActive: true })
    .sort({ analyzedAt: -1, _id: -1 }).lean();
  const resources = await Resource.find({ owner: ownerId });
  const { current: activeRecommendations, staleResources } = dashboardRows(resources, rows);

  const totalResources = resources.length;
  const analyzedResources = activeRecommendations.length;

  let currentMonthlySpending = 0;
  const providerDistribution = {};
  const spendingByProvider = {};

  for (const r of resources) {
    const cost = Number(r.monthlyCostUsd) || 0;
    currentMonthlySpending += cost;
    providerDistribution[r.cloudProvider] = (providerDistribution[r.cloudProvider] || 0) + 1;
    spendingByProvider[r.cloudProvider] = Number(
      ((spendingByProvider[r.cloudProvider] || 0) + cost).toFixed(2)
    );
  }
  currentMonthlySpending = Number(currentMonthlySpending.toFixed(2));

  const classificationDistribution = {};
  const riskDistribution = { Low: 0, Medium: 0, High: 0 };
  const savingsByProvider = {};

  let resourcesRequiringOptimization = 0;
  let rightsizingMonthlySavings = 0;
  let conditionalIdleMonthlySavings = 0;
  let userMarkedImplementedMonthlyEstimate = 0;

  for (const rec of activeRecommendations) {
    classificationDistribution[rec.classification] =
      (classificationDistribution[rec.classification] || 0) + 1;

    if (riskDistribution[rec.riskLevel] !== undefined) {
      riskDistribution[rec.riskLevel] += 1;
    }

    if (['Pending', 'Accepted'].includes(rec.actionStatus) && OPTIMIZABLE_CLASSIFICATIONS.has(rec.classification)) {
      resourcesRequiringOptimization += 1;
    }

    const savings = Number(rec.estimatedMonthlySavings) || 0;
    const provider = rec.resource?.cloudProvider;

    if (rec.actionStatus === 'Implemented') {
      userMarkedImplementedMonthlyEstimate += savings;
    } else if (['Pending', 'Accepted'].includes(rec.actionStatus)) {
      if (rec.classification === CLASSIFICATIONS.IDLE) {
        conditionalIdleMonthlySavings += savings;
      } else if (rec.classification === CLASSIFICATIONS.UNDERUTILIZED) {
        rightsizingMonthlySavings += savings;
      }
      if (provider && savings > 0) {
        savingsByProvider[provider] = Number(
          ((savingsByProvider[provider] || 0) + savings).toFixed(2)
        );
      }
    }
  }

  rightsizingMonthlySavings = Number(rightsizingMonthlySavings.toFixed(2));
  conditionalIdleMonthlySavings = Number(conditionalIdleMonthlySavings.toFixed(2));
  userMarkedImplementedMonthlyEstimate = Number(userMarkedImplementedMonthlyEstimate.toFixed(2));

  const potentialMonthlySavings = Number(
    (rightsizingMonthlySavings + conditionalIdleMonthlySavings).toFixed(2)
  );
  const potentialAnnualSavings = Number((potentialMonthlySavings * 12).toFixed(2));
  const estimatedOptimizedMonthlySpending = Number(
    Math.max(0, currentMonthlySpending - potentialMonthlySavings).toFixed(2)
  );

  const topOptimizationOpportunities = activeRecommendations
    .filter(
      (r) =>
        (r.actionStatus === 'Pending' || r.actionStatus === 'Accepted') &&
        r.estimatedMonthlySavings > 0
    )
    .sort((a, b) => b.priorityScore - a.priorityScore)
    .slice(0, 5);

  const recentAnalyses = [...activeRecommendations]
    .sort((a, b) => new Date(b.analyzedAt) - new Date(a.analyzedAt))
    .slice(0, 5);

  return {
    totalResources,
    staleResources,
    analyzedResources,
    resourcesRequiringOptimization,
    spending: {
      currentMonthlySpending,
      estimatedOptimizedMonthlySpending,
      potentialMonthlySavings,
      potentialAnnualSavings,
      rightsizingMonthlySavings,
      conditionalIdleMonthlySavings,
      userMarkedImplementedMonthlyEstimate,
      savingsNote:
        'Estimated savings are advisory (Pending/Accepted) and exclude Dismissed and Implemented items. Implementation is user-reported and billing savings are unverified. Conditional idle savings assume safe shutdown and exclude storage/networking/licensing.',
    },
    distributions: {
      classification: classificationDistribution,
      cloudProvider: providerDistribution,
      spendingByProvider,
      savingsByProvider,
      risk: riskDistribution,
    },
    topOptimizationOpportunities,
    recentAnalyses,
  };
};

export const getHeatmapData = async (ownerId, { days = 30, limit = 20 } = {}) => {
  const safeDays = Math.min(30, Math.max(1, Number(days) || 30));
  const safeLimit = Math.min(25, Math.max(1, Number(limit) || 20));
  const msPerDay = 24 * 60 * 60 * 1000;

  const endDate = normalizeToUtcMidnight(new Date());
  const startDate = new Date(endDate.getTime() - (safeDays - 1) * msPerDay);

  const dates = Array.from({ length: safeDays }, (_, i) => {
    const d = new Date(startDate.getTime() + i * msPerDay);
    return d.toISOString().slice(0, 10);
  });

  const resources = await Resource.find({ owner: ownerId })
    .sort({ createdAt: -1 })
    .limit(safeLimit)
    .select('resourceName cloudProvider instanceType');

  const resourceIds = resources.map((r) => r._id);
  const metrics =
    resourceIds.length > 0
      ? await UsageMetric.find({
          resource: { $in: resourceIds },
          date: { $gte: startDate, $lte: endDate },
        }).select('resource date cpuUtilizationPercent memoryUtilizationPercent')
      : [];

  const metricsMap = new Map();
  for (const m of metrics) {
    const rKey = m.resource.toString();
    const dKey = new Date(m.date).toISOString().slice(0, 10);
    if (!metricsMap.has(rKey)) metricsMap.set(rKey, {});
    metricsMap.get(rKey)[dKey] = {
      cpu: m.cpuUtilizationPercent,
      memory: m.memoryUtilizationPercent,
    };
  }

  return {
    period: {
      startDate: startDate.toISOString(),
      endDate: endDate.toISOString(),
      days: safeDays,
    },
    dates,
    resources: resources.map((r) => ({
      id: r._id.toString(),
      resourceName: r.resourceName,
      cloudProvider: r.cloudProvider,
      instanceType: r.instanceType,
      metricsByDate: metricsMap.get(r._id.toString()) || {},
    })),
  };
};
