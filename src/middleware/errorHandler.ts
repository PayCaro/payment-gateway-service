import { Request, Response, NextFunction } from 'express';
import { config } from '../config';

export interface ApiError extends Error {
  statusCode?: number;
  code?: string;
}

export function errorHandler(
  err: ApiError,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  const statusCode = err.statusCode ?? 500;
  const message = err.message ?? 'Internal Server Error';

  if (config.nodeEnv === 'development') {
    console.error(err);
  }

  res.status(statusCode).json({
    error: {
      message,
      code: err.code ?? 'internal_error',
    },
  });
}
