import { Router } from 'express';
import { CLASSIFICATIONS } from '../services/classification.service.js';
import { body, param, query } from 'express-validator';
import {
  getRecommendations,
  getRecommendation,
  patchRecommendationStatus,
} from '../controllers/recommendation.controller.js';
import { authenticate } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validate.js';

const router = Router();
router.use(authenticate);

const enumFilter = (key, values) => query(key).optional().isString().isIn(values);
router.get('/', [
  query('page').optional().isString().isInt({ min: 1, max: 100000000 }),
  query('limit').optional().isString().isInt({ min: 1, max: 100 }),
  enumFilter('classification', Object.values(CLASSIFICATIONS)),
  enumFilter('cloudProvider', ['AWS', 'Azure', 'GCP']),
  enumFilter('riskLevel', ['Low', 'Medium', 'High']),
  enumFilter('implementationEffort', ['Low', 'Medium', 'High']),
  enumFilter('actionStatus', ['Pending', 'Accepted', 'Dismissed', 'Implemented']),
  enumFilter('order', ['asc', 'desc']),
  enumFilter('sortBy', ['priority', 'priorityScore', 'savings', 'estimatedMonthlySavings', 'analyzedAt']),
], validateRequest, getRecommendations);
router.get(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid recommendation ID format')],
  validateRequest,
  getRecommendation
);
router.patch(
  '/:id/status',
  [
    param('id').isMongoId().withMessage('Invalid recommendation ID format'),
    body('actionStatus')
      .isIn(['Pending', 'Accepted', 'Dismissed', 'Implemented'])
      .withMessage('actionStatus must be Pending, Accepted, Dismissed, or Implemented'),
  ],
  validateRequest,
  patchRecommendationStatus
);

export default router;
