import { env } from '../config/env.js';
import type { PortalAnswerSubmissionInput } from '../schemas/portal.schemas.js';

export type PortalErrorCode =
  | 'PORTAL_NOT_CONFIGURED'
  | 'PORTAL_UNAUTHORIZED'
  | 'PORTAL_FORBIDDEN'
  | 'PORTAL_NOT_FOUND'
  | 'PORTAL_QUESTIONS_NOT_SAVED'
  | 'PORTAL_TOKEN_INVALID'
  | 'PORTAL_TOKEN_EXPIRED'
  | 'PORTAL_TOKEN_REVOKED'
  | 'PORTAL_INVALID_QUESTION'
  | 'PORTAL_REQUIRED_MISSING'
  | 'PORTAL_INVALID_SUBMISSION'
  | 'PORTAL_STORAGE_ERROR';

export class PortalServiceError extends Error {
  readonly code: PortalErrorCode;
  readonly statusCode: number;

  constructor(code: PortalErrorCode, message: string, statusCode = 400) {
    super(message);
    this.name = 'PortalServiceError';
    this.code = code;
    this.statusCode = statusCode;
  }
}

export interface PortalShareLinkMetadata {
  id: string;
  projectId: string;
  tokenHint: string;
  expiresAt: string;
  revokedAt: string | null;
  lastAccessedAt: string | null;
  submittedAt: string | null;
  submissionCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface PublicPortalQuestion {
  id: string;
  projectId: string;
  category: string;
  title: string;
  whyItMatters: string;
  priority: 'High' | 'Medium' | 'Low';
  required: boolean;
  answerType:
    | 'multiple_choice'
    | 'single_select'
    | 'multiple_select'
    | 'text'
    | 'yes_no';
  options?: Array<{
    id: string;
    label: string;
    value: string;
    description?: string;
  }>;
  allowCustomAnswer?: boolean;
  placeholder?: string;
  sourceTag: string;
}

export interface PublicPortalAnswer {
  questionId: string;
  selectedValues: string[];
  customText: string;
  skipped: boolean;
  updatedAt: string;
}

export interface PublicPortalData {
  projectName: string;
  category: string;
  timeline: string;
  expiresAt: string;
  submittedAt: string | null;
  questions: PublicPortalQuestion[];
  answers: Record<string, PublicPortalAnswer>;
}

export interface PortalStore {
  verifyOwnerToken(userJwt: string): Promise<{ userId: string }>;
  listProjectShareLinks(
    userJwt: string,
    projectId: string,
  ): Promise<PortalShareLinkMetadata[]>;
  createProjectShareLink(params: {
    userJwt: string;
    userId: string;
    projectId: string;
    tokenHash: string;
    tokenHint: string;
    expiresAt: string;
  }): Promise<PortalShareLinkMetadata>;
  revokeProjectShareLinks(userJwt: string, projectId: string): Promise<void>;
  getPublicPortalByTokenHash(tokenHash: string): Promise<PublicPortalData>;
  submitPublicAnswersByTokenHash(
    tokenHash: string,
    answers: PortalAnswerSubmissionInput[],
  ): Promise<{ submittedAt: string; savedCount: number }>;
}

interface ShareLinkDbRow {
  id: string;
  project_id: string;
  token_hint: string;
  expires_at: string;
  revoked_at: string | null;
  last_accessed_at: string | null;
  submitted_at: string | null;
  submission_count: number;
  created_at: string;
  updated_at: string;
}

function mapLinkRow(row: ShareLinkDbRow): PortalShareLinkMetadata {
  return {
    id: row.id,
    projectId: row.project_id,
    tokenHint: row.token_hint,
    expiresAt: row.expires_at,
    revokedAt: row.revoked_at,
    lastAccessedAt: row.last_accessed_at,
    submittedAt: row.submitted_at,
    submissionCount: row.submission_count,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function requireSupabaseBackendConfig(): { url: string; key: string } {
  if (!env.isSupabaseConfigured) {
    throw new PortalServiceError(
      'PORTAL_NOT_CONFIGURED',
      'Supabase connection is not configured on the backend server (set SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY).',
      503,
    );
  }
  return { url: env.supabaseUrl, key: env.supabasePublishableKey };
}

function mapRpcErrorCode(code?: string): PortalServiceError {
  switch (code) {
    case 'PORTAL_TOKEN_REVOKED':
      return new PortalServiceError(
        'PORTAL_TOKEN_REVOKED',
        'This clarification link has been revoked by the project owner.',
        410,
      );
    case 'PORTAL_TOKEN_EXPIRED':
      return new PortalServiceError(
        'PORTAL_TOKEN_EXPIRED',
        'This clarification link has expired. Please request a new link from the project owner.',
        410,
      );
    case 'PORTAL_INVALID_QUESTION':
      return new PortalServiceError(
        'PORTAL_INVALID_QUESTION',
        'One or more submitted answers do not belong to this project.',
        400,
      );
    case 'PORTAL_REQUIRED_MISSING':
      return new PortalServiceError(
        'PORTAL_REQUIRED_MISSING',
        'Please answer all required clarification questions before submitting.',
        400,
      );
    case 'PORTAL_INVALID_SUBMISSION':
      return new PortalServiceError(
        'PORTAL_INVALID_SUBMISSION',
        'Invalid clarification answer submission payload.',
        400,
      );
    default:
      return new PortalServiceError(
        'PORTAL_TOKEN_INVALID',
        'This clarification link is invalid or no longer available.',
        404,
      );
  }
}

const SHARE_LINK_PUBLIC_COLUMNS =
  'id,project_id,token_hint,expires_at,revoked_at,last_accessed_at,submitted_at,submission_count,created_at,updated_at';

export function createSupabasePortalStore(): PortalStore {
  async function supabaseRequest<T>(
    path: string,
    init: RequestInit & { userJwt?: string } = {},
  ): Promise<T> {
    const { url, key } = requireSupabaseBackendConfig();
    const { userJwt, ...fetchInit } = init;
    const headers: Record<string, string> = {
      apikey: key,
      'Content-Type': 'application/json',
      ...(userJwt ? { Authorization: `Bearer ${userJwt}` } : {}),
      ...(fetchInit.headers as Record<string, string> | undefined),
    };

    const response = await fetch(`${url}${path}`, {
      ...fetchInit,
      headers,
    });

    const text = await response.text();
    let parsed: unknown = null;
    if (text) {
      try {
        parsed = JSON.parse(text);
      } catch {
        parsed = null;
      }
    }

    if (!response.ok) {
      const msg =
        parsed &&
        typeof parsed === 'object' &&
        'message' in parsed &&
        typeof (parsed as { message?: unknown }).message === 'string'
          ? (parsed as { message: string }).message
          : `Supabase request failed (${response.status}).`;

      if (response.status === 401) {
        throw new PortalServiceError('PORTAL_UNAUTHORIZED', msg, 401);
      }
      if (response.status === 403) {
        throw new PortalServiceError('PORTAL_FORBIDDEN', msg, 403);
      }
      throw new PortalServiceError('PORTAL_STORAGE_ERROR', msg, 502);
    }

    return parsed as T;
  }

  return {
    async verifyOwnerToken(userJwt: string): Promise<{ userId: string }> {
      const data = await supabaseRequest<{ id?: string }>('/auth/v1/user', {
        method: 'GET',
        userJwt,
      });
      if (!data?.id) {
        throw new PortalServiceError(
          'PORTAL_UNAUTHORIZED',
          'Authentication session is invalid or expired.',
          401,
        );
      }
      return { userId: data.id };
    },

    async listProjectShareLinks(
      userJwt: string,
      projectId: string,
    ): Promise<PortalShareLinkMetadata[]> {
      const rows = await supabaseRequest<ShareLinkDbRow[]>(
        `/rest/v1/clarification_share_links?select=${SHARE_LINK_PUBLIC_COLUMNS}&project_id=eq.${encodeURIComponent(projectId)}&order=created_at.desc`,
        { method: 'GET', userJwt },
      );
      return Array.isArray(rows) ? rows.map(mapLinkRow) : [];
    },

    async createProjectShareLink({
      userJwt,
      userId,
      projectId,
      tokenHash,
      tokenHint,
      expiresAt,
    }): Promise<PortalShareLinkMetadata> {
      // 1. Confirm project ownership via RLS
      const projects = await supabaseRequest<Array<{ id: string }>>(
        `/rest/v1/projects?select=id&id=eq.${encodeURIComponent(projectId)}&limit=1`,
        { method: 'GET', userJwt },
      );
      if (!Array.isArray(projects) || projects.length === 0) {
        throw new PortalServiceError(
          'PORTAL_NOT_FOUND',
          'Project not found or you do not have permission to share it.',
          404,
        );
      }

      // 2. Confirm clarification questions exist in Supabase for this project
      const questions = await supabaseRequest<Array<{ id: string }>>(
        `/rest/v1/clarification_questions?select=id&project_id=eq.${encodeURIComponent(projectId)}&limit=1`,
        { method: 'GET', userJwt },
      );
      if (!Array.isArray(questions) || questions.length === 0) {
        throw new PortalServiceError(
          'PORTAL_QUESTIONS_NOT_SAVED',
          'Please save your clarification questions before generating a client share link.',
          400,
        );
      }

      // 3. Revoke any currently active links for this project
      await supabaseRequest<unknown>(
        `/rest/v1/clarification_share_links?project_id=eq.${encodeURIComponent(projectId)}&revoked_at=is.null`,
        {
          method: 'PATCH',
          userJwt,
          headers: { Prefer: 'return=minimal' },
          body: JSON.stringify({ revoked_at: new Date().toISOString() }),
        },
      );

      // 4. Insert new hashed share link (never storing raw token)
      const inserted = await supabaseRequest<ShareLinkDbRow[]>(
        `/rest/v1/clarification_share_links?select=${SHARE_LINK_PUBLIC_COLUMNS}`,
        {
          method: 'POST',
          userJwt,
          headers: { Prefer: 'return=representation' },
          body: JSON.stringify({
            project_id: projectId,
            user_id: userId,
            token_hash: tokenHash,
            token_hint: tokenHint,
            expires_at: expiresAt,
          }),
        },
      );

      const first = Array.isArray(inserted) ? inserted[0] : undefined;
      if (!first) {
        throw new PortalServiceError(
          'PORTAL_STORAGE_ERROR',
          'Failed to create share link record.',
          502,
        );
      }

      return mapLinkRow(first);
    },

    async revokeProjectShareLinks(
      userJwt: string,
      projectId: string,
    ): Promise<void> {
      await supabaseRequest<unknown>(
        `/rest/v1/clarification_share_links?project_id=eq.${encodeURIComponent(projectId)}&revoked_at=is.null`,
        {
          method: 'PATCH',
          userJwt,
          headers: { Prefer: 'return=minimal' },
          body: JSON.stringify({ revoked_at: new Date().toISOString() }),
        },
      );
    },

    async getPublicPortalByTokenHash(
      tokenHash: string,
    ): Promise<PublicPortalData> {
      const result = await supabaseRequest<{
        ok: boolean;
        code?: string;
        portal?: PublicPortalData;
      }>('/rest/v1/rpc/get_shared_clarification_portal', {
        method: 'POST',
        body: JSON.stringify({ p_token_hash: tokenHash }),
      });

      if (!result?.ok || !result.portal) {
        throw mapRpcErrorCode(result?.code);
      }

      return result.portal;
    },

    async submitPublicAnswersByTokenHash(
      tokenHash: string,
      answers: PortalAnswerSubmissionInput[],
    ): Promise<{ submittedAt: string; savedCount: number }> {
      const result = await supabaseRequest<{
        ok: boolean;
        code?: string;
        submittedAt?: string;
        savedCount?: number;
      }>('/rest/v1/rpc/submit_shared_clarification_answers', {
        method: 'POST',
        body: JSON.stringify({
          p_token_hash: tokenHash,
          p_answers: answers,
        }),
      });

      if (!result?.ok || !result.submittedAt) {
        throw mapRpcErrorCode(result?.code);
      }

      return {
        submittedAt: result.submittedAt,
        savedCount: result.savedCount ?? answers.length,
      };
    },
  };
}
