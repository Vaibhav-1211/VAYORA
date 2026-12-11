import express, { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import authRoutes from './routes/auth';
import eventRoutes from './routes/events';
import reserveRoutes from './routes/reserve';
import bookingRoutes from './routes/bookings';
import type { EnvConfig } from './config/env';

const DB_STATES: Record<number, string> = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

export function createApp(env: EnvConfig) {
  const app = express();

  // Required behind Render / reverse proxies so rate-limit reads client IP accurately
  app.set('trust proxy', 1);

  app.use(helmet());

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin) {
          callback(null, true);
          return;
        }
        if (env.CORS_ORIGINS.includes(origin)) {
          callback(null, true);
          return;
        }
        callback(new Error('Not allowed by CORS'));
      },
      credentials: true,
    })
  );

  app.use(express.json({ limit: '100kb' }));

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: env.isTest ? 1000 : 30,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: 'Too many authentication attempts. Please try again later.' },
  });

  const reserveLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: env.isTest ? 1000 : 60,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: 'Too many reservation requests. Please try again shortly.' },
  });

  // Routes
  app.use('/api/auth', authLimiter, authRoutes);
  app.use('/api/events', eventRoutes);
  app.use('/api/reserve', reserveLimiter, reserveRoutes);
  app.use('/api/bookings', bookingRoutes);

  // Health check
  app.get('/api/health', (_req: Request, res: Response) => {
    const db = DB_STATES[mongoose.connection.readyState] ?? 'unknown';
    const isConnected = mongoose.connection.readyState === 1;
    res.status(isConnected ? 200 : 503).json({
      status: isConnected ? 'ok' : 'degraded',
      db,
      uptime: Math.floor(process.uptime()),
    });
  });

  // 404 fallback
  app.use((_req: Request, res: Response) => {
    res.status(404).json({ message: 'Route not found' });
  });

  // Global error handler — never leak stack traces in production
  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    if (err.message === 'Not allowed by CORS') {
      res.status(403).json({ message: 'Origin not allowed by CORS' });
      return;
    }

    if (!env.isTest) {
      console.error('Unhandled error:', env.isProduction ? err.message : err);
    }

    res.status(500).json({
      message: env.isProduction ? 'Internal server error' : err.message || 'Internal server error',
    });
  });

  return app;
}
