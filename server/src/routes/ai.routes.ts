import { Router, type NextFunction, type Request, type Response } from 'express';
import rateLimit from 'express-rate-limit';
import type { z } from 'zod';
import {
  analyzeRequestSchema,
  extractMessageRequestSchema,
  generateBriefRequestSchema,
  questionsRequestSchema,
} from '../schemas/ai.schemas.js';
import { aiService, createAiService } from '../services/aiService.js';

function validateBody<T>(schema: z.ZodType<T>) {
  return (req: Request, res: Response, next: NextFunction) => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        ok: false,
        code: 'VALIDATION_ERROR',
        message: 'Invalid request payload.',
        issues: parsed.error.issues.map((issue) => ({
          path: issue.path.join('.'),
          message: issue.message,
        })),
      });
      return;
    }
    req.body = parsed.data;
    next();
  };
}

export function createAiRouter(service: ReturnType<typeof createAiService> = aiService) {
  const router = Router();

  const limiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 30,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: {
      ok: false,
      code: 'RATE_LIMITED',
      message: 'Too many AI requests. Please wait a moment and try again.',
    },
  });

  router.use(limiter);

  router.post(
    '/extract-message',
    validateBody(extractMessageRequestSchema),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const result = await service.extractClientMessage(req.body);
        res.status(200).json({ ok: true, ...result });
      } catch (err) {
        next(err);
      }
    },
  );

  router.post(
    '/analyze',
    validateBody(analyzeRequestSchema),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const result = await service.analyzeProject(req.body);
        res.status(200).json({ ok: true, ...result });
      } catch (err) {
        next(err);
      }
    },
  );

  router.post(
    '/questions',
    validateBody(questionsRequestSchema),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const result = await service.generateQuestions(req.body);
        res.status(200).json({ ok: true, ...result });
      } catch (err) {
        next(err);
      }
    },
  );

  router.post(
    '/generate-brief',
    validateBody(generateBriefRequestSchema),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const result = await service.generateBrief(req.body);
        res.status(200).json({ ok: true, ...result });
      } catch (err) {
        next(err);
      }
    },
  );

  return router;
}
