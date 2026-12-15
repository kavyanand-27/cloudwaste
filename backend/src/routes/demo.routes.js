import { Router } from 'express';
import { seedDemo } from '../controllers/demo.controller.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();
router.use(authenticate);

router.post('/seed', seedDemo);

export default router;
