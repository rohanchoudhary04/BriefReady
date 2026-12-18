import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp, isOriginAllowed, parseAllowedOrigins } from './app.js';
import { createAiService } from './services/aiService.js';
import {
  AiServiceError,
  createGeminiRunner,
  extractJsonString,
  type GeminiRunner,
} from './services/geminiClient.js';
import { verifyExactSourceQuote } from './services/evidenceGuardrails.js';

const sampleBriefPayload = {
  id: 'proj-test-1',
  projectName: 'NovaCart E-commerce',
  category: 'E-commerce',
  description:
    'Online storefront where shoppers browse products, add items to cart, and complete checkout.',
  targetAudience: 'Retail shoppers and store managers',
  mainObjectives: 'Launch a reliable direct-to-consumer store.',
  expectedFeatures: ['Product catalog', 'Shopping cart', 'Order tracking'],
  timeline: '1–3 months',
  additionalInfo: 'React + PostgreSQL preferred.',
};

const sampleAnalysisPayload = {
  completenessScore: 76,
  confirmedRequirements: [
    {
      id: 'conf-1',
      title: 'Product catalog',
      description: 'Searchable storefront catalog',
      source: 'Expected Features',
    },
  ],
  missingInformation: [
    {
      id: 'missing-auth',
      area: 'Authentication',
      title: 'Authentication Requirements',
      whyItMatters: 'Clarifies login flow.',
      priority: 'High' as const,
    },
  ],
  unclearRequirements: [],
  potentialRisks: [
    {
      id: 'risk-1',
      title: 'Missing Auth Scope',
      description: 'Auth method is unconfirmed.',
      level: 'High' as const,
      relatedTo: 'Authentication',
    },
  ],
  importantAssumptions: ['Assumes online card checkout is needed.'],
  descriptionSuggestions: ['Specify supported payment providers.'],
};

