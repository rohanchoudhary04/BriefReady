import crypto from 'node:crypto';
import { env } from '../config/env.js';
import type {
  CreatePortalLinkInput,
  PortalAnswerSubmissionInput,
} from '../schemas/portal.schemas.js';
import {
  createSupabasePortalStore,
  PortalServiceError,
  type PortalShareLinkMetadata,
  type PortalStore,
  type PublicPortalData,
  type PublicPortalQuestion,
} from './portalStore.js';

export function generateSecurePortalToken(): string {
  return crypto.randomBytes(32).toString('base64url');
}

export function hashPortalToken(
  rawToken: string,
  pepper = env.portalTokenPepper,
): string {
  const input = pepper ? `${pepper}:${rawToken}` : rawToken;
  return crypto.createHash('sha256').update(input).digest('hex');
}

function isPortalQuestionAnswered(
  question: PublicPortalQuestion,
  answer?: PortalAnswerSubmissionInput,
): boolean {
  if (!answer) return false;
  if (answer.skipped) return !question.required;
  const hasSelected = answer.selectedValues.length > 0;
  const hasCustom = answer.customText.trim().length > 0;

  if (question.answerType === 'text') return hasCustom;
  if (question.answerType === 'yes_no') {
    return (
      answer.selectedValues.some((v) => v === 'Yes' || v === 'No') || hasCustom
    );
  }
  return hasSelected || (question.allowCustomAnswer !== false && hasCustom);
}

export function createPortalService(
  store: PortalStore = createSupabasePortalStore(),
) {
  return {
    async listShareLinks(userJwt: string, projectId: string) {
      await store.verifyOwnerToken(userJwt);
      const links = await store.listProjectShareLinks(userJwt, projectId);
      return { links };
    },

    async createOrRegenerateShareLink(
      userJwt: string,
      input: CreatePortalLinkInput,
    ): Promise<{ link: PortalShareLinkMetadata; rawToken: string }> {
      const { userId } = await store.verifyOwnerToken(userJwt);
      const rawToken = generateSecurePortalToken();
      const tokenHash = hashPortalToken(rawToken);
      const tokenHint = rawToken.slice(-4);
      const expiresAt = new Date(
        Date.now() + input.expiresInDays * 24 * 60 * 60 * 1000,
      ).toISOString();

      const link = await store.createProjectShareLink({
        userJwt,
        userId,
        projectId: input.projectId,
        tokenHash,
        tokenHint,
        expiresAt,
      });

      return { link, rawToken };
    },

    async revokeShareLink(userJwt: string, projectId: string): Promise<void> {
      await store.verifyOwnerToken(userJwt);
      await store.revokeProjectShareLinks(userJwt, projectId);
    },

    async getPublicPortal(rawToken: string): Promise<PublicPortalData> {
      const tokenHash = hashPortalToken(rawToken);
      return store.getPublicPortalByTokenHash(tokenHash);
    },

    async submitPublicAnswers(
      rawToken: string,
      submittedAnswers: PortalAnswerSubmissionInput[],
    ): Promise<{ submittedAt: string; savedCount: number }> {
      const tokenHash = hashPortalToken(rawToken);
      const portal = await store.getPublicPortalByTokenHash(tokenHash);

      const questionMap = new Map<string, PublicPortalQuestion>();
      for (const question of portal.questions) {
        questionMap.set(question.id, question);
      }

      const answerMap = new Map<string, PortalAnswerSubmissionInput>();

      for (const item of submittedAnswers) {
        const question = questionMap.get(item.questionId);
        if (!question) {
          throw new PortalServiceError(
            'PORTAL_INVALID_QUESTION',
            'One or more submitted questions do not belong to this shared project.',
            400,
          );
        }

        if (question.required && item.skipped) {
          throw new PortalServiceError(
            'PORTAL_REQUIRED_MISSING',
            `Question "${question.title}" is required and cannot be skipped.`,
            400,
          );
        }

        if (
          question.options &&
          question.options.length > 0 &&
          item.selectedValues.length > 0
        ) {
          const allowedValues = new Set(question.options.map((o) => o.value));
          const hasDisallowed = item.selectedValues.some(
            (val) => !allowedValues.has(val),
          );
          if (hasDisallowed) {
            throw new PortalServiceError(
              'PORTAL_INVALID_SUBMISSION',
              `Submitted option value is invalid for "${question.title}".`,
              400,
            );
          }
        }

        if (
          question.answerType === 'yes_no' &&
          item.selectedValues.some((val) => val !== 'Yes' && val !== 'No')
        ) {
          throw new PortalServiceError(
            'PORTAL_INVALID_SUBMISSION',
            `Yes/No question "${question.title}" only accepts Yes or No.`,
            400,
          );
        }

        if (
          (question.answerType === 'multiple_choice' ||
            question.answerType === 'single_select' ||
            question.answerType === 'yes_no') &&
          item.selectedValues.length > 1
        ) {
          throw new PortalServiceError(
            'PORTAL_INVALID_SUBMISSION',
            `Question "${question.title}" only accepts a single selected option.`,
            400,
          );
        }

        answerMap.set(item.questionId, {
          ...item,
          customText: item.customText.trim(),
        });
      }

      for (const question of portal.questions) {
        if (!question.required) continue;
        const incoming = answerMap.get(question.id);
        const existing = portal.answers[question.id];
        const effective: PortalAnswerSubmissionInput | undefined =
          incoming ??
          (existing
            ? {
                questionId: question.id,
                selectedValues: existing.selectedValues,
                customText: existing.customText,
                skipped: existing.skipped,
              }
            : undefined);

        if (!isPortalQuestionAnswered(question, effective)) {
          throw new PortalServiceError(
            'PORTAL_REQUIRED_MISSING',
            `Please answer all required questions before submitting (missing: "${question.title}").`,
            400,
          );
        }
      }

      return store.submitPublicAnswersByTokenHash(
        tokenHash,
        Array.from(answerMap.values()),
      );
    },
  };
}

export const portalService = createPortalService();
