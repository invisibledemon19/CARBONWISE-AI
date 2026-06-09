import { Request, Response, NextFunction } from 'express';
import { Schema, ZodError } from 'zod';
import { AppError } from './errorHandler.js';

export const validateRequest = (schema: Schema) => {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      req.body = schema.parse(req.body);
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        const issues = error.errors.map((err) => ({
          field: err.path.join('.'),
          message: err.message,
        }));
        next(new AppError('Input validation failed', 400, 'VALIDATION_ERROR', issues));
      } else {
        next(error);
      }
    }
  };
};
