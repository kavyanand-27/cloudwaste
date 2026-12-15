import { ANALYSIS_THRESHOLDS } from '../config/analysisThresholds.js';
import { normalizeToUtcMidnight } from '../utils/date.js';
import {
  mean,
  min,
  max,
  p95,
  populationStdDev,
  percentage,
} from '../utils/statistics.js';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

const validateUtilizationValue = (value, fieldName, index) => {
  if (
    typeof value !== 'number' ||
    !Number.isFinite(value) ||
    value < 0 ||
    value > 100
  ) {
    throw new Error(
      `Invalid ${fieldName} at record index ${index}: must be a finite number between 0 and 100`
    );
  }
};

const summarizeMetricSeries = (values, lowThreshold, highThreshold) => {
  if (values.length === 0) {
    return {
      mean: null,
      min: null,
      max: null,
      p95: null,
      stdDev: null,
      lowUtilizationDays: 0,
      lowUtilizationPercent: 0,
      highUtilizationDays: 0,
      highUtilizationPercent: 0,
    };
  }

  const lowDays = values.filter((v) => v < lowThreshold).length;
  const highDays = values.filter((v) => v >= highThreshold).length;

  return {
    mean: mean(values),
    min: min(values),
    max: max(values),
    p95: p95(values),
    stdDev: populationStdDev(values),
    lowUtilizationDays: lowDays,
    lowUtilizationPercent: percentage(lowDays, values.length),
    highUtilizationDays: highDays,
    highUtilizationPercent: percentage(highDays, values.length),
  };
};

export const analyzeHistoricalUtilization = (records, options = {}) => {
  if (!Array.isArray(records)) {
    throw new Error('records must be an array');
  }

  const thresholds = {
    ...ANALYSIS_THRESHOLDS,
    ...(options.thresholds || {}),
  };

  const windowDays =
    options.windowDays !== undefined
      ? options.windowDays
      : thresholds.ANALYSIS_WINDOW_DAYS;

  if (!Number.isInteger(windowDays) || windowDays < 1) {
    throw new Error('windowDays must be a positive integer');
  }

  const endDate = normalizeToUtcMidnight(options.endDate ?? new Date());
  const startDate = new Date(endDate.getTime() - (windowDays - 1) * MS_PER_DAY);

  const dailyMap = new Map();
  let duplicateDaysCount = 0;

  for (let i = 0; i < records.length; i += 1) {
    const record = records[i];
    if (!record || typeof record !== 'object') {
      throw new Error(`Invalid record at index ${i}`);
    }

    const normalizedDate = normalizeToUtcMidnight(record.date);
    validateUtilizationValue(
      record.cpuUtilizationPercent,
      'cpuUtilizationPercent',
      i
    );
    validateUtilizationValue(
      record.memoryUtilizationPercent,
      'memoryUtilizationPercent',
      i
    );

    const time = normalizedDate.getTime();
    if (time < startDate.getTime() || time > endDate.getTime()) {
      continue;
    }

    const dayKey = normalizedDate.toISOString();
    if (dailyMap.has(dayKey)) {
      duplicateDaysCount += 1;
    }

    dailyMap.set(dayKey, {
      date: normalizedDate,
      cpuUtilizationPercent: record.cpuUtilizationPercent,
      memoryUtilizationPercent: record.memoryUtilizationPercent,
    });
  }

  const sortedRecords = Array.from(dailyMap.values()).sort(
    (a, b) => a.date.getTime() - b.date.getTime()
  );

  const cpuValues = sortedRecords.map((r) => r.cpuUtilizationPercent);
  const memoryValues = sortedRecords.map((r) => r.memoryUtilizationPercent);

  const availableDays = sortedRecords.length;
  const expectedDays = windowDays;
  const missingDays = Math.max(0, expectedDays - availableDays);
  const dataCompletenessPercent = percentage(availableDays, expectedDays);

  const jointLowUtilizationDays = sortedRecords.filter(
    (r) =>
      r.cpuUtilizationPercent < thresholds.LOW_CPU_THRESHOLD_PERCENT &&
      r.memoryUtilizationPercent < thresholds.LOW_MEMORY_THRESHOLD_PERCENT
  ).length;
  const jointLowUtilizationPercent = percentage(
    jointLowUtilizationDays,
    availableDays
  );

  const hasMinimumData = availableDays >= thresholds.MIN_REQUIRED_DAYS;
  const isReliableForOptimization =
    hasMinimumData &&
    dataCompletenessPercent >= thresholds.MIN_COMPLETENESS_PERCENT;

  return {
    period: {
      startDate: startDate.toISOString(),
      endDate: endDate.toISOString(),
      windowDays,
    },
    completeness: {
      availableDays,
      expectedDays,
      missingDays,
      dataCompletenessPercent,
      hasMinimumData,
      isReliableForOptimization,
      duplicateDaysCount,
      jointLowUtilizationDays,
      jointLowUtilizationPercent,
    },
    cpu: summarizeMetricSeries(
      cpuValues,
      thresholds.LOW_CPU_THRESHOLD_PERCENT,
      thresholds.HIGH_CPU_THRESHOLD_PERCENT
    ),
    memory: summarizeMetricSeries(
      memoryValues,
      thresholds.LOW_MEMORY_THRESHOLD_PERCENT,
      thresholds.HIGH_MEMORY_THRESHOLD_PERCENT
    ),
  };
};
