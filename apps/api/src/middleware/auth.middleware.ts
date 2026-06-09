import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { AppError } from './errorHandler.js';
import { prisma } from '../db/db.js';

// Extend Express Request interface to include user object
declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        email: string;
        region: string;
        locale: string;
      };
    }
  }
}

export const authenticate = (req: Request, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(new AppError('No credentials provided', 401, 'UNAUTHORIZED'));
  }

  const token = authHeader.split(' ')[1];
  if (!token) {
    return next(new AppError('No token provided', 401, 'UNAUTHORIZED'));
  }

  const jwtSecret = process.env.JWT_SECRET || 'supersecretkey';

  try {
    const decoded = jwt.verify(token, jwtSecret) as {
      id: string;
      email: string;
      region: string;
      locale: string;
    };
    req.user = decoded;
    next();
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      return next(new AppError('Token has expired', 401, 'TOKEN_EXPIRED'));
    }
    return next(new AppError('Invalid token', 401, 'UNAUTHORIZED'));
  }
};

/**
 * Middleware to ensure that a resource belongs to the authenticated user.
 * Example usage: validateOwnership('emissionLog', 'id')
 */
export const validateOwnership = (
  modelName: 'emissionLog' | 'goal' | 'adoptedAction',
  idParamName: string = 'id'
) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const resourceId = req.params[idParamName];
      const userId = req.user?.id;

      if (!userId) {
        return next(new AppError('User not authenticated', 401, 'UNAUTHORIZED'));
      }

      if (!resourceId) {
        return next(new AppError('Resource ID is required', 400, 'BAD_REQUEST'));
      }

      // Dynamic lookup based on Prisma model
      let resource: any = null;
      if (modelName === 'emissionLog') {
        resource = await prisma.emissionLog.findUnique({ where: { id: resourceId } });
      } else if (modelName === 'goal') {
        resource = await prisma.goal.findUnique({ where: { id: resourceId } });
      } else if (modelName === 'adoptedAction') {
        resource = await prisma.adoptedAction.findUnique({ where: { id: resourceId } });
      }

      if (!resource) {
        return next(new AppError('Resource not found', 404, 'NOT_FOUND'));
      }

      if (resource.userId !== userId) {
        return next(new AppError('Forbidden: You do not own this resource', 403, 'FORBIDDEN'));
      }

      next();
    } catch (e) {
      next(e);
    }
  };
};
