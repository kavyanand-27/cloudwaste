import { body } from 'express-validator';
import { Router } from 'express';
import {
  lookupResources,
  getResources,
  getResource,
  postResource,
  putResource,
  removeResource,
} from '../controllers/resource.controller.js';
import {
  listResourcesValidation,
  resourceIdParamValidation,
  createResourceValidation,
  updateResourceValidation,
} from '../validation/resource.validation.js';
import { validateRequest } from '../middleware/validate.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.use(authenticate);

router.post('/lookup', body('ids').isArray({ min: 1, max: 100 }),
  body('ids.*').isString().isMongoId(), validateRequest, lookupResources);
router.get('/', listResourcesValidation, validateRequest, getResources);
router.get('/:id', resourceIdParamValidation, validateRequest, getResource);
router.post('/', createResourceValidation, validateRequest, postResource);
router.put('/:id', updateResourceValidation, validateRequest, putResource);
router.delete('/:id', resourceIdParamValidation, validateRequest, removeResource);

export default router;
