import { Router } from 'express';
import {
  getMetrics,
  postMetric,
  postBulkMetrics,
  removeMetric,
} from '../controllers/metric.controller.js';
import {
  listMetricsValidation,
  createMetricValidation,
  bulkMetricsValidation,
  metricIdParamValidation,
} from '../validation/metric.validation.js';
import { validateRequest } from '../middleware/validate.js';
import { authenticate } from '../middleware/auth.js';

const router = Router({ mergeParams: true });

router.use(authenticate);

router.get('/', listMetricsValidation, validateRequest, getMetrics);
router.post('/', createMetricValidation, validateRequest, postMetric);
router.post('/bulk', bulkMetricsValidation, validateRequest, postBulkMetrics);
router.delete('/:metricId', metricIdParamValidation, validateRequest, removeMetric);

export default router;
