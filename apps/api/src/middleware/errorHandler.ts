import { Request, Response, NextFunction } from 'express';
import { logger } from '../utils/logger.js';

export class AppError extends Error {
  constructor(
    public override message: string,
    public statusCode: number = 500,
    public errorCode: string = 'INTERNAL_ERROR',
    public details: any = null
  ) {
    super(message);
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export const errorHandler = (
  err: Error,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const statusCode = err instanceof AppError ? err.statusCode : 500;
  const errorCode = err instanceof AppError ? err.errorCode : 'INTERNAL_SERVER_ERROR';
  const details = err instanceof AppError ? err.details : null;

  // Log error with winston
  logger.error(`${req.method} ${req.path} - Status: ${statusCode} - Error: ${err.message}`);
  if (statusCode === 500) {
    logger.error(err.stack || '');
  }

  // RFC 7807 Problem Details Response
  res.status(statusCode).json({
    type: `https://carbonwise.app/errors/${errorCode.toLowerCase()}`,
    title: err.name || 'API Error',
    status: statusCode,
    detail: err.message,
    instance: req.originalUrl,
    code: errorCode,
    ...(details && { invalidParams: details }),
  });
};

// Async Handler wrapper to avoid try-catch blocks in routes
export const asyncHandler = (fn: Function) => (req: Request, res: Response, next: NextFunction) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};
