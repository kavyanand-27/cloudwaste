import { PRICING_DISCLAIMER } from '../config/pricingCatalogue.js';
import { CLASSIFICATIONS } from './classification.service.js';
import { findRightsizingCandidate } from './rightsizing.service.js';

export const calculateSavings = (currentMonthlyCost, estimatedOptimizedMonthlyCost) => {
  const current =
    typeof currentMonthlyCost === 'number' && Number.isFinite(currentMonthlyCost) && currentMonthlyCost > 0
      ? currentMonthlyCost
      : 0;
  const optimized =
    typeof estimatedOptimizedMonthlyCost === 'number' &&
    Number.isFinite(estimatedOptimizedMonthlyCost) &&
    estimatedOptimizedMonthlyCost >= 0
      ? estimatedOptimizedMonthlyCost
      : current;

  const monthlySavings = Math.max(0, Number((current - optimized).toFixed(2)));
  const annualSavings = Number((monthlySavings * 12).toFixed(2));
  const savingsPercent =
    current > 0 ? Number(((monthlySavings / current) * 100).toFixed(2)) : 0;

  return {
    currentMonthlyCost: Number(current.toFixed(2)),
    estimatedOptimizedMonthlyCost: Number(optimized.toFixed(2)),
    potentialMonthlySavings: monthlySavings,
    potentialAnnualSavings: annualSavings,
    savingsPercent,
  };
};

export const assessImplementationEffort = (
  classification,
  resource = {},
  suggestedInstance = null
) => {
  const isProduction = resource.environment === 'Production';

  if (
    classification === CLASSIFICATIONS.INSUFFICIENT_DATA ||
    classification === CLASSIFICATIONS.HEALTHY
  ) {
    return 'Low';
  }
  if (classification === CLASSIFICATIONS.OVERLOADED) {
    return isProduction ? 'High' : 'Medium';
  }
  if (classification === CLASSIFICATIONS.BURSTY) {
    return 'Medium';
  }
  if (classification === CLASSIFICATIONS.IDLE) {
    return isProduction ? 'High' : 'Low';
  }
  if (classification === CLASSIFICATIONS.UNDERUTILIZED) {
    if (!suggestedInstance) return 'Low';
    return isProduction ? 'Medium' : 'Low';
  }
  return 'Medium';
};

/**
 * Transparent 0-100 priority score.
 * Prevents unsafe High-risk production changes from ranking #1 solely due to large savings.
 */
export const computePriorityScore = ({
  classification,
  potentialMonthlySavings,
  savingsPercent,
  heuristicConfidenceScore,
  riskLevel,
  implementationEffort,
}) => {
  if (classification === CLASSIFICATIONS.INSUFFICIENT_DATA) return 5;
  if (classification === CLASSIFICATIONS.HEALTHY) return 10;

  if (classification === CLASSIFICATIONS.OVERLOADED) {
    // Performance/reliability priority rather than cost savings
    const riskBoost = riskLevel === 'High' ? 20 : 10;
    return Math.max(0, Math.min(100, Math.round(heuristicConfidenceScore * 0.65 + riskBoost)));
  }

  // Savings impact (up to 35 pts, saturating at $200/mo)
  const savingsImpact = Math.min(35, (potentialMonthlySavings / 200) * 35);
  // Savings percentage (up to 20 pts)
  const percentImpact = Math.min(20, (savingsPercent / 100) * 20);
  // Confidence (up to 25 pts)
  const confidenceImpact = (heuristicConfidenceScore / 100) * 25;
  // Risk adjustment (Low: +15, Medium: +8, High: -10 penalty)
  const riskScore = riskLevel === 'Low' ? 15 : riskLevel === 'Medium' ? 8 : -10;
  // Effort bonus (Low: +5, Medium: +2, High: 0)
  const effortScore =
    implementationEffort === 'Low' ? 5 : implementationEffort === 'Medium' ? 2 : 0;

  const raw = savingsImpact + percentImpact + confidenceImpact + riskScore + effortScore;
  return Math.max(0, Math.min(100, Math.round(raw)));
};

export const optimizeResourceCost = (resource = {}, analysis, recommendation) => {
  const { classification, heuristicConfidenceScore, riskLevel } = recommendation;
  const currentMonthlyCost =
    typeof resource.monthlyCostUsd === 'number' && resource.monthlyCostUsd >= 0
      ? resource.monthlyCostUsd
      : 0;

  let suggestedInstance = null;
  let projectedUtilization = null;
  let optimizedCost = currentMonthlyCost;
  const extraWarnings = [];

  if (classification === CLASSIFICATIONS.UNDERUTILIZED) {
    const rightsizing = findRightsizingCandidate(resource, analysis);
    extraWarnings.push(rightsizing.reason);
    if (rightsizing.suggestedInstance) {
      suggestedInstance = rightsizing.suggestedInstance;
      projectedUtilization = rightsizing.projectedUtilization;
      optimizedCost = suggestedInstance.monthlyCostUsd;
    }
  } else if (classification === CLASSIFICATIONS.IDLE) {
    // Conditional compute-only stop scenario
    optimizedCost = 0;
    extraWarnings.push(
      'Conditional compute-only savings: assumes safe shutdown; storage, networking, and licensing charges may still apply.'
    );
  }

  const savings = calculateSavings(currentMonthlyCost, optimizedCost);
  const implementationEffort = assessImplementationEffort(
    classification,
    resource,
    suggestedInstance
  );
  const priorityScore = computePriorityScore({
    classification,
    potentialMonthlySavings: savings.potentialMonthlySavings,
    savingsPercent: savings.savingsPercent,
    heuristicConfidenceScore,
    riskLevel,
    implementationEffort,
  });

  return {
    currentInstance: resource.instanceType || null,
    suggestedInstance: suggestedInstance ? suggestedInstance.instanceType : null,
    suggestedInstanceDetails: suggestedInstance,
    projectedUtilization,
    ...savings,
    implementationEffort,
    priorityScore,
    pricingAssumptions: PRICING_DISCLAIMER,
    extraWarnings,
  };
};
