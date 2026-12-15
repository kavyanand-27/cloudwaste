import {
  listMetrics,
  createMetric,
  bulkCreateMetrics,
  deleteMetric,
} from '../services/metric.service.js';

export const getMetrics = async (req, res, next) => {
  try {
    const metrics = await listMetrics(req.params.id, req.user.id, req.query);
    res.status(200).json({ metrics });
  } catch (err) {
    next(err);
  }
};

export const postMetric = async (req, res, next) => {
  try {
    const metric = await createMetric(req.params.id, req.user.id, req.body);
    res.status(201).json({ metric });
  } catch (err) {
    next(err);
  }
};

export const postBulkMetrics = async (req, res, next) => {
  try {
    const result = await bulkCreateMetrics(req.params.id, req.user.id, req.body.metrics);
    res.status(result.statusCode).json({
      insertedCount: result.insertedCount,
      failedCount: result.failedCount,
      errors: result.errors,
      metrics: result.metrics,
    });
  } catch (err) {
    next(err);
  }
};

export const removeMetric = async (req, res, next) => {
  try {
    const result = await deleteMetric(req.params.id, req.params.metricId, req.user.id);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
};
