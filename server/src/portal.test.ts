import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from './app.js';
import { createPortalService, hashPortalToken } from './services/portalService.js';
import {
  PortalServiceError,
  type PortalShareLinkMetadata,
  type PortalStore,
  type PublicPortalAnswer,
  type PublicPortalQuestion,
} from './services/portalStore.js';

const PROJECT_A_ID = '11111111-1111-4111-8111-111111111111';
const PROJECT_B_QUESTION_ID = '99999999-9999-4999-8999-999999999999';
const Q_AUTH_ID = '22222222-2222-4222-8222-222222222222';
const Q_NOTES_ID = '33333333-3333-4333-8333-333333333333';

interface StoredLink extends PortalShareLinkMetadata {
  userId: string;
  tokenHash: string;
}

function createInMemoryPortalStore(): {
  store: PortalStore;
  links: StoredLink[];
  answers: Record<string, PublicPortalAnswer>;
} {
  const links: StoredLink[] = [];
  const answers: Record<string, PublicPortalAnswer> = {};
  const questions: PublicPortalQuestion[] = [
    {
      id: Q_AUTH_ID,
      projectId: PROJECT_A_ID,
      category: 'Authentication & Security',
      title: 'Which authentication methods should be supported?',
      whyItMatters: 'Determines sign-in flow.',
      priority: 'High',
      required: true,
      answerType: 'multiple_choice',
      options: [
        { id: 'opt-1', label: 'Email & Password', value: 'Email & Password' },
        { id: 'opt-2', label: 'Google OAuth', value: 'Google OAuth' },
      ],
      allowCustomAnswer: true,
      sourceTag: 'Missing: Authentication',
    },
    {
      id: Q_NOTES_ID,
      projectId: PROJECT_A_ID,
      category: 'Design & Experience',
      title: 'Any brand guidelines or references?',
      whyItMatters: 'Aligns UI aesthetic.',
      priority: 'Low',
      required: false,
      answerType: 'text',
      allowCustomAnswer: true,
      sourceTag: 'Design',
    },
  ];

  const resolveLink = (tokenHash: string): StoredLink => {
    const found = links.find((l) => l.tokenHash === tokenHash);
    if (!found) {
      throw new PortalServiceError(
        'PORTAL_TOKEN_INVALID',
        'This clarification link is invalid or no longer available.',
        404,
      );
    }
    if (found.revokedAt) {
      throw new PortalServiceError(
        'PORTAL_TOKEN_REVOKED',
        'This clarification link has been revoked by the project owner.',
        410,
      );
    }
    if (new Date(found.expiresAt).getTime() <= Date.now()) {
      throw new PortalServiceError(
        'PORTAL_TOKEN_EXPIRED',
        'This clarification link has expired.',
        410,
      );
    }
    return found;
  };

  const store: PortalStore = {
    async verifyOwnerToken(userJwt) {
      if (userJwt !== 'owner-a-jwt') {
        throw new PortalServiceError(
          'PORTAL_UNAUTHORIZED',
          'Unauthorized owner session.',
          401,
        );
      }
      return { userId: 'user-a' };
    },

    async listProjectShareLinks(userJwt, projectId) {
      if (userJwt !== 'owner-a-jwt' || projectId !== PROJECT_A_ID) return [];
      return links
        .filter((l) => l.projectId === projectId)
        .map((link) => ({
          id: link.id,
          projectId: link.projectId,
          tokenHint: link.tokenHint,
          expiresAt: link.expiresAt,
          revokedAt: link.revokedAt,
          lastAccessedAt: link.lastAccessedAt,
          submittedAt: link.submittedAt,
          submissionCount: link.submissionCount,
          createdAt: link.createdAt,
          updatedAt: link.updatedAt,
        }));
    },

    async createProjectShareLink({
      userId,
      projectId,
      tokenHash,
      tokenHint,
      expiresAt,
    }) {
      if (projectId !== PROJECT_A_ID) {
        throw new PortalServiceError('PORTAL_NOT_FOUND', 'Project not found.', 404);
      }
      const now = new Date().toISOString();
      for (const existing of links) {
        if (existing.projectId === projectId && !existing.revokedAt) {
          existing.revokedAt = now;
        }
      }
      const created: StoredLink = {
        id: `link-${links.length + 1}`,
        userId,
        projectId,
        tokenHash,
        tokenHint,
        expiresAt,
        revokedAt: null,
        lastAccessedAt: null,
        submittedAt: null,
        submissionCount: 0,
        createdAt: now,
        updatedAt: now,
      };
      links.unshift(created);
      return {
        id: created.id,
        projectId: created.projectId,
        tokenHint: created.tokenHint,
        expiresAt: created.expiresAt,
        revokedAt: created.revokedAt,
        lastAccessedAt: created.lastAccessedAt,
        submittedAt: created.submittedAt,
        submissionCount: created.submissionCount,
        createdAt: created.createdAt,
        updatedAt: created.updatedAt,
      };
    },

    async revokeProjectShareLinks(_userJwt, projectId) {
      const now = new Date().toISOString();
      for (const existing of links) {
        if (existing.projectId === projectId && !existing.revokedAt) {
          existing.revokedAt = now;
        }
      }
    },

    async getPublicPortalByTokenHash(tokenHash) {
      const link = resolveLink(tokenHash);
      link.lastAccessedAt = new Date().toISOString();
      return {
        projectName: 'NovaCart E-commerce',
        category: 'E-commerce',
        timeline: '1–3 months',
        expiresAt: link.expiresAt,
        submittedAt: link.submittedAt,
        questions,
        answers: { ...answers },
      };
    },

    async submitPublicAnswersByTokenHash(tokenHash, submitted) {
      const link = resolveLink(tokenHash);
      const now = new Date().toISOString();
      for (const item of submitted) {
        answers[item.questionId] = {
          questionId: item.questionId,
          selectedValues: item.selectedValues,
          customText: item.customText,
          skipped: item.skipped,
          updatedAt: now,
        };
      }
      link.submittedAt = now;
      link.submissionCount += 1;
      return { submittedAt: now, savedCount: submitted.length };
    },
  };

  return { store, links, answers };
}

