import { describe, it, expect } from 'vitest';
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

describe('Recommendation Engine', () => {
  const endDate = '2026-12-30';

  it('generates evidence-based explanation, bounded confidence (0-100), and advisory flag', () => {
    const analysis = analyzeHistoricalUtilization(
      buildRecords(25, () => 12, () => 20),
      { endDate }
    );
    const classification = classifyResourceUtilization(analysis);
    const rec = generateRecommendation(classification, analysis, {
      environment: 'Development',
      resourceType: 'EC2',
    });

    expect(rec.classification).toBe(CLASSIFICATIONS.UNDERUTILIZED);
    expect(rec.advisoryOnly).toBe(true);
    expect(rec.heuristicConfidenceScore).toBeGreaterThanOrEqual(0);
    expect(rec.heuristicConfidenceScore).toBeLessThanOrEqual(100);
    expect(rec.explanation).toContain('12.0%');
    expect(rec.explanation).toContain('25 of 30 days');
    expect(rec.riskLevel).toBe('Low');
  });

  it('assigns higher risk and production warning for Production idle/underutilized resources', () => {
    const analysis = analyzeHistoricalUtilization(
      buildRecords(25, () => 2, () => 4),
      { endDate }
    );
    const classification = classifyResourceUtilization(analysis);
    const rec = generateRecommendation(classification, analysis, {
      environment: 'Production',
      resourceType: 'EC2',
    });

    expect(rec.classification).toBe(CLASSIFICATIONS.IDLE);
    expect(rec.riskLevel).toBe('High');
    expect(rec.warnings.some((w) => w.includes('Production environment'))).toBe(true);
  });

  it('warns on unsupported resource types for downsizing', () => {
    const analysis = analyzeHistoricalUtilization(
      buildRecords(25, () => 12, () => 20),
      { endDate }
    );
    const classification = classifyResourceUtilization(analysis);
    const rec = generateRecommendation(classification, analysis, {
      environment: 'Testing',
      resourceType: 'S3 Bucket',
    });

    expect(rec.warnings.some((w) => w.includes('S3 Bucket'))).toBe(true);
  });

  it('keeps confidence low for INSUFFICIENT_DATA', () => {
    const analysis = analyzeHistoricalUtilization(
      buildRecords(3, () => 1, () => 1),
      { endDate }
    );
    const classification = classifyResourceUtilization(analysis);
    const rec = generateRecommendation(classification, analysis, {
      environment: 'Production',
    });

    expect(rec.classification).toBe(CLASSIFICATIONS.INSUFFICIENT_DATA);
    expect(rec.heuristicConfidenceScore).toBeLessThanOrEqual(45);
    expect(rec.riskLevel).toBe('Low');
  });
});
