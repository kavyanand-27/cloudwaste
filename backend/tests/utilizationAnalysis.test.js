import { describe, it, expect } from 'vitest';
import { analyzeHistoricalUtilization } from '../src/services/utilizationAnalysis.service.js';

const buildDailyRecords = (endDateStr, count, cpuFn, memFn) => {
  const end = new Date(`${endDateStr}T00:00:00.000Z`).getTime();
  const msPerDay = 24 * 60 * 60 * 1000;
  const records = [];
  for (let i = 0; i < count; i += 1) {
    const date = new Date(end - i * msPerDay);
    records.push({
      date,
      cpuUtilizationPercent: cpuFn(i),
      memoryUtilizationPercent: memFn(i),
    });
  }
  return records;
};

describe('Historical Utilization Analysis Service', () => {
  const endDate = '2026-12-30';

  it('handles empty datasets and distinguishes insufficient data', () => {
    const result = analyzeHistoricalUtilization([], { endDate });
    expect(result.completeness.availableDays).toBe(0);
    expect(result.completeness.expectedDays).toBe(30);
    expect(result.completeness.missingDays).toBe(30);
    expect(result.completeness.dataCompletenessPercent).toBe(0);
    expect(result.completeness.hasMinimumData).toBe(false);
    expect(result.completeness.isReliableForOptimization).toBe(false);
    expect(result.cpu.mean).toBeNull();
    expect(result.memory.mean).toBeNull();
  });

  it('handles single-record datasets', () => {
    const result = analyzeHistoricalUtilization(
      [{ date: '2026-12-30T14:00:00.000Z', cpuUtilizationPercent: 12, memoryUtilizationPercent: 25 }],
      { endDate }
    );
    expect(result.completeness.availableDays).toBe(1);
    expect(result.completeness.hasMinimumData).toBe(false);
    expect(result.cpu.mean).toBe(12);
    expect(result.cpu.stdDev).toBe(0);
    expect(result.cpu.p95).toBe(12);
  });

  it('handles all-zero utilization without treating missing days as zero', () => {
    const records = buildDailyRecords(endDate, 10, () => 0, () => 0);
    const result = analyzeHistoricalUtilization(records, { endDate });

    expect(result.completeness.availableDays).toBe(10);
    expect(result.completeness.missingDays).toBe(20);
    expect(result.completeness.hasMinimumData).toBe(true);
    expect(result.completeness.isReliableForOptimization).toBe(false); // 33.33% < 70%
    expect(result.cpu.mean).toBe(0);
    expect(result.cpu.lowUtilizationDays).toBe(10);
    expect(result.cpu.lowUtilizationPercent).toBe(100);
  });

  it('handles constant utilization', () => {
    const records = buildDailyRecords(endDate, 24, () => 50, () => 60);
    const result = analyzeHistoricalUtilization(records, { endDate });

    expect(result.completeness.dataCompletenessPercent).toBe(80);
    expect(result.completeness.isReliableForOptimization).toBe(true);
    expect(result.cpu.mean).toBe(50);
    expect(result.cpu.stdDev).toBe(0);
    expect(result.cpu.p95).toBe(50);
    expect(result.memory.mean).toBe(60);
  });

  it('captures bursty workloads via P95 and high-utilization counts', () => {
    // 20 days at 10% CPU, 2 days at 90% CPU
    const records = buildDailyRecords(
      endDate,
      22,
      (i) => (i < 2 ? 90 : 10),
      (i) => (i < 2 ? 88 : 25)
    );
    const result = analyzeHistoricalUtilization(records, { endDate });

    expect(result.cpu.highUtilizationDays).toBe(2);
    expect(result.cpu.lowUtilizationDays).toBe(20);
    expect(result.cpu.p95).toBeGreaterThan(80);
    expect(result.memory.highUtilizationDays).toBe(2);
  });

  it('filters out records outside the analysis window and deduplicates same-day records', () => {
    const records = [
      // Outside 30-day window (2026-12-01 to 2026-12-30)
      { date: '2026-11-30T12:00:00.000Z', cpuUtilizationPercent: 99, memoryUtilizationPercent: 99 },
      // Duplicate day (2026-12-30)
      { date: '2026-12-30T01:00:00.000Z', cpuUtilizationPercent: 10, memoryUtilizationPercent: 20 },
      { date: '2026-12-30T22:00:00.000Z', cpuUtilizationPercent: 30, memoryUtilizationPercent: 40 },
    ];
    const result = analyzeHistoricalUtilization(records, { endDate });

    expect(result.completeness.availableDays).toBe(1);
    expect(result.completeness.duplicateDaysCount).toBe(1);
    expect(result.cpu.mean).toBe(30);
    expect(result.memory.mean).toBe(40);
  });

  it('rejects invalid utilization values', () => {
    expect(() =>
      analyzeHistoricalUtilization(
        [{ date: '2026-12-30T00:00:00.000Z', cpuUtilizationPercent: 105, memoryUtilizationPercent: 50 }],
        { endDate }
      )
    ).toThrow();
  });
});
