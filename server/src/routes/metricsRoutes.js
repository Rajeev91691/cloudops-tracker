import { Router } from 'express';
import { getOverviewMetrics } from '../controllers/metricsController.js';

const router = Router();

router.get('/overview', getOverviewMetrics);

export default router;
