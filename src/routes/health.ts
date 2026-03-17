import { Router, Request, Response } from 'express';
import { testConnection } from '../config/database';

const router = Router();

/**
 * GET /health
 * Basic health check. Returns 200 when service is up.
 */
router.get('/', async (_req: Request, res: Response): Promise<void> => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
  });
});

/**
 * GET /health/ready
 * Readiness check - includes database connectivity.
 * Returns 503 if DB is unreachable.
 */
router.get('/ready', async (_req: Request, res: Response): Promise<void> => {
  const dbOk = await testConnection();

  if (!dbOk) {
    res.status(503).json({
      status: 'unhealthy',
      database: 'disconnected',
    });
    return;
  }

  res.json({
    status: 'ok',
    database: 'connected',
  });
});

export default router;
