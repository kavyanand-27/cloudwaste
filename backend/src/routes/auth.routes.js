import { Router } from 'express';
import { register, login, me } from '../controllers/auth.controller.js';
import { registerValidation, loginValidation } from '../validation/auth.validation.js';
import { validateRequest } from '../middleware/validate.js';
import { authenticate } from '../middleware/auth.js';
import { authRateLimiter } from '../middleware/rateLimit.js';

const router = Router();

router.post('/register', authRateLimiter, registerValidation, validateRequest, register);
router.post('/login', authRateLimiter, loginValidation, validateRequest, login);
router.get('/me', authenticate, me);

export default router;
