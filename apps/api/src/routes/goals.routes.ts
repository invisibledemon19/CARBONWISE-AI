import { Router } from 'express';
import { GoalService } from '../services/goal.service.js';
import { validateRequest } from '../middleware/validation.middleware.js';
import { GoalSchema } from '../schemas/index.js';
import { authenticate, validateOwnership } from '../middleware/auth.middleware.js';
import { asyncHandler } from '../middleware/errorHandler.js';

const router = Router();

// Apply authentication to all goal routes
router.use(authenticate);

// Create a goal
router.post(
  '/',
  validateRequest(GoalSchema),
  asyncHandler(async (req: any, res: any) => {
    const result = await GoalService.createGoal(req.user.id, req.body);
    res.status(201).json(result);
  })
);

// Get all goals for the authenticated user
router.get(
  '/',
  asyncHandler(async (req: any, res: any) => {
    const result = await GoalService.getGoals(req.user.id);
    res.status(200).json(result);
  })
);

// Get active goal progress
router.get(
  '/active/progress',
  asyncHandler(async (req: any, res: any) => {
    const activeGoal = await GoalService.getActiveGoal(req.user.id);
    if (!activeGoal) {
      return res.status(200).json({ hasActiveGoal: false });
    }
    const progress = await GoalService.getGoalProgress(req.user.id, activeGoal.id);
    res.status(200).json({ hasActiveGoal: true, ...progress });
  })
);

// Get specific goal progress
router.get(
  '/:id/progress',
  validateOwnership('goal', 'id'),
  asyncHandler(async (req: any, res: any) => {
    const result = await GoalService.getGoalProgress(req.user.id, req.params.id);
    res.status(200).json(result);
  })
);

export default router;