describe('Shareable Client Clarification Portal', () => {
  it('stores only token hashes, hides tokenHash from responses, and allows valid public read + answer submission', async () => {
    const { store, links, answers } = createInMemoryPortalStore();
    const app = createApp(undefined, createPortalService(store));

    // Unauthenticated owner route rejected
    const unauthRes = await request(app)
      .post('/api/portal/links')
      .send({ projectId: PROJECT_A_ID, expiresInDays: 7 });
    expect(unauthRes.status).toBe(401);

    // Owner generates share link
    const createRes = await request(app)
      .post('/api/portal/links')
      .set('Authorization', 'Bearer owner-a-jwt')
      .send({ projectId: PROJECT_A_ID, expiresInDays: 7 });

    expect(createRes.status).toBe(201);
    expect(createRes.body.ok).toBe(true);
    const rawToken = createRes.body.data.rawToken as string;
    expect(rawToken.length).toBeGreaterThanOrEqual(32);

    // Only hashed token is stored in DB, never plaintext token, and hash is never returned
    expect(links).toHaveLength(1);
    expect(links[0].tokenHash).toBe(hashPortalToken(rawToken));
    expect(links[0].tokenHash).not.toBe(rawToken);
    expect(JSON.stringify(createRes.body)).not.toContain(links[0].tokenHash);

    // Public GET succeeds without authentication & returns only safe project context
    const getRes = await request(app).get(`/api/portal/public/${rawToken}`);
    expect(getRes.status).toBe(200);
    expect(getRes.body.data.projectName).toBe('NovaCart E-commerce');
    expect(getRes.body.data.questions).toHaveLength(2);
    expect(JSON.stringify(getRes.body)).not.toContain('user-a');
    expect(JSON.stringify(getRes.body)).not.toContain(links[0].tokenHash);

    // Required question validation enforced on backend
    const missingReqRes = await request(app)
      .post(`/api/portal/public/${rawToken}/submit`)
      .send({
        answers: [
          {
            questionId: Q_NOTES_ID,
            selectedValues: [],
            customText: 'Minimal monochrome aesthetic',
            skipped: false,
          },
        ],
      });
    expect(missingReqRes.status).toBe(400);
    expect(missingReqRes.body.code).toBe('PORTAL_REQUIRED_MISSING');

    // Cross-project question ID rejected
    const crossProjectRes = await request(app)
      .post(`/api/portal/public/${rawToken}/submit`)
      .send({
        answers: [
          {
            questionId: PROJECT_B_QUESTION_ID,
            selectedValues: ['Email & Password'],
            customText: '',
            skipped: false,
          },
        ],
      });
    expect(crossProjectRes.status).toBe(400);
    expect(crossProjectRes.body.code).toBe('PORTAL_INVALID_QUESTION');

    // Valid client submission saves and syncs answers
    const submitRes = await request(app)
      .post(`/api/portal/public/${rawToken}/submit`)
      .send({
        answers: [
          {
            questionId: Q_AUTH_ID,
            selectedValues: ['Google OAuth'],
            customText: '',
            skipped: false,
          },
          {
            questionId: Q_NOTES_ID,
            selectedValues: [],
            customText: 'Clean purple and navy palette',
            skipped: false,
          },
        ],
      });
    expect(submitRes.status).toBe(200);
    expect(submitRes.body.ok).toBe(true);
    expect(submitRes.body.data.savedCount).toBe(2);
    expect(answers[Q_AUTH_ID]?.selectedValues).toEqual(['Google OAuth']);
    expect(links[0].submissionCount).toBe(1);
  });

  it('rejects invalid, expired, and revoked tokens cleanly and supports regeneration', async () => {
    const { store, links } = createInMemoryPortalStore();
    const app = createApp(undefined, createPortalService(store));

    // Invalid short/unknown tokens
    const malformedRes = await request(app).get('/api/portal/public/bad');
    expect(malformedRes.status).toBe(404);
    expect(malformedRes.body.code).toBe('PORTAL_TOKEN_INVALID');

    const unknownRes = await request(app).get(
      '/api/portal/public/abcdefghijklmnopqrstuvwxyz123456',
    );
    expect(unknownRes.status).toBe(404);
    expect(unknownRes.body.code).toBe('PORTAL_TOKEN_INVALID');

    // Generate link #1
    const firstCreate = await request(app)
      .post('/api/portal/links')
      .set('Authorization', 'Bearer owner-a-jwt')
      .send({ projectId: PROJECT_A_ID, expiresInDays: 7 });
    const token1 = firstCreate.body.data.rawToken as string;

    // Regenerate link #2 -> link #1 immediately revoked
    const secondCreate = await request(app)
      .post('/api/portal/links')
      .set('Authorization', 'Bearer owner-a-jwt')
      .send({ projectId: PROJECT_A_ID, expiresInDays: 14 });
    const token2 = secondCreate.body.data.rawToken as string;
    expect(token2).not.toBe(token1);

    const revokedOldRes = await request(app).get(`/api/portal/public/${token1}`);
    expect(revokedOldRes.status).toBe(410);
    expect(revokedOldRes.body.code).toBe('PORTAL_TOKEN_REVOKED');

    const activeNewRes = await request(app).get(`/api/portal/public/${token2}`);
    expect(activeNewRes.status).toBe(200);

    // Simulate expired token2
    links[0].expiresAt = new Date(Date.now() - 60_000).toISOString();
    const expiredGetRes = await request(app).get(`/api/portal/public/${token2}`);
    expect(expiredGetRes.status).toBe(410);
    expect(expiredGetRes.body.code).toBe('PORTAL_TOKEN_EXPIRED');

    const expiredSubmitRes = await request(app)
      .post(`/api/portal/public/${token2}/submit`)
      .send({
        answers: [
          {
            questionId: Q_AUTH_ID,
            selectedValues: ['Google OAuth'],
            customText: '',
            skipped: false,
          },
        ],
      });
    expect(expiredSubmitRes.status).toBe(410);
    expect(expiredSubmitRes.body.code).toBe('PORTAL_TOKEN_EXPIRED');

    // Regenerate link #3 and manually revoke via owner endpoint
    const thirdCreate = await request(app)
      .post('/api/portal/links')
      .set('Authorization', 'Bearer owner-a-jwt')
      .send({ projectId: PROJECT_A_ID, expiresInDays: 7 });
    const token3 = thirdCreate.body.data.rawToken as string;

    const revokeRes = await request(app)
      .post(`/api/portal/links/${PROJECT_A_ID}/revoke`)
      .set('Authorization', 'Bearer owner-a-jwt');
    expect(revokeRes.status).toBe(200);

    const afterRevokeRes = await request(app).get(
      `/api/portal/public/${token3}`,
    );
    expect(afterRevokeRes.status).toBe(410);
    expect(afterRevokeRes.body.code).toBe('PORTAL_TOKEN_REVOKED');
  });
});
