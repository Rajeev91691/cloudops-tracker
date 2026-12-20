import { Router } from 'express';
import { getDbState } from '../config/db.js';

const router = Router();

router.get('/', (_req, res) => {
  const dbState = getDbState();
  const isHealthy = dbState === 'connected';
  res.status(isHealthy ? 200 : 503).json({
    success: isHealthy,
    data: {
      status: isHealthy ? 'ok' : 'degraded',
      database: dbState,
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    },
  });
});

export default router;