describe('BriefReady AI Backend', () => {
  it('returns root service info from GET / and healthy status from GET /api/health without leaking secrets', async () => {
    const app = createApp();
    const rootRes = await request(app).get('/');
    expect(rootRes.status).toBe(200);
    expect(rootRes.body.ok).toBe(true);
    expect(rootRes.body.health).toBe('/api/health');

    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(res.body.status).toBe('healthy');
    expect(typeof res.body.geminiConfigured).toBe('boolean');
    expect(JSON.stringify(res.body)).not.toContain('GEMINI_API_KEY');
  });

  it('validates request payloads and returns 400 on invalid /api/ai/analyze input', async () => {
    const app = createApp();
    const res = await request(app)
      .post('/api/ai/analyze')
      .send({ projectName: 'A', description: 'too short' });

    expect(res.status).toBe(400);
    expect(res.body.ok).toBe(false);
    expect(res.body.code).toBe('VALIDATION_ERROR');
  });

  it('returns 503 GEMINI_NOT_CONFIGURED when API key is missing', async () => {
    const app = createApp(createAiService(createGeminiRunner({ isConfigured: false })));
    const res = await request(app)
      .post('/api/ai/analyze')
      .send(sampleBriefPayload);

    expect(res.status).toBe(503);
    expect(res.body.ok).toBe(false);
    expect(res.body.code).toBe('GEMINI_NOT_CONFIGURED');

    const extractRes = await request(app)
      .post('/api/ai/extract-message')
      .send({ rawMessage: 'I need a website for my restaurant where customers can see the menu and book tables.' });
    expect(extractRes.status).toBe(503);
    expect(extractRes.body.code).toBe('GEMINI_NOT_CONFIGURED');
  });

  it('returns structured Gemini AI extraction, analysis, questions, and brief when runner succeeds', async () => {
    const mockRunner: GeminiRunner = {
      async generateJson(prompt) {
        if (prompt.includes('extracting structured project requirements from a raw client message')) {
          return {
            overview: {
              projectName: { id: 'ext-name', label: 'Project Name', value: 'Restaurant Website', status: 'inferred', confidence: 'Medium', sourceQuote: 'website for my restaurant' },
              projectCategory: { id: 'ext-category', label: 'Project Category', value: 'Web Application', status: 'confirmed', confidence: 'High', sourceQuote: 'website' },
              projectDescription: { id: 'ext-desc', label: 'Project Description', value: 'Website where customers can view the menu and book tables.', status: 'confirmed', confidence: 'High', sourceQuote: 'see the menu and book tables' },
            },
            objectives: { id: 'ext-obj', label: "Client's Main Objectives", value: 'Allow diners to browse menu and reserve tables.', status: 'inferred', confidence: 'Medium' },
            targetAudience: { id: 'ext-aud', label: 'Target Audience', value: 'Restaurant customers', status: 'confirmed', confidence: 'High', sourceQuote: 'customers' },
            featuresAndRequirements: [
              { id: 'ext-req-1', title: 'Menu Display', description: 'Show restaurant menu.', status: 'confirmed', confidence: 'High', sourceQuote: 'see the menu', kind: 'feature' },
            ],
            timelineAndBudget: {
              timeline: { id: 'ext-tl', label: 'Timeline & Deadlines', value: 'Not specified', status: 'missing', confidence: 'Low' },
              budget: { id: 'ext-bud', label: 'Budget', value: 'Not specified', status: 'missing', confidence: 'Low' },
            },
            technicalPreferences: {
              technologies: { id: 'ext-tech', label: 'Preferred Technologies', value: 'Not specified', status: 'missing', confidence: 'Low' },
              integrations: { id: 'ext-int', label: 'Integrations', value: 'Not specified', status: 'missing', confidence: 'Low' },
              userRoles: { id: 'ext-roles', label: 'User Roles', value: 'Not specified', status: 'missing', confidence: 'Low' },
              securityAndPerformance: { id: 'ext-sec', label: 'Security & Performance', value: 'Not specified', status: 'missing', confidence: 'Low' },
            },
            designPreferences: { id: 'ext-des', label: 'Design Preferences', value: 'Not specified', status: 'missing', confidence: 'Low' },
            constraints: { id: 'ext-con', label: 'Constraints & Special Instructions', value: 'Not specified', status: 'missing', confidence: 'Low' },
          } as never;
        }
        if (prompt.includes('Analyze the following submitted project request')) {
          return sampleAnalysisPayload as never;
        }
        if (prompt.includes('generating targeted clarification questions')) {
          return {
            questions: [
              {
                id: 'q-auth',
                category: 'Authentication & Security',
                title: 'Which authentication method should be used?',
                whyItMatters: 'Determines login flow.',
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
            ],
          } as never;
        }
        return {
          inScope: [
            {
              id: 'in-1',
              title: 'Product catalog',
              detail: 'Confirmed in brief',
              source: 'Initial Brief',
            },
          ],
          outOfScope: [],
          functionalRequirements: [
            {
              id: 'fr-1',
              code: 'FR-001',
              name: 'Product catalog',
              description: 'Browse storefront items',
              priority: 'High',
              status: 'Confirmed',
            },
          ],
          nonFunctionalRequirements: [
            {
              id: 'nfr-1',
              category: 'Performance',
              specification: 'Not specified',
              status: 'Not specified',
            },
          ],
          userRoles: {
            targetAudience: sampleBriefPayload.targetAudience,
            roles: [
              {
                id: 'role-1',
                role: 'Shopper',
                responsibilities: 'Browse & purchase',
                permissions: 'Standard account',
                status: 'Confirmed',
              },
            ],
          },
          features: [
            {
              id: 'feat-1',
              name: 'Product catalog',
              description: 'Searchable catalog',
              priority: 'High',
              completed: false,
            },
          ],
          technicalRequirements: [
            {
              id: 'tech-1',
              area: 'Preferred Technology Stack',
              value: 'React + PostgreSQL',
              status: 'Confirmed',
            },
          ],
          timelineSection: {
            expectedDuration: '1–3 months',
            milestones: ['MVP launch'],
            deadlines: 'Not specified',
          },
          risksAndOpenQuestions: {
            risks: sampleAnalysisPayload.potentialRisks,
            unresolvedRequirements: [],
            remainingQuestions: [],
            assumptions: ['Assumes card checkout'],
          },
          deliverables: [
            {
              id: 'del-1',
              title: 'Build product catalog',
              phase: 'Core Engineering',
              priority: 'High',
              status: 'Pending',
              origin: 'Confirmed Requirement',
            },
          ],
        } as never;
      },
    };

    const app = createApp(createAiService(mockRunner));

    const extractRes = await request(app)
      .post('/api/ai/extract-message')
      .send({ rawMessage: 'I need a website for my restaurant where customers can see the menu and book tables.' });
    expect(extractRes.status).toBe(200);
    expect(extractRes.body.mode).toBe('gemini');
    expect(extractRes.body.data.engineLabel).toBe('Gemini AI');
    expect(extractRes.body.data.timelineAndBudget.timeline.status).toBe('missing');

    const analyzeRes = await request(app)
      .post('/api/ai/analyze')
      .send(sampleBriefPayload);
    expect(analyzeRes.status).toBe(200);
    expect(analyzeRes.body.mode).toBe('gemini');
    expect(analyzeRes.body.data.engineLabel).toBe('Gemini AI');
    expect(analyzeRes.body.data.completenessScore).toBe(76);

    const questionsRes = await request(app)
      .post('/api/ai/questions')
      .send({ brief: sampleBriefPayload, analysis: sampleAnalysisPayload });
    expect(questionsRes.status).toBe(200);
    expect(questionsRes.body.data.engineLabel).toBe('Gemini AI');
    expect(questionsRes.body.data.questions).toHaveLength(1);

    const briefRes = await request(app)
      .post('/api/ai/generate-brief')
      .send({ brief: sampleBriefPayload, analysis: sampleAnalysisPayload });
    expect(briefRes.status).toBe(200);
    expect(briefRes.body.data.generatorLabel).toBe('Gemini AI');
    expect(briefRes.body.data.functionalRequirements[0].code).toBe('FR-001');
  });

  it('handles invalid Gemini responses safely with 502 GEMINI_INVALID_RESPONSE', async () => {
    const brokenRunner: GeminiRunner = {
      async generateJson() {
        throw new AiServiceError(
          'GEMINI_INVALID_RESPONSE',
          'Gemini returned malformed JSON.',
          502,
        );
      },
    };

    const app = createApp(createAiService(brokenRunner));
    const res = await request(app)
      .post('/api/ai/analyze')
      .send(sampleBriefPayload);

    expect(res.status).toBe(502);
    expect(res.body.ok).toBe(false);
    expect(res.body.code).toBe('GEMINI_INVALID_RESPONSE');
  });

  it('strips markdown fences from JSON responses cleanly', () => {
    const raw = '```json\n{"completenessScore": 82}\n```';
    expect(extractJsonString(raw)).toBe('{"completenessScore": 82}');
  });

  it('extracts valid clarification questions JSON wrapped in prose, markdown fences, and trailing commas', async () => {
    const runner = createGeminiRunner({
      isConfigured: true,
      apiKey: 'test-key-not-used',
      generateRawText: async () => `Here are your clarification questions:
\`\`\`json
{
  "questions": [
    {
      "id": "q-auth",
      "category": "Authentication & Security",
      "title": "How should users sign in?",
      "whyItMatters": "Defines auth architecture (e.g. {OAuth} or passwords).",
      "priority": "High",
      "required": true,
      "answerType": "multiple_choice",
      "options": [
        { "id": "opt-1", "label": "Email & Password", "value": "Email & Password" },
        { "id": "opt-2", "label": "Magic Link", "value": "Magic Link" },
      ],
      "allowCustomAnswer": true,
      "sourceTag": "Missing: Authentication",
    },
  ]
}
\`\`\`
Let me know if you need more detail.`,
    });

    const app = createApp(createAiService(runner));
    const res = await request(app)
      .post('/api/ai/questions')
      .send({ brief: sampleBriefPayload, analysis: sampleAnalysisPayload });

    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(res.body.mode).toBe('gemini');
    expect(res.body.data.engineLabel).toBe('Gemini AI');
    expect(res.body.data.questions).toHaveLength(1);
    expect(res.body.data.questions[0].options).toHaveLength(2);
  });

  it('performs one controlled retry when Gemini returns malformed JSON and succeeds if repaired', async () => {
    let calls = 0;
    const runner = createGeminiRunner({
      isConfigured: true,
      apiKey: 'test-key-not-used',
      generateRawText: async (prompt) => {
        calls += 1;
        if (calls === 1) {
          return '{"questions": [{"id": "q-1", "title": "Broken JSON"';
        }
        expect(prompt).toContain('PREVIOUS INVALID RESPONSE');
        return JSON.stringify({
          questions: [
            {
              id: 'q-1',
              category: 'Core Features',
              title: 'Should customers support guest checkout?',
              whyItMatters: 'Affects conversion and order lookup.',
              priority: 'High',
              required: true,
              answerType: 'yes_no',
              allowCustomAnswer: true,
              sourceTag: 'Core Features',
            },
          ],
        });
      },
    });

    const app = createApp(createAiService(runner));
    const res = await request(app)
      .post('/api/ai/questions')
      .send({ brief: sampleBriefPayload, analysis: sampleAnalysisPayload });

    expect(calls).toBe(2);
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(res.body.data.questions[0].id).toBe('q-1');
  });

  it('stops after one controlled retry and returns useful 502 error if JSON remains invalid', async () => {
    let calls = 0;
    const runner = createGeminiRunner({
      isConfigured: true,
      apiKey: 'test-key-not-used',
      generateRawText: async () => {
        calls += 1;
        return '{"questions": [broken';
      },
    });

    const app = createApp(createAiService(runner));
    const res = await request(app)
      .post('/api/ai/questions')
      .send({ brief: sampleBriefPayload, analysis: sampleAnalysisPayload });

    expect(calls).toBe(2);
    expect(res.status).toBe(502);
    expect(res.body.ok).toBe(false);
    expect(res.body.code).toBe('GEMINI_INVALID_RESPONSE');
    expect(res.body.message).toContain('malformed JSON');
    expect(res.body.message).not.toContain('test-key');
  });

  it('verifies exact source quotes verbatim and strips paraphrased or invented quotes', async () => {
    const rawMessage =
      'I need an online clothing store with Stripe Checkout and a fast mobile dashboard.';

    expect(verifyExactSourceQuote(rawMessage, 'stripe checkout')).toBe(
      'Stripe Checkout',
    );
    expect(
      verifyExactSourceQuote(rawMessage, 'customers should buy clothes online'),
    ).toBeUndefined();

    const runner: GeminiRunner = {
      async generateJson() {
        return {
          overview: {
            projectName: {
              id: 'ext-name',
              label: 'Project Name',
              value: 'Clothing Store',
              status: 'inferred',
              confidence: 'Medium',
              sourceQuote: 'online clothing store',
            },
            projectCategory: {
              id: 'ext-cat',
              label: 'Project Category',
              value: 'E-commerce',
              status: 'confirmed',
              confidence: 'High',
              sourceQuote: 'online clothing store',
            },
            projectDescription: {
              id: 'ext-desc',
              label: 'Project Description',
              value: 'Store with Stripe checkout',
              status: 'confirmed',
              confidence: 'High',
              sourceQuote: 'Totally paraphrased quote that does not appear verbatim',
            },
          },
          objectives: {
            id: 'ext-obj',
            label: "Client's Main Objectives",
            value: 'Sell clothing online',
            status: 'inferred',
            confidence: 'Medium',
            sourceQuote: 'Fabricated summary sentence',
          },
          targetAudience: {
            id: 'ext-aud',
            label: 'Target Audience',
            value: 'Clothing buyers',
            status: 'inferred',
            confidence: 'Medium',
          },
          featuresAndRequirements: [
            {
              id: 'ext-req-1',
              title: 'Stripe Checkout',
              description: 'Process online card payments',
              status: 'confirmed',
              confidence: 'High',
              sourceQuote: 'stripe checkout',
              kind: 'feature',
            },
            {
              id: 'ext-req-2',
              title: 'Fast Mobile Dashboard',
              description: 'Latency target not specified',
              status: 'unclear',
              confidence: 'High',
              sourceQuote: 'fast mobile dashboard',
              kind: 'functional',
            },
          ],
          timelineAndBudget: {
            timeline: {
              id: 'ext-tl',
              label: 'Timeline & Deadlines',
              value: 'Not specified',
              status: 'missing',
              confidence: 'High',
              sourceQuote: 'online clothing store',
            },
            budget: {
              id: 'ext-bud',
              label: 'Budget',
              value: 'Not specified',
              status: 'missing',
              confidence: 'High',
            },
          },
          technicalPreferences: {
            technologies: { id: 'ext-tech', label: 'Preferred Technologies', value: 'Not specified', status: 'missing', confidence: 'High' },
            integrations: { id: 'ext-int', label: 'Integrations', value: 'Stripe', status: 'confirmed', confidence: 'High', sourceQuote: 'Stripe Checkout' },
            userRoles: { id: 'ext-roles', label: 'User Roles', value: 'Not specified', status: 'missing', confidence: 'High' },
            securityAndPerformance: { id: 'ext-sec', label: 'Security & Performance', value: 'fast mobile dashboard', status: 'unclear', confidence: 'Medium', sourceQuote: 'fast mobile dashboard' },
          },
          designPreferences: { id: 'ext-des', label: 'Design Preferences', value: 'Not specified', status: 'missing', confidence: 'High' },
          constraints: { id: 'ext-con', label: 'Constraints & Special Instructions', value: 'Not specified', status: 'missing', confidence: 'High' },
        } as never;
      },
    };

    const app = createApp(createAiService(runner));
    const res = await request(app)
      .post('/api/ai/extract-message')
      .send({ rawMessage });

    expect(res.status).toBe(200);
    // Exact case restored from original message
    expect(res.body.data.featuresAndRequirements[0].sourceQuote).toBe('Stripe Checkout');
    expect(res.body.data.featuresAndRequirements[1].sourceQuote).toBe('fast mobile dashboard');
    // Invented/paraphrased quotes stripped instead of keeping fake evidence
    expect(res.body.data.overview.projectDescription.sourceQuote).toBeUndefined();
    expect(res.body.data.objectives.sourceQuote).toBeUndefined();
    // Missing fields never keep stray quotes
    expect(res.body.data.timelineAndBudget.timeline.sourceQuote).toBeUndefined();
  });

  it('keeps unanswered Missing/Unclear and AI-Inferred requirements labelled To be confirmed during brief generation', async () => {
    const runner: GeminiRunner = {
      async generateJson() {
        return {
          inScope: [
            {
              id: 'in-1',
              title: 'Product catalog',
              detail: 'Confirmed in brief',
              source: 'Initial Brief',
            },
            {
              id: 'in-inferred',
              title: 'User Authentication Flow',
              detail: 'AI assumed login is needed',
              source: 'AI-Inferred Assumption',
            },
          ],
          outOfScope: [],
          functionalRequirements: [
            {
              id: 'fr-1',
              code: 'FR-001',
              name: 'Product catalog',
              description: 'Browse storefront items',
              priority: 'High',
              status: 'Confirmed',
            },
            {
              id: 'fr-auth',
              code: 'FR-002',
              name: 'Authentication Requirements',
              description: 'User login and session setup',
              priority: 'High',
              status: 'Confirmed',
            },
          ],
          nonFunctionalRequirements: [
            {
              id: 'nfr-sec',
              category: 'Security',
              specification: 'Not specified in input',
              status: 'Confirmed',
            },
          ],
          userRoles: {
            targetAudience: sampleBriefPayload.targetAudience,
            roles: [
              {
                id: 'role-1',
                role: 'Admin (inferred)',
                responsibilities: 'Manage storefront',
                permissions: 'Not specified',
                status: 'Confirmed',
              },
            ],
          },
          features: [
            {
              id: 'feat-1',
              name: 'Product catalog',
              description: 'Searchable catalog',
              priority: 'High',
              completed: false,
            },
          ],
          technicalRequirements: [
            {
              id: 'tech-auth',
              area: 'Authentication',
              value: 'Needs confirmation',
              status: 'Confirmed',
            },
          ],
          timelineSection: {
            expectedDuration: '1–3 months',
            milestones: ['MVP'],
            deadlines: 'Not specified',
          },
          risksAndOpenQuestions: {
            risks: sampleAnalysisPayload.potentialRisks,
            unresolvedRequirements: ['Authentication Requirements'],
            remainingQuestions: [],
            assumptions: ['AI-Inferred Admin role'],
          },
          deliverables: [
            {
              id: 'del-1',
              title: 'Build catalog',
              phase: 'Core Engineering',
              priority: 'High',
              status: 'Pending',
              origin: 'Confirmed Requirement',
            },
          ],
        } as never;
      },
    };

    const app = createApp(createAiService(runner));
    const res = await request(app)
      .post('/api/ai/generate-brief')
      .send({
        brief: sampleBriefPayload,
        analysis: {
          ...sampleAnalysisPayload,
          unclearRequirements: [
            {
              id: 'unclear-fast',
              vagueTerm: 'Fast performance',
              originalStatement: 'Fast checkout experience',
              whyItIsUnclear: 'No target latency metric defined.',
              suggestedClarification: 'Specify page load target under 2s.',
            },
          ],
          importantAssumptions: [
            'AI-Inferred User Roles: "Admin" — requires client confirmation.',
          ],
        },
        clarification: {
          questions: [
            {
              id: 'q-auth',
              category: 'Authentication & Security',
              title: 'Which authentication method should be used?',
              whyItMatters: 'Defines login flow.',
              priority: 'High',
              required: false,
              answerType: 'yes_no',
              sourceTag: 'Missing: Authentication',
            },
          ],
          answers: {
            'q-auth': {
              questionId: 'q-auth',
              selectedValues: [],
              customText: '',
              skipped: true,
            },
          },
        },
      });

    expect(res.status).toBe(200);
    const brief = res.body.data;
    // Confirmed feature stays inScope and Confirmed
    expect(brief.inScope.some((item: { title: string }) => item.title === 'Product catalog')).toBe(true);
    // Inferred assumption demoted out of inScope
    expect(brief.inScope.some((item: { title: string }) => item.title === 'User Authentication Flow')).toBe(false);
    // Unanswered Missing & Unclear appear explicitly labelled To be confirmed
    expect(brief.functionalRequirements.find((f: { id: string }) => f.id === 'fr-auth')?.status).toBe('To be confirmed');
    expect(brief.nonFunctionalRequirements[0].status).toBe('To be confirmed');
    expect(brief.userRoles.roles[0].status).toBe('To be confirmed');
    expect(brief.technicalRequirements[0].status).toBe('To be confirmed');
    expect(brief.outOfScope.some((item: { source: string }) => item.source === 'To be confirmed')).toBe(true);
    expect(brief.risksAndOpenQuestions.unresolvedRequirements.some((r: string) => r.includes('To be confirmed'))).toBe(true);
  });

  it('normalizes CLIENT_ORIGIN values and enforces CORS allowed origins', async () => {
    const parsed = parseAllowedOrigins(
      ' "https://briefready.vercel.app/", briefready-preview.vercel.app , https://*.vercel.app , http://localhost:5173 ',
    );
    expect(parsed).toEqual([
      'https://briefready.vercel.app',
      'https://briefready-preview.vercel.app',
      'https://*.vercel.app',
      'http://localhost:5173',
    ]);
    expect(isOriginAllowed('https://briefready.vercel.app', parsed)).toBe(true);
    expect(isOriginAllowed('https://briefready-git-main-user.vercel.app', parsed)).toBe(true);
    expect(isOriginAllowed('http://localhost:5173', parsed)).toBe(true);
    expect(isOriginAllowed('https://evil.example.com', parsed)).toBe(false);

    const app = createApp();
    const okCorsRes = await request(app)
      .options('/api/ai/extract-message')
      .set('Origin', 'http://localhost:5173')
      .set('Access-Control-Request-Method', 'POST');
    expect(okCorsRes.status).toBe(204);
    expect(okCorsRes.headers['access-control-allow-origin']).toBe('http://localhost:5173');

    const badCorsRes = await request(app)
      .options('/api/ai/extract-message')
      .set('Origin', 'https://untrusted-site.example.com')
      .set('Access-Control-Request-Method', 'POST');
    expect(badCorsRes.status).toBe(403);
    expect(badCorsRes.body.code).toBe('CORS_FORBIDDEN');
  });
});
