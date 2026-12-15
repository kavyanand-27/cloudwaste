import { describe, it, expect } from 'vitest';
import { analyzeHistoricalUtilization } from '../src/services/utilizationAnalysis.service.js';
import { classifyResourceUtilization, CLASSIFICATIONS } from '../src/services/classification.service.js';

const buildRecords = (days, cpuFn, memFn, endDate = '2026-12-30') => {
  const end = new Date(`${endDate}T00:00:00.000Z`).getTime();
  const msPerDay = 24 * 60 * 60 * 1000;
  return Array.from({ length: days }, (_, i) => ({
    date: new Date(end - i * msPerDay),
    cpuUtilizationPercent: cpuFn(i),
    memoryUtilizationPercent: memFn(i),
  }));
};

describe('Resource Classification Engine', () => {
  const endDate = '2026-12-30';

  it('classifies insufficient historical data as INSUFFICIENT_DATA', () => {
    const analysis = analyzeHistoricalUtilization(
      buildRecords(5, () => 1, () => 2),
      { endDate }
    );
    const res = classifyResourceUtilization(analysis);
    expect(res.classification).toBe(CLASSIFICATIONS.INSUFFICIENT_DATA);
  });

  it('classifies consistently idle resources as IDLE', () => {
    const analysis = analyzeHistoricalUtilization(
      buildRecords(25, () => 2, () => 5),
      { endDate }
    );
    const res = classifyResourceUtilization(analysis);
    expect(res.classification).toBe(CLASSIFICATIONS.IDLE);
  });

  it('classifies consistently underutilized resources as UNDERUTILIZED', () => {
    const analysis = analyzeHistoricalUtilization(
      buildRecords(25, () => 12, () => 22),
      { endDate }
    );
    const res = classifyResourceUtilization(analysis);
    expect(res.classification).toBe(CLASSIFICATIONS.UNDERUTILIZED);
  });

  it('classifies bursty CPU workloads as BURSTY', () => {
    // 23 days at 15% CPU, 2 days at 90% CPU
    const analysis = analyzeHistoricalUtilization(
      buildRecords(25, (i) => (i < 2 ? 90 : 15), () => 30),
      { endDate }
    );
    const res = classifyResourceUtilization(analysis);
    expect(res.classification).toBe(CLASSIFICATIONS.BURSTY);
  });

  it('classifies bursty memory workloads as BURSTY', () => {
    const analysis = analyzeHistoricalUtilization(
      buildRecords(25, () => 20, (i) => (i < 2 ? 92 : 35)),
      { endDate }
    );
    const res = classifyResourceUtilization(analysis);
    expect(res.classification).toBe(CLASSIFICATIONS.BURSTY);
  });

  it('detects rare spikes not captured by P95 as BURSTY', () => {
    // 29 days at 10% CPU, 1 day at 85% CPU -> P95 < 80, but max=85 and highUtilizationDays=1
    const analysis = analyzeHistoricalUtilization(
      buildRecords(30, (i) => (i === 0 ? 85 : 10), () => 20),
      { endDate }
    );
    expect(analysis.cpu.p95).toBeLessThan(80);
    const res = classifyResourceUtilization(analysis);
    expect(res.classification).toBe(CLASSIFICATIONS.BURSTY);
  });

  it('classifies sustained CPU overload as OVERLOADED (not BURSTY)', () => {
    const analysis = analyzeHistoricalUtilization(
      buildRecords(25, () => 82, () => 50),
      { endDate }
    );
    const res = classifyResourceUtilization(analysis);
    expect(res.classification).toBe(CLASSIFICATIONS.OVERLOADED);
  });

  it('classifies sustained memory overload as OVERLOADED', () => {
    const analysis = analyzeHistoricalUtilization(
      buildRecords(25, () => 40, () => 86),
      { endDate }
    );
    const res = classifyResourceUtilization(analysis);
    expect(res.classification).toBe(CLASSIFICATIONS.OVERLOADED);
  });

  it('prevents unsafe downsizing when CPU is low but memory is high', () => {
    const analysis = analyzeHistoricalUtilization(
      buildRecords(25, () => 10, () => 75),
      { endDate }
    );
    const res = classifyResourceUtilization(analysis);
    expect(res.classification).toBe(CLASSIFICATIONS.HEALTHY);
  });

  it('classifies balanced workloads as HEALTHY', () => {
    const analysis = analyzeHistoricalUtilization(
      buildRecords(25, () => 45, () => 55),
      { endDate }
    );
    const res = classifyResourceUtilization(analysis);
    expect(res.classification).toBe(CLASSIFICATIONS.HEALTHY);
  });
});
