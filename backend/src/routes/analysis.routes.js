import { Router } from 'express';
import { body, param } from 'express-validator';
import {
  runAllAnalysis,
  runResourceAnalysis,
  getResourceAnalysis,
} from '../controllers/analysis.controller.js';
import { authenticate } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validate.js';

const router = Router();
router.use(authenticate);

const windowValidation = [
  body('windowDays')
    .optional()
    .isInt({ min: 1, max: 365 })
    .withMessage('windowDays must be between 1 and 365'),
];

router.post('/run', windowValidation, validateRequest, runAllAnalysis);
router.post(
  '/resources/:id',
  [param('id').isMongoId().withMessage('Invalid resource ID format'), ...windowValidation],
  validateRequest,
  runResourceAnalysis
);
router.get(
  '/resources/:id',
  [param('id').isMongoId().withMessage('Invalid resource ID format')],
  validateRequest,
  getResourceAnalysis
);

export default router;
