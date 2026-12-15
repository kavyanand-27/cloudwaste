import { inTransaction } from '../utils/transaction.js';
import UsageMetric from '../models/UsageMetric.js';
import { verifyResourceOwnership } from './resource.service.js';
import { normalizeToUtcMidnight } from '../utils/date.js';
import { AppError } from '../utils/AppError.js';

export const listMetrics = async (resourceId, ownerId, { startDate, endDate, view }) => {
  await verifyResourceOwnership(resourceId, ownerId);

  const filter = { resource: resourceId };
  if (startDate || endDate) {
    filter.date = {};
    if (startDate) {
      filter.date.$gte = normalizeToUtcMidnight(startDate);
    }
    if (endDate) {
      filter.date.$lte = normalizeToUtcMidnight(endDate);
    }
  }

  if (view === 'details') {
    const end = normalizeToUtcMidnight(new Date());
    const start = new Date(+end - 29 * 86400000);
    const [window, recent] = await Promise.all([
      UsageMetric.find({ ...filter, date: { $gte: start, $lte: end } }).lean(),
      UsageMetric.find(filter).sort({ date: -1 }).limit(15).lean(),
    ]);
    const byDay = new Map([...window, ...recent].map(row => [+row.date, row]));
    return [...byDay.values()].sort((a,b) => a.date - b.date);
  }
  const metrics = await UsageMetric.find(filter).sort({ date: 1 });
  return metrics;
};

export const createMetric = async (resourceId, ownerId, payload) => {
  const result = await bulkCreateMetrics(resourceId, ownerId, [payload]);
  if (!result.insertedCount) throw new AppError('Duplicate daily metric for this resource.', 409);
  return result.metrics[0];
};

// A duplicate encountered by insertMany would abort the entire transaction.
// Partition dates under the resource fence so 207 still commits every new day.
export const bulkCreateMetrics = (resourceId, ownerId, metricsPayload) =>
  inTransaction(async (session) => {
    const resource = await verifyResourceOwnership(resourceId, ownerId, session);
    const dates = metricsPayload.map(item => normalizeToUtcMidnight(item.date));
    const existing = await UsageMetric.find({ resource: resourceId, date: { $in: dates } })
      .select('date').session(session);
    const seen = new Set(existing.map(item => +item.date));
    const errors = [];
    const docs = [];
    dates.forEach((date, index) => {
      if (seen.has(+date)) {
        errors.push({ index, code: 11000, message: 'Duplicate daily metric for this resource.' });
        return;
      }
      seen.add(+date);
      const { cpuUtilizationPercent, memoryUtilizationPercent } = metricsPayload[index];
      docs.push({ resource: resourceId, date, cpuUtilizationPercent, memoryUtilizationPercent });
    });
    let metrics = [];
    if (docs.length) {
      metrics = await UsageMetric.insertMany(docs, { session });
      resource.$inc('inputRevision', 1);
      await resource.save({ session });
    }
    return {
      statusCode: !metrics.length ? 409 : errors.length ? 207 : 201,
      insertedCount: metrics.length,
      failedCount: errors.length,
      errors,
      metrics,
    };
  }, key => key?.resource === 1 && key.date === 1);

export const deleteMetric = (resourceId, metricId, ownerId) =>
  inTransaction(async (session) => {
    const resource = await verifyResourceOwnership(resourceId, ownerId, session);
    const deleted = await UsageMetric.findOneAndDelete({ _id: metricId, resource: resourceId }, { session });
    if (!deleted) throw new AppError('Usage metric not found.', 404);
    resource.$inc('inputRevision', 1);
    await resource.save({ session });
    return { deletedMetricId: metricId };
  });
