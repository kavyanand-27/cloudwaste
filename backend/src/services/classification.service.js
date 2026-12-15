import { ANALYSIS_THRESHOLDS } from '../config/analysisThresholds.js';

export const CLASSIFICATIONS = Object.freeze({
  INSUFFICIENT_DATA: 'INSUFFICIENT_DATA',
  OVERLOADED: 'OVERLOADED',
  BURSTY: 'BURSTY',
  IDLE: 'IDLE',
  UNDERUTILIZED: 'UNDERUTILIZED',
  HEALTHY: 'HEALTHY',
});

/**
 * Classifies a cloud resource from its historical utilization analysis result.
 * Deterministic precedence:
 *   1. INSUFFICIENT_DATA
 *   2. OVERLOADED
 *   3. BURSTY
 *   4. IDLE
 *   5. UNDERUTILIZED
 *   6. HEALTHY
 */
export const classifyResourceUtilization = (analysis, customThresholds = {}) => {
  if (!analysis || !analysis.completeness || !analysis.cpu || !analysis.memory) {
    throw new Error('Valid utilization analysis result is required');
  }

  const t = { ...ANALYSIS_THRESHOLDS, ...customThresholds };
  const { completeness, cpu, memory } = analysis;

  // 1. INSUFFICIENT_DATA
  if (
    completeness.availableDays < t.MIN_REQUIRED_DAYS ||
    completeness.dataCompletenessPercent < t.MIN_COMPLETENESS_PERCENT
  ) {
    return {
      classification: CLASSIFICATIONS.INSUFFICIENT_DATA,
      reasons: [
        `Only ${completeness.availableDays}/${completeness.expectedDays} daily records (${completeness.dataCompletenessPercent.toFixed(1)}% completeness).`,
      ],
    };
  }

  // 2. OVERLOADED (sustained high CPU or memory pressure)
  const cpuOverloaded =
    cpu.mean >= t.OVERLOADED_MIN_MEAN_CPU ||
    cpu.highUtilizationPercent >= t.OVERLOADED_MIN_HIGH_DAYS_PERCENT;
  const memoryOverloaded =
    memory.mean >= t.OVERLOADED_MIN_MEAN_MEMORY ||
    memory.highUtilizationPercent >= t.OVERLOADED_MIN_HIGH_DAYS_PERCENT;

  if (cpuOverloaded || memoryOverloaded) {
    const reasons = [];
    if (cpuOverloaded) {
      reasons.push(
        `Sustained high CPU: mean ${cpu.mean.toFixed(1)}%, ${cpu.highUtilizationDays} high-CPU days (${cpu.highUtilizationPercent.toFixed(1)}%).`
      );
    }
    if (memoryOverloaded) {
      reasons.push(
        `Sustained high memory: mean ${memory.mean.toFixed(1)}%, ${memory.highUtilizationDays} high-memory days (${memory.highUtilizationPercent.toFixed(1)}%).`
      );
    }
    return { classification: CLASSIFICATIONS.OVERLOADED, reasons };
  }

  // 3. BURSTY (significant spikes or high variance without sustained overload)
  const cpuBursty =
    cpu.max >= t.BURSTY_MIN_SPIKE_CPU ||
    cpu.p95 >= t.BURSTY_MIN_SPIKE_CPU ||
    cpu.highUtilizationDays > 0 ||
    cpu.stdDev >= t.BURSTY_MIN_STDDEV_CPU;
  const memoryBursty =
    memory.max >= t.BURSTY_MIN_SPIKE_MEMORY ||
    memory.p95 >= t.BURSTY_MIN_SPIKE_MEMORY ||
    memory.highUtilizationDays > 0 ||
    memory.stdDev >= t.BURSTY_MIN_STDDEV_MEMORY;

  if (cpuBursty || memoryBursty) {
    const reasons = [];
    if (cpuBursty) {
      reasons.push(
        `Bursty CPU pattern: mean ${cpu.mean.toFixed(1)}%, P95 ${cpu.p95.toFixed(1)}%, max ${cpu.max.toFixed(1)}%, stdDev ${cpu.stdDev.toFixed(1)}%.`
      );
    }
    if (memoryBursty) {
      reasons.push(
        `Bursty memory pattern: mean ${memory.mean.toFixed(1)}%, P95 ${memory.p95.toFixed(1)}%, max ${memory.max.toFixed(1)}%, stdDev ${memory.stdDev.toFixed(1)}%.`
      );
    }
    return { classification: CLASSIFICATIONS.BURSTY, reasons };
  }

  // 4. IDLE
  const isIdle =
    cpu.mean < t.IDLE_MAX_MEAN_CPU &&
    memory.mean < t.IDLE_MAX_MEAN_MEMORY &&
    cpu.p95 < t.IDLE_MAX_P95_CPU &&
    memory.p95 < t.IDLE_MAX_P95_MEMORY &&
    completeness.jointLowUtilizationPercent >= t.IDLE_MIN_JOINT_LOW_DAYS_PERCENT;

  if (isIdle) {
    return {
      classification: CLASSIFICATIONS.IDLE,
      reasons: [
        `Idle resource: mean CPU ${cpu.mean.toFixed(1)}% (P95 ${cpu.p95.toFixed(1)}%), mean memory ${memory.mean.toFixed(1)}% (P95 ${memory.p95.toFixed(1)}%), ${completeness.jointLowUtilizationPercent.toFixed(1)}% joint low-utilization days.`,
      ],
    };
  }

  // 5. UNDERUTILIZED (low CPU and memory, moderate-low P95, no high-utilization days)
  const isUnderutilized =
    cpu.mean < t.UNDERUTILIZED_MAX_MEAN_CPU &&
    memory.mean < t.UNDERUTILIZED_MAX_MEAN_MEMORY &&
    cpu.p95 < t.UNDERUTILIZED_MAX_P95_CPU &&
    memory.p95 < t.UNDERUTILIZED_MAX_P95_MEMORY &&
    cpu.highUtilizationDays === 0 &&
    memory.highUtilizationDays === 0;

  if (isUnderutilized) {
    return {
      classification: CLASSIFICATIONS.UNDERUTILIZED,
      reasons: [
        `Underutilized resource: mean CPU ${cpu.mean.toFixed(1)}% (P95 ${cpu.p95.toFixed(1)}%), mean memory ${memory.mean.toFixed(1)}% (P95 ${memory.p95.toFixed(1)}%) with 0 high-utilization days.`,
      ],
    };
  }

  // 6. HEALTHY
  return {
    classification: CLASSIFICATIONS.HEALTHY,
    reasons: [
      `Balanced utilization: mean CPU ${cpu.mean.toFixed(1)}% (P95 ${cpu.p95.toFixed(1)}%), mean memory ${memory.mean.toFixed(1)}% (P95 ${memory.p95.toFixed(1)}%).`,
    ],
  };
};
