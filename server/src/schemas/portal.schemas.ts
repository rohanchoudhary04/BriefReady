import { z } from 'zod';

export const portalTokenRegex = /^[A-Za-z0-9_-]{24,128}$/;

export const portalTokenParamSchema = z.object({
  token: z
    .string()
    .trim()
    .regex(portalTokenRegex, 'Invalid portal share token format.'),
});

export const portalProjectIdParamSchema = z.object({
  projectId: z.string().trim().uuid('Valid project ID UUID is required.'),
});

export const createPortalLinkSchema = z.object({
  projectId: z.string().trim().uuid('Valid project ID UUID is required.'),
  expiresInDays: z.coerce.number().int().min(1).max(90).default(7),
});

export const portalAnswerItemSchema = z.object({
  questionId: z.string().trim().uuid('Valid question ID UUID is required.'),
  selectedValues: z
    .array(z.string().trim().min(1).max(500))
    .max(30)
    .default([]),
  customText: z.string().max(4000).default(''),
  skipped: z.boolean().default(false),
});

export const submitPortalAnswersSchema = z.object({
  answers: z
    .array(portalAnswerItemSchema)
    .min(1, 'At least one answer must be provided.')
    .max(50),
});

export type CreatePortalLinkInput = z.infer<typeof createPortalLinkSchema>;
export type PortalAnswerSubmissionInput = z.infer<typeof portalAnswerItemSchema>;
export type SubmitPortalAnswersInput = z.infer<typeof submitPortalAnswersSchema>;
