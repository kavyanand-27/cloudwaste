/**
 * Pure statistical utilities independent of Express and MongoDB.
 */

export const validateNumericArray = (values) => {
  if (!Array.isArray(values)) {
    throw new Error('Input must be an array of numbers');
  }
  for (let i = 0; i < values.length; i += 1) {
    if (typeof values[i] !== 'number' || !Number.isFinite(values[i])) {
      throw new Error(`Invalid numeric value at index ${i}`);
    }
  }
  return values;
};

export const mean = (values) => {
  validateNumericArray(values);
  if (values.length === 0) return null;
  const sum = values.reduce((acc, v) => acc + v, 0);
  return sum / values.length;
};

export const min = (values) => {
  validateNumericArray(values);
  if (values.length === 0) return null;
  return values.reduce((m, v) => (v < m ? v : m), values[0]);
};

export const max = (values) => {
  validateNumericArray(values);
  if (values.length === 0) return null;
  return values.reduce((m, v) => (v > m ? v : m), values[0]);
};

/**
 * Linear interpolation percentile (R-7 / Excel PERCENTILE.INC method):
 *   index = (p / 100) * (N - 1)
 *   result = sorted[floor] + (index - floor) * (sorted[ceil] - sorted[floor])
 */
export const percentile = (values, p) => {
  validateNumericArray(values);
  if (typeof p !== 'number' || !Number.isFinite(p) || p < 0 || p > 100) {
    throw new Error('Percentile p must be a finite number between 0 and 100');
  }
  if (values.length === 0) return null;

  const sorted = [...values].sort((a, b) => a - b);
  const index = (p / 100) * (sorted.length - 1);
  const lower = Math.floor(index);
  const upper = Math.ceil(index);
  const weight = index - lower;

  return sorted[lower] + weight * (sorted[upper] - sorted[lower]);
};

export const p95 = (values) => percentile(values, 95);

/**
 * Population standard deviation: sqrt( (1/N) * sum((x_i - mean)^2) )
 */
export const populationStdDev = (values) => {
  validateNumericArray(values);
  if (values.length === 0) return null;
  const avg = mean(values);
  const variance =
    values.reduce((acc, v) => acc + (v - avg) ** 2, 0) / values.length;
  return Math.sqrt(variance);
};

export const percentage = (part, total) => {
  if (
    typeof part !== 'number' ||
    !Number.isFinite(part) ||
    typeof total !== 'number' ||
    !Number.isFinite(total) ||
    part < 0 ||
    total < 0
  ) {
    throw new Error('part and total must be non-negative finite numbers');
  }
  if (total === 0) return 0;
  return (part / total) * 100;
};
