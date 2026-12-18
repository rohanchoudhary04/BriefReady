import cors from 'cors';
import express, { type NextFunction, type Request, type Response } from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import { createAiRouter } from './routes/ai.routes.js';
import { healthRouter } from './routes/health.routes.js';
import { createPortalRouter } from './routes/portal.routes.js';
import { AiServiceError } from './services/geminiClient.js';
import type { createAiService } from './services/aiService.js';
import type { createPortalService } from './services/portalService.js';
import { PortalServiceError } from './services/portalStore.js';

export function parseAllowedOrigins(rawOrigin: string): string[] {
  return rawOrigin
    .split(',')
    .map((origin) => {
      let cleaned = origin
        .trim()
        .replace(/^['"]|['"]$/g, '')
        .trim()
        .replace(/\/+$/, '');
      if (
        cleaned &&
        cleaned !== '*' &&
        !/^https?:\/\//i.test(cleaned)
      ) {
        const isLocalHost = /^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(cleaned);
        cleaned = `${isLocalHost ? 'http' : 'https'}://${cleaned}`;
      }
      return cleaned;
    })
    .filter(Boolean);
}

export function isOriginAllowed(origin: string, allowedPatterns: string[]): boolean {
  const normalized = origin.trim().replace(/\/+$/, '');
  for (const pattern of allowedPatterns) {
    if (pattern === '*' || pattern.toLowerCase() === normalized.toLowerCase()) {
      return true;
    }
    if (pattern.includes('*')) {
      const escaped = pattern
        .replace(/[.+?^${}()|[\]\\]/g, '\\$&')
        .replace(/\*/g, '[^/]+');
      if (new RegExp(`^${escaped}$`, 'i').test(normalized)) {
        return true;
      }
    }
  }
  return false;
}

export function createApp(
  customAiService?: ReturnType<typeof createAiService>,
  customPortalService?: ReturnType<typeof createPortalService>,
) {
  const app = express();

  // Required behind Render / reverse proxies for accurate rate-limiter IP detection
  app.set('trust proxy', 1);

  const allowedOrigins = parseAllowedOrigins(env.clientOrigin);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) {
          callback(null, true);
          return;
        }
        if (isOriginAllowed(origin, allowedOrigins)) {
          callback(null, true);
          return;
        }
        console.warn(
          `[BriefReady CORS] Blocked origin "${origin}". Allowed CLIENT_ORIGIN: [${allowedOrigins.join(', ')}]`,
        );
        callback(new Error('Origin not allowed by CORS'));
      },
      methods: ['GET', 'POST', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
      credentials: false,
      optionsSuccessStatus: 204,
    }),
  );
  app.use(express.json({ limit: '150kb' }));

  app.get('/', (_req: Request, res: Response) => {
    res.status(200).json({
      ok: true,
      service: 'briefready-ai-backend',
      health: '/api/health',
    });
  });

  app.use('/api', healthRouter);
  app.use('/api/ai', createAiRouter(customAiService));
  app.use('/api/portal', createPortalRouter(customPortalService));

  app.use((_req: Request, res: Response) => {
    res.status(404).json({
      ok: false,
      code: 'NOT_FOUND',
      message: 'API endpoint not found.',
    });
  });

  app.use(
    (err: unknown, _req: Request, res: Response, _next: NextFunction) => {
      if (err instanceof AiServiceError) {
        res.status(err.statusCode).json({
          ok: false,
          code: err.code,
          message: err.message,
        });
        return;
      }

      if (err instanceof PortalServiceError) {
        res.status(err.statusCode).json({
          ok: false,
          code: err.code,
          message: err.message,
        });
        return;
      }

      if (err instanceof Error && err.message === 'Origin not allowed by CORS') {
        res.status(403).json({
          ok: false,
          code: 'CORS_FORBIDDEN',
          message: 'Origin not allowed.',
        });
        return;
      }

      if (
        err instanceof SyntaxError &&
        'status' in err &&
        (err as { status?: number }).status === 400
      ) {
        res.status(400).json({
          ok: false,
          code: 'INVALID_JSON',
          message: 'Malformed JSON request body.',
        });
        return;
      }

      res.status(500).json({
        ok: false,
        code: 'INTERNAL_ERROR',
        message: 'Unexpected server error occurred.',
      });
    },
  );

  return app;
}
