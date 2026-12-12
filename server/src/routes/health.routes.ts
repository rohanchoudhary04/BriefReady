import { Router, type Request, type Response } from 'express';
import { env } from '../config/env.js';

export const healthRouter = Router();

healthRouter.get('/health', (_req: Request, res: Response) => {
  res.status(200).json({
    ok: true,
    status: 'healthy',
    service: 'briefready-ai-backend',
    geminiConfigured: env.isGeminiConfigured,
    model: env.geminiModel,
    timestamp: new Date().toISOString(),
  });
});
