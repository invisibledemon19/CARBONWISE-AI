import { Router } from 'express';
import { EmissionService } from '../services/emission.service.js';
import { validateRequest } from '../middleware/validation.middleware.js';
import { EmissionLogSchema } from '../schemas/index.js';
import { authenticate, validateOwnership } from '../middleware/auth.middleware.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { Category } from '@cw/types';

const router = Router();

// Apply auth to all log routes
router.use(authenticate);

// Create a log
router.post(
  '/',
  validateRequest(EmissionLogSchema),
  asyncHandler(async (req: any, res: any) => {
    const result = await EmissionService.createLog(req.user.id, req.body);
    res.status(201).json(result);
  })
);

// Get all logs with filter query parameters
router.get(
  '/',
  asyncHandler(async (req: any, res: any) => {
    const { category, from, to } = req.query;
    const result = await EmissionService.getLogs(req.user.id, {
      category: category as Category | undefined,
      from: from as string | undefined,
      to: to as string | undefined,
    });
    res.status(200).json(result);
  })
);

// Delete a log (validates ownership first)
router.delete(
  '/:id',
  validateOwnership('emissionLog', 'id'),
  asyncHandler(async (req: any, res: any) => {
    await EmissionService.deleteLog(req.params.id);
    res.status(204).send();
  })
);

// Dashboard Summary (Total & Category Breakdown)
router.get(
  '/dashboard/summary',
  asyncHandler(async (req: any, res: any) => {
    const { from, to } = req.query;
    const result = await EmissionService.getDashboardSummary(req.user.id, from as string, to as string);
    res.status(200).json(result);
  })
);

// Dashboard Trend (Timeline)
router.get(
  '/dashboard/trend',
  asyncHandler(async (req: any, res: any) => {
    const days = req.query.days ? parseInt(req.query.days as string, 10) : 7;
    const result = await EmissionService.getDashboardTrend(req.user.id, days);
    res.status(200).json(result);
  })
);

// Dashboard Comparative Analytics (User vs Global/National)
router.get(
  '/dashboard/compare',
  asyncHandler(async (req: any, res: any) => {
    const result = await EmissionService.getDashboardCompare(req.user.id);
    res.status(200).json(result);
  })
);

export default router;
