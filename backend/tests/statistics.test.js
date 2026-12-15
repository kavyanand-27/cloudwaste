import { describe, it, expect } from 'vitest';
import {
  mean,
  min,
  max,
  percentile,
  p95,
  populationStdDev,
  percentage,
} from '../src/utils/statistics.js';

describe('Statistics Utilities', () => {
  it('computes mean, min, and max accurately', () => {
    const data = [10, 20, 30, 40, 50];
    expect(mean(data)).toBe(30);
    expect(min(data)).toBe(10);
    expect(max(data)).toBe(50);
  });

  it('computes P95 using linear interpolation with known expected results', () => {
    // For [10, 20, 30, 40, 50], N=5, index = 0.95 * 4 = 3.8 => 40 + 0.8 * (50 - 40) = 48
    expect(p95([50, 10, 40, 20, 30])).toBeCloseTo(48, 10);
    expect(percentile([10, 20, 30, 40, 50], 50)).toBe(30);
    // Code0 Activity 02 regression: [10, 20] -> index = 0.95 * 1 = 0.95 => 10 + 0.95 * 10 = 19.5
    expect(p95([10, 20])).toBeCloseTo(19.5, 10);
    expect(p95([20, 10])).toBeCloseTo(19.5, 10);
  });

  it('computes population standard deviation', () => {
    // [2, 4, 4, 4, 5, 5, 7, 9] -> mean = 5, variance = 4, stdDev = 2
    expect(populationStdDev([2, 4, 4, 4, 5, 5, 7, 9])).toBe(2);
    expect(populationStdDev([42, 42, 42])).toBe(0);
  });

  it('handles empty and single-value datasets safely', () => {
    expect(mean([])).toBeNull();
    expect(min([])).toBeNull();
    expect(max([])).toBeNull();
    expect(p95([])).toBeNull();
    expect(populationStdDev([])).toBeNull();

    expect(mean([15])).toBe(15);
    expect(min([15])).toBe(15);
    expect(max([15])).toBe(15);
    expect(p95([15])).toBe(15);
    expect(populationStdDev([15])).toBe(0);
  });

  it('computes percentage safely', () => {
    expect(percentage(21, 30)).toBe(70);
    expect(percentage(0, 0)).toBe(0);
  });

  it('rejects invalid numeric inputs', () => {
    expect(() => mean([10, NaN])).toThrow();
    expect(() => min([10, Infinity])).toThrow();
    expect(() => max('not-an-array')).toThrow();
    expect(() => percentile([1, 2], 120)).toThrow();
    expect(() => percentage(-1, 10)).toThrow();
  });
});
