import { Router, type NextFunction, type Request, type Response } from 'express';
import rateLimit from 'express-rate-limit';
import {
  createPortalLinkSchema,
  portalProjectIdParamSchema,
  portalTokenParamSchema,
  submitPortalAnswersSchema,
} from '../schemas/portal.schemas.js';
import {
  createPortalService,
  portalService,
} from '../services/portalService.js';
import { PortalServiceError } from '../services/portalStore.js';

function extractBearerToken(req: Request): string {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    throw new PortalServiceError(
      'PORTAL_UNAUTHORIZED',
      'Authorization bearer token is required.',
      401,
    );
  }
  const token = header.slice('Bearer '.length).trim();
  if (!token) {
    throw new PortalServiceError(
      'PORTAL_UNAUTHORIZED',
      'Authorization bearer token is empty.',
      401,
    );
  }
  return token;
}

export function createPortalRouter(
  service: ReturnType<typeof createPortalService> = portalService,
) {
  const router = Router();

  router.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  });

  const ownerLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 30,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: {
      ok: false,
      code: 'RATE_LIMITED',
      message: 'Too many share link requests. Please wait a moment and try again.',
    },
  });

  const publicLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 20,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: {
      ok: false,
      code: 'RATE_LIMITED',
      message: 'Too many requests for this clarification portal. Please wait a minute and try again.',
    },
  });

  router.get(
    '/links/:projectId',
    ownerLimiter,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const userJwt = extractBearerToken(req);
        const parsed = portalProjectIdParamSchema.safeParse(req.params);
        if (!parsed.success) {
          throw new PortalServiceError(
            'PORTAL_INVALID_SUBMISSION',
            parsed.error.issues[0]?.message ?? 'Invalid project ID.',
            400,
          );
        }
        const data = await service.listShareLinks(
          userJwt,
          parsed.data.projectId,
        );
        res.status(200).json({ ok: true, data });
      } catch (err) {
        next(err);
      }
    },
  );

  router.post(
    '/links',
    ownerLimiter,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const userJwt = extractBearerToken(req);
        const parsed = createPortalLinkSchema.safeParse(req.body);
        if (!parsed.success) {
          throw new PortalServiceError(
            'PORTAL_INVALID_SUBMISSION',
            parsed.error.issues[0]?.message ?? 'Invalid share link request.',
            400,
          );
        }
        const data = await service.createOrRegenerateShareLink(
          userJwt,
          parsed.data,
        );
        res.status(201).json({ ok: true, data });
      } catch (err) {
        next(err);
      }
    },
  );

  router.post(
    '/links/:projectId/revoke',
    ownerLimiter,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const userJwt = extractBearerToken(req);
        const parsed = portalProjectIdParamSchema.safeParse(req.params);
        if (!parsed.success) {
          throw new PortalServiceError(
            'PORTAL_INVALID_SUBMISSION',
            parsed.error.issues[0]?.message ?? 'Invalid project ID.',
            400,
          );
        }
        await service.revokeShareLink(userJwt, parsed.data.projectId);
        res.status(200).json({ ok: true });
      } catch (err) {
        next(err);
      }
    },
  );

  router.get(
    '/public/:token',
    publicLimiter,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const parsed = portalTokenParamSchema.safeParse(req.params);
        if (!parsed.success) {
          throw new PortalServiceError(
            'PORTAL_TOKEN_INVALID',
            'This clarification link is invalid or malformed.',
            404,
          );
        }
        const portal = await service.getPublicPortal(parsed.data.token);
        res.status(200).json({ ok: true, data: portal });
      } catch (err) {
        next(err);
      }
    },
  );

  router.post(
    '/public/:token/submit',
    publicLimiter,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const tokenParsed = portalTokenParamSchema.safeParse(req.params);
        if (!tokenParsed.success) {
          throw new PortalServiceError(
            'PORTAL_TOKEN_INVALID',
            'This clarification link is invalid or malformed.',
            404,
          );
        }
        const bodyParsed = submitPortalAnswersSchema.safeParse(req.body);
        if (!bodyParsed.success) {
          throw new PortalServiceError(
            'PORTAL_INVALID_SUBMISSION',
            bodyParsed.error.issues[0]?.message ??
              'Invalid clarification submission payload.',
            400,
          );
        }

        const result = await service.submitPublicAnswers(
          tokenParsed.data.token,
          bodyParsed.data.answers,
        );
        res.status(200).json({ ok: true, data: result });
      } catch (err) {
        next(err);
      }
    },
  );

  return router;
}
