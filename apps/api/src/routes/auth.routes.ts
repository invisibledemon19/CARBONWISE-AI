import { Router } from 'express';
import { AuthService } from '../services/auth.service.js';
import { validateRequest } from '../middleware/validation.middleware.js';
import { RegisterSchema, LoginSchema } from '../schemas/index.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { asyncHandler } from '../middleware/errorHandler.js';

const router = Router();

router.post(
  '/register',
  validateRequest(RegisterSchema),
  asyncHandler(async (req: any, res: any) => {
    const result = await AuthService.register(req.body);
    res.status(201).json(result);
  })
);

router.post(
  '/login',
  validateRequest(LoginSchema),
  asyncHandler(async (req: any, res: any) => {
    const result = await AuthService.login(req.body);
    res.status(200).json(result);
  })
);

router.get(
  '/me',
  authenticate,
  asyncHandler(async (req: any, res: any) => {
    const result = await AuthService.getProfile(req.user.id);
    res.status(200).json(result);
  })
);

router.delete(
  '/me',
  authenticate,
  asyncHandler(async (req: any, res: any) => {
    await AuthService.softDeleteUser(req.user.id);
    res.status(204).send();
  })
);

export default router;
