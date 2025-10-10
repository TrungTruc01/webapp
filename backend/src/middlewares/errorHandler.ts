import type { NextFunction, Request, Response } from 'express';

// Centralized error handler
export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  const isProd = process.env.NODE_ENV === 'production';
  const payload = {
    error: 'Internal Server Error',
    // Only expose details in non-production
    details: isProd ? undefined : String(err)
  } as const;

  res.status(500).json(payload);
}

