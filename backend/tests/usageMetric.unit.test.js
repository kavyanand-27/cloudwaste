import { describe, it, expect } from 'vitest';
import mongoose from 'mongoose';
import UsageMetric from '../src/models/UsageMetric.js';
import { normalizeToUtcMidnight } from '../src/utils/date.js';
import { isDuplicateKeyError, formatDuplicateKeyError } from '../src/utils/dbErrors.js';

describe('UsageMetric Unit Tests & Date Normalization', () => {
  it('normalizes same-day timestamps to the same UTC midnight', () => {
    const morning = normalizeToUtcMidnight('2026-12-10T02:15:30.000Z');
    const evening = normalizeToUtcMidnight('2026-12-10T23:59:59.999Z');

    expect(morning.toISOString()).toBe('2026-12-10T00:00:00.000Z');
    expect(evening.toISOString()).toBe('2026-12-10T00:00:00.000Z');
    expect(morning.getTime()).toBe(evening.getTime());
  });

  it('normalizes different calendar days to distinct UTC midnights', () => {
    const day1 = normalizeToUtcMidnight('2026-12-10T23:59:59.000Z');
    const day2 = normalizeToUtcMidnight('2026-12-11T00:00:01.000Z');

    expect(day1.toISOString()).toBe('2026-12-10T00:00:00.000Z');
    expect(day2.toISOString()).toBe('2026-12-11T00:00:00.000Z');
    expect(day1.getTime()).not.toBe(day2.getTime());
  });

  it('rejects invalid dates in normalizeToUtcMidnight and UsageMetric', async () => {
    expect(() => normalizeToUtcMidnight('not-a-date')).toThrow();
    expect(() => normalizeToUtcMidnight('')).toThrow();
    expect(() => normalizeToUtcMidnight(null)).toThrow();

    const metric = new UsageMetric({
      resource: new mongoose.Types.ObjectId(),
      date: 'invalid-date-string',
      cpuUtilizationPercent: 20,
      memoryUtilizationPercent: 30,
    });
    await expect(metric.validate()).rejects.toMatchObject({
      errors: { date: expect.anything() },
    });
  });

  it('accepts valid zero utilization (0%)', async () => {
    const metric = new UsageMetric({
      resource: new mongoose.Types.ObjectId(),
      date: '2026-12-10T14:00:00.000Z',
      cpuUtilizationPercent: 0,
      memoryUtilizationPercent: 0,
    });
    await expect(metric.validate()).resolves.toBeUndefined();
    expect(metric.date.toISOString()).toBe('2026-12-10T00:00:00.000Z');
  });

  it('rejects invalid utilization values (< 0 or > 100)', async () => {
    const metric = new UsageMetric({
      resource: new mongoose.Types.ObjectId(),
      date: '2026-12-10T14:00:00.000Z',
      cpuUtilizationPercent: -0.1,
      memoryUtilizationPercent: 100.5,
    });
    await expect(metric.validate()).rejects.toMatchObject({
      errors: {
        cpuUtilizationPercent: expect.anything(),
        memoryUtilizationPercent: expect.anything(),
      },
    });
  });

  it('detects and formats MongoDB duplicate-key errors', () => {
    const dupErr = { code: 11000, keyPattern: { resource: 1, date: 1 } };
    expect(isDuplicateKeyError(dupErr)).toBe(true);
    expect(isDuplicateKeyError(new Error('other'))).toBe(false);

    const formatted = formatDuplicateKeyError(dupErr);
    expect(formatted.statusCode).toBe(409);
    expect(formatted.fields).toEqual(['resource', 'date']);
  });
});
