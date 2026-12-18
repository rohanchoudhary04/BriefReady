import { resolveApiUrl } from '@/lib/apiConfig';
import { getSupabaseClient, getSupabaseConfig } from '@/lib/supabase';
import type { ClarificationAnswer, ClarificationQuestion } from '@/types/clarification';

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

export interface PublicPortalData {
  projectName: string;
  category: string;
  timeline: string;
  expiresAt: string;
  submittedAt: string | null;
  questions: ClarificationQuestion[];
  answers: Record<string, ClarificationAnswer>;
}

export class PortalApiError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(message: string, code = 'PORTAL_ERROR', status = 400) {
    super(message);
    this.name = 'PortalApiError';
    this.code = code;
    this.status = status;
  }
}

async function getAuthenticatedBearerToken(): Promise<string> {
  if (!getSupabaseConfig().isConfigured) {
    throw new PortalApiError(
      'Supabase authentication is not configured.',
      'PORTAL_UNAUTHORIZED',
      401,
    );
  }
  const client = getSupabaseClient();
  const { data, error } = await client.auth.getSession();
  if (error || !data.session?.access_token) {
    throw new PortalApiError(
      'Please sign in again to manage client share links.',
      'PORTAL_UNAUTHORIZED',
      401,
    );
  }
  return data.session.access_token;
}

async function parsePortalResponse<T>(response: Response): Promise<T> {
  const json = (await response.json().catch(() => null)) as
    | { ok?: boolean; code?: string; message?: string; data?: T }
    | null;

  if (!response.ok || !json || json.ok !== true) {
    throw new PortalApiError(
      json?.message ?? `Request failed with status ${response.status}.`,
      json?.code ?? 'PORTAL_ERROR',
      response.status,
    );
  }

  return json.data as T;
}

export async function fetchProjectShareLinks(
  projectId: string,
): Promise<PortalShareLinkMetadata[]> {
  const token = await getAuthenticatedBearerToken();
  const response = await fetch(
    resolveApiUrl(`/api/portal/links/${encodeURIComponent(projectId)}`),
    {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  );
  const data = await parsePortalResponse<{ links: PortalShareLinkMetadata[] }>(
    response,
  );
  return data.links ?? [];
}

export async function generateProjectShareLink(
  projectId: string,
  expiresInDays = 7,
): Promise<{ link: PortalShareLinkMetadata; rawToken: string }> {
  const token = await getAuthenticatedBearerToken();
  const response = await fetch(resolveApiUrl('/api/portal/links'), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ projectId, expiresInDays }),
  });
  return parsePortalResponse<{ link: PortalShareLinkMetadata; rawToken: string }>(
    response,
  );
}

export async function revokeProjectShareLinks(projectId: string): Promise<void> {
  const token = await getAuthenticatedBearerToken();
  const response = await fetch(
    resolveApiUrl(`/api/portal/links/${encodeURIComponent(projectId)}/revoke`),
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  );
  await parsePortalResponse<unknown>(response);
}

export async function fetchPublicPortal(
  shareToken: string,
): Promise<PublicPortalData> {
  const response = await fetch(
    resolveApiUrl(`/api/portal/public/${encodeURIComponent(shareToken)}`),
    {
      method: 'GET',
    },
  );
  return parsePortalResponse<PublicPortalData>(response);
}

export async function submitPublicPortalAnswers(
  shareToken: string,
  answers: ClarificationAnswer[],
): Promise<{ submittedAt: string; savedCount: number }> {
  const response = await fetch(
    resolveApiUrl(`/api/portal/public/${encodeURIComponent(shareToken)}/submit`),
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        answers: answers.map((ans) => ({
          questionId: ans.questionId,
          selectedValues: ans.selectedValues,
          customText: ans.customText,
          skipped: ans.skipped,
        })),
      }),
    },
  );
  return parsePortalResponse<{ submittedAt: string; savedCount: number }>(
    response,
  );
}
