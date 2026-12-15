import { CLASSIFICATIONS } from './classification.service.js';
import { optimizeResourceCost } from './costOptimization.service.js';

const SUPPORTED_COMPUTE_TYPES = new Set([
  'EC2',
  'VM',
  'Virtual Machine',
  'Compute Engine',
  'Compute',
  'Instance',
]);

const ACTION_MAP = {
  [CLASSIFICATIONS.IDLE]:
    'Investigate stopping unused resources or scheduling shutdown during inactive periods.',
  [CLASSIFICATIONS.UNDERUTILIZED]:
    'Consider rightsizing to a smaller instance.',
  [CLASSIFICATIONS.BURSTY]:
    'Retain sufficient capacity and investigate workload scheduling or autoscaling where supported.',
  [CLASSIFICATIONS.HEALTHY]: 'Retain current configuration.',
  [CLASSIFICATIONS.OVERLOADED]:
    'Investigate scaling up or workload optimization.',
  [CLASSIFICATIONS.INSUFFICIENT_DATA]:
    'Collect more historical usage records before making optimization decisions.',
};

/**
 * Heuristic confidence score (0-100).
 * NOTE: This is a heuristic indicator of data completeness and signal clarity,
 * NOT a calibrated statistical probability.
 */
export const computeHeuristicConfidence = (classification, analysis) => {
  const { completeness, cpu, memory } = analysis;
  const completenessRatio = Math.min(1, completeness.dataCompletenessPercent / 100);

  if (classification === CLASSIFICATIONS.INSUFFICIENT_DATA) {
    return Math.round(Math.min(45, completenessRatio * 50));
  }

  // Base confidence from data completeness (up to 70 points)
  let score = completenessRatio * 70;

  // Signal clarity bonus (up to 30 points)
  if (classification === CLASSIFICATIONS.IDLE) {
    score += cpu.mean < 2 && memory.mean < 5 ? 30 : 22;
  } else if (classification === CLASSIFICATIONS.OVERLOADED) {
    score += cpu.highUtilizationPercent >= 70 || memory.highUtilizationPercent >= 70 ? 30 : 22;
  } else if (classification === CLASSIFICATIONS.UNDERUTILIZED) {
    score += cpu.stdDev < 10 && memory.stdDev < 10 ? 25 : 18;
  } else if (classification === CLASSIFICATIONS.BURSTY) {
    score += 20;
  } else {
    score += 22;
  }

  return Math.max(0, Math.min(100, Math.round(score)));
};

export const assessRiskLevel = (classification, resource = {}) => {
  const isProduction = resource.environment === 'Production';

  if (classification === CLASSIFICATIONS.INSUFFICIENT_DATA) {
    return 'Low';
  }
  if (classification === CLASSIFICATIONS.IDLE) {
    return isProduction ? 'High' : 'Medium';
  }
  if (classification === CLASSIFICATIONS.UNDERUTILIZED) {
    return isProduction ? 'Medium' : 'Low';
  }
  if (classification === CLASSIFICATIONS.OVERLOADED) {
    return isProduction ? 'High' : 'Medium';
  }
  if (classification === CLASSIFICATIONS.BURSTY) {
    return 'Medium';
  }
  return 'Low';
};

export const generateRecommendation = (classificationResult, analysis, resource = {}) => {
  const { classification, reasons } = classificationResult;
  const { completeness, cpu, memory, period } = analysis;
  const isProduction = resource.environment === 'Production';

  const warnings = [];
  if (isProduction) {
    warnings.push(
      'Production environment: validate traffic patterns and failover requirements before any disruptive change.'
    );
  }
  if (
    resource.resourceType &&
    !SUPPORTED_COMPUTE_TYPES.has(resource.resourceType) &&
    classification === CLASSIFICATIONS.UNDERUTILIZED
  ) {
    warnings.push(
      `Resource type "${resource.resourceType}" is not a standard compute instance; verify vendor-specific scaling options.`
    );
  }
  if (completeness.availableDays < 14 && classification !== CLASSIFICATIONS.INSUFFICIENT_DATA) {
    warnings.push(
      `Small sample size (${completeness.availableDays} days): tail percentiles (P95) provide limited confidence.`
    );
  }
  warnings.push(
    'Daily utilization averages and P95 cannot capture unrecorded intraday spikes.'
  );

  if (classification === CLASSIFICATIONS.UNDERUTILIZED) {
    warnings.push('Estimated capacity only. Verify intraday peaks, latency, I/O, software and failover requirements before migration.');
  }
  const recommendedAction = ACTION_MAP[classification] || ACTION_MAP[CLASSIFICATIONS.HEALTHY];
  const heuristicConfidenceScore = computeHeuristicConfidence(classification, analysis);
  const riskLevel = assessRiskLevel(classification, resource);

  const explanation =
    classification === CLASSIFICATIONS.INSUFFICIENT_DATA
      ? `${reasons.join(' ')} ${recommendedAction}`
      : `${reasons.join(' ')} Over ${completeness.availableDays} of ${completeness.expectedDays} days (${completeness.dataCompletenessPercent.toFixed(1)}% completeness, ${period.startDate.slice(0, 10)} to ${period.endDate.slice(0, 10)}), CPU averaged ${cpu.mean.toFixed(1)}% (P95 ${cpu.p95.toFixed(1)}%, max ${cpu.max.toFixed(1)}%) and memory averaged ${memory.mean.toFixed(1)}% (P95 ${memory.p95.toFixed(1)}%, max ${memory.max.toFixed(1)}%).`;

  const baseRecommendation = {
    classification,
    recommendedAction,
    explanation,
    evidence: {
      cpu,
      memory,
      reasons,
    },
    heuristicConfidenceScore,
    confidenceNote: 'Heuristic score for the observed utilization pattern. It cannot verify migration safety or guarantee savings.',
    riskLevel,
    warnings,
    completeness,
    advisoryOnly: true,
  };

  const costOptimization = optimizeResourceCost(resource, analysis, baseRecommendation);
  const combinedWarnings = [...warnings, ...costOptimization.extraWarnings];

  return {
    ...baseRecommendation,
    ...costOptimization,
    recommendedAction: classification === CLASSIFICATIONS.UNDERUTILIZED && !costOptimization.suggestedInstance
      ? 'Retain current capacity until a compatible lower-cost option is verified.' : recommendedAction,
    warnings: combinedWarnings,
  };
};
