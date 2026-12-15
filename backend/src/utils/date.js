import { metricDay } from '../../../shared/metricDate.mjs';

export const normalizeToUtcMidnight = (value) => {
  if (value instanceof Date && Number.isFinite(+value)) {
    const day = new Date(value);
    day.setUTCHours(0, 0, 0, 0);
    return day;
  }
  const day = metricDay(value);
  if (!day) throw new Error('Invalid date: expected a calendar date or timestamp with timezone');
  return new Date(day + 'T00:00:00Z');
};
