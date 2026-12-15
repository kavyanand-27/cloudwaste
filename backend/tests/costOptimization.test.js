import { describe, it, expect } from 'vitest';
import { calculateSavings, assessImplementationEffort, computePriorityScore } from '../src/services/costOptimization.service.js';
import { findRightsizingCandidate } from '../src/services/rightsizing.service.js';
import { analyzeHistoricalUtilization } from '../src/services/utilizationAnalysis.service.js';
import { classifyResourceUtilization, CLASSIFICATIONS } from '../src/services/classification.service.js';
import { generateRecommendation } from '../src/services/recommendation.service.js';

const buildRecords = (days, cpuFn, memFn, endDate = '2026-12-30') => {
  const end = new Date(`${endDate}T00:00:00.000Z`).getTime();
  const msPerDay = 24 * 60 * 60 * 1000;
  return Array.from({ length: days }, (_, i) => ({
    date: new Date(end - i * msPerDay),
    cpuUtilizationPercent: cpuFn(i),
    memoryUtilizationPercent: memFn(i),
  }));
};

describe('Cost Optimization & Rightsizing Engine', () => {
  const endDate = '2026-12-30';

  it('calculates monthly, annual, and percentage savings and handles zero-cost safely', () => {
    const res = calculateSavings(100, 40);
    expect(res.potentialMonthlySavings).toBe(60);
    expect(res.potentialAnnualSavings).toBe(720);
    expect(res.savingsPercent).toBe(60);

    const zero = calculateSavings(0, 0);
    expect(zero.potentialMonthlySavings).toBe(0);
    expect(zero.savingsPercent).toBe(0);

    const noNegative = calculateSavings(50, 80);
    expect(noNegative.potentialMonthlySavings).toBe(0);
  });

  it('selects a safe cheaper rightsizing candidate in the same provider and region', () => {
    const analysis = analyzeHistoricalUtilization(
      buildRecords(25, () => 12, () => 15),
      { endDate }
    );
    const resource = {
      cloudProvider: 'AWS',
      region: 'us-east-1',
      instanceType: 'm5.xlarge',
      resourceType: 'EC2',
      vcpuCount: 4,
      memoryCapacityGb: 16,
      monthlyCostUsd: 140.16,
      environment: 'Development',
    };

    const result = findRightsizingCandidate(resource, analysis);
    expect(result.suggestedInstance).not.toBeNull();
    expect(result.suggestedInstance.monthlyCostUsd).toBeLessThan(resource.monthlyCostUsd);
    expect(result.projectedUtilization.projectedP95CpuPercent).toBeLessThanOrEqual(70);
    expect(result.projectedUtilization.projectedP95MemoryPercent).toBeLessThanOrEqual(75);
  });

  it('rejects candidates with unsafe CPU or memory projections', () => {
    const analysis = analyzeHistoricalUtilization(
      buildRecords(25, () => 15, () => 25),
      { endDate }
    );
    // Downsizing from 16 GB to 1 GB or 2 GB would exceed 75% memory; only 8 GB (50%) or 4 GB (100% -> rejected) is safe
    const resource = {
      cloudProvider: 'AWS',
      region: 'us-east-1',
      instanceType: 'm5.xlarge',
      resourceType: 'EC2',
      vcpuCount: 4,
      memoryCapacityGb: 16,
      monthlyCostUsd: 140.16,
    };

    const result = findRightsizingCandidate(resource, analysis);
    expect(result.suggestedInstance).not.toBeNull();
    expect(result.suggestedInstance.memoryCapacityGb).toBeGreaterThanOrEqual(8);
  });

  it('returns null suggestion when no cheaper compatible instance exists or region/provider unsupported', () => {
    const analysis = analyzeHistoricalUtilization(
      buildRecords(25, () => 10, () => 10),
      { endDate }
    );

    const smallest = findRightsizingCandidate(
      {
        cloudProvider: 'AWS',
        region: 'us-east-1',
        instanceType: 't3.micro',
        vcpuCount: 2,
        memoryCapacityGb: 1,
        monthlyCostUsd: 7.59,
      },
      analysis
    );
    expect(smallest.suggestedInstance).toBeNull();

    const wrongRegion = findRightsizingCandidate(
      {
        cloudProvider: 'AWS',
        region: 'ap-south-1',
        instanceType: 'm5.large',
        vcpuCount: 2,
        memoryCapacityGb: 8,
        monthlyCostUsd: 70,
      },
      analysis
    );
    expect(wrongRegion.suggestedInstance).toBeNull();
    expect(wrongRegion.reason).toContain('ap-south-1');
  });

  it('provides conditional idle savings and no invented savings for INSUFFICIENT_DATA', () => {
    const idleAnalysis = analyzeHistoricalUtilization(
      buildRecords(25, () => 2, () => 4),
      { endDate }
    );
    const idleRec = generateRecommendation(
      classifyResourceUtilization(idleAnalysis),
      idleAnalysis,
      {
        cloudProvider: 'AWS',
        region: 'us-east-1',
        instanceType: 't3.large',
        vcpuCount: 2,
        memoryCapacityGb: 8,
        monthlyCostUsd: 60,
        environment: 'Development',
      }
    );
    expect(idleRec.potentialMonthlySavings).toBe(60);
    expect(idleRec.warnings.some((w) => w.includes('Conditional compute-only savings'))).toBe(true);

    const insuffAnalysis = analyzeHistoricalUtilization(
      buildRecords(3, () => 1, () => 1),
      { endDate }
    );
    const insuffRec = generateRecommendation(
      classifyResourceUtilization(insuffAnalysis),
      insuffAnalysis,
      { monthlyCostUsd: 100 }
    );
    expect(insuffRec.potentialMonthlySavings).toBe(0);
    expect(insuffRec.priorityScore).toBeLessThanOrEqual(10);
  });

  it('keeps priority scores bounded 0-100 and penalizes High-risk Production changes', () => {
    const lowRiskScore = computePriorityScore({
      classification: CLASSIFICATIONS.UNDERUTILIZED,
      potentialMonthlySavings: 100,
      savingsPercent: 50,
      heuristicConfidenceScore: 90,
      riskLevel: 'Low',
      implementationEffort: 'Low',
    });
    const highRiskScore = computePriorityScore({
      classification: CLASSIFICATIONS.IDLE,
      potentialMonthlySavings: 100,
      savingsPercent: 50,
      heuristicConfidenceScore: 90,
      riskLevel: 'High',
      implementationEffort: 'High',
    });

    expect(lowRiskScore).toBeGreaterThan(highRiskScore);
    expect(lowRiskScore).toBeLessThanOrEqual(100);
    expect(highRiskScore).toBeGreaterThanOrEqual(0);
    expect(assessImplementationEffort(CLASSIFICATIONS.IDLE, { environment: 'Production' })).toBe('High');
  });
});
