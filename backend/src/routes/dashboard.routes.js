import { Router } from 'express';
import {
  fetchDashboardSummary,
  fetchDashboardHeatmap,
} from '../controllers/dashboard.controller.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();
router.use(authenticate);

router.get('/summary', fetchDashboardSummary);
router.get('/heatmap', fetchDashboardHeatmap);

export default router;
