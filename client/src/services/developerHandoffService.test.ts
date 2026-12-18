import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createSampleAnalyzedProjects } from '../data/sampleProjects';
import type { AnalyzedProjectRecord } from '../types/brief';
import { compileGeneratedProjectBrief } from './briefGeneratorService';
import {
  buildDeveloperHandoffJson,
  buildDeveloperHandoffMarkdown,
  buildMvpTaskBreakdown,
  downloadDeveloperHandoffJson,
  downloadDeveloperHandoffMarkdown,
  formatTasksForClipboardMarkdown,
} from './developerHandoffService';

const sampleRawMessage =
  'We need an online store for our bakery with product catalog and Stripe checkout.';

const richProjectRecord: AnalyzedProjectRecord = {
  rawClientMessage: sampleRawMessage,
  brief: {
    id: 'proj-handoff-1',
    projectName: 'SweetCrumb Bakery Store',
    category: 'E-commerce',
    description: sampleRawMessage,
    targetAudience: 'Local bakery customers (AI-inferred — needs confirmation)',
    mainObjectives: 'Enable online bakery orders.',
    expectedFeatures: ['Product catalog', 'Stripe checkout'],
    timeline: 'Not decided',
    additionalInfo: '',
    submittedAt: '2026-12-18T10:00:00.000Z',
  },
  analysis: {
    projectId: 'proj-handoff-1',
    engineLabel: 'Demo Rule-Based Engine',
    analyzedAt: '2026-12-18T10:01:00.000Z',
    completenessScore: 58,
    confirmedRequirements: [
      {
        id: 'conf-1',
        title: 'Product catalog',
        description: 'Display bakery menu items online.',
        source: 'Client Message',
        sourceQuote: 'product catalog',
      },
      {
        id: 'conf-2',
        title: 'Stripe checkout',
        description: 'Accept online card payments via Stripe.',
        source: 'Client Message',
        sourceQuote: 'Stripe checkout',
      },
    ],
    missingInformation: [
      {
        id: 'missing-auth',
        area: 'Authentication',
        title: 'Authentication & Session Requirements',
        whyItMatters: 'Determines customer login vs. guest checkout.',
        priority: 'High',
      },
    ],
    unclearRequirements: [
      {
        id: 'unclear-perf',
        vagueTerm: 'Fast storefront',
        originalStatement: 'Fast browsing experience',
        whyItIsUnclear: 'No measurable latency target was given.',
        suggestedClarification: 'Specify page-load target in seconds.',
      },
    ],
    potentialRisks: [
      {
        id: 'risk-auth',
        title: 'Unconfirmed Auth Model',
        description: 'Missing customer account decision may delay checkout UX.',
        level: 'High',
        relatedTo: 'Authentication',
      },
    ],
    importantAssumptions: [
      'AI-Inferred Target Audience: "Local bakery customers" — requires client confirmation.',
    ],
  },
  clarification: {
    projectId: 'proj-handoff-1',
    engineLabel: 'Demo Rule-Based Engine',
    generatedAt: '2026-12-18T10:02:00.000Z',
    updatedAt: '2026-12-18T10:03:00.000Z',
    questions: [
      {
        id: 'q-pickup',
        projectId: 'proj-handoff-1',
        category: 'Core Features',
        title: 'Should orders support scheduled pickup slots?',
        whyItMatters: 'Affects checkout form fields.',
        priority: 'High',
        required: true,
        answerType: 'yes_no',
        sourceTag: 'Core Features',
      },
      {
        id: 'q-auth',
        projectId: 'proj-handoff-1',
        category: 'Authentication & Security',
        title: 'Do shoppers need customer accounts?',
        whyItMatters: 'Determines authentication flow.',
        priority: 'High',
        required: false,
        answerType: 'yes_no',
        sourceTag: 'Missing: Authentication',
      },
    ],
    answers: {
      'q-pickup': {
        questionId: 'q-pickup',
        selectedValues: ['Yes'],
        customText: 'Morning and afternoon pickup windows',
        skipped: false,
        updatedAt: '2026-12-18T10:03:00.000Z',
      },
      'q-auth': {
        questionId: 'q-auth',
        selectedValues: [],
        customText: '',
        skipped: true,
        updatedAt: '2026-12-18T10:03:00.000Z',
      },
    },
  },
};

describe('Developer Handoff & Scope Export', () => {
  it('builds complete Markdown and JSON exports with evidence quotes and To be confirmed markers', () => {
    const briefDoc = compileGeneratedProjectBrief(richProjectRecord);
    const json = buildDeveloperHandoffJson(richProjectRecord, briefDoc);
    const md = buildDeveloperHandoffMarkdown(richProjectRecord, briefDoc);

    // JSON structure checks
    assert.equal(json.projectOverview.projectName, 'SweetCrumb Bakery Store');
    assert.ok(json.requirements.some((r) => r.status === 'Confirmed' && r.evidence === 'product catalog'));
    assert.ok(json.requirements.some((r) => r.status === 'To be confirmed'));
    assert.ok(json.unresolvedRequirements.every((u) => u.status === 'To be confirmed'));
    assert.equal(json.clarificationAnswers[0]?.answerStatus, 'Answered');
    assert.equal(json.clarificationAnswers[1]?.answerStatus, 'Skipped');
    assert.ok(json.mvpTasks.length >= 4);
    assert.ok(json.acceptanceCriteria.length === json.mvpTasks.length);

    // Origin separation: confirmed vs AI-suggested
    assert.ok(
      json.mvpTasks.some((t) => t.origin === 'Client-Confirmed Requirement'),
    );
    assert.ok(json.mvpTasks.some((t) => t.origin === 'AI-Suggested Task'));

    // Markdown required sections
    for (const heading of [
      '## 1. Project Overview',
      '## 2. Confirmed Requirements',
      '## 3. Unresolved Requirements (To be confirmed)',
      '## 4. Technical Requirements',
      '## 5. Scope Boundaries',
      '## 6. Risks & Assumptions',
      '## 7. Acceptance Criteria',
      '## 8. MVP Task Breakdown',
    ]) {
      assert.ok(md.includes(heading), `Expected Markdown to contain ${heading}`);
    }
    assert.ok(md.includes('product catalog'));
    assert.ok(md.includes('To be confirmed'));

    // Clipboard task formatting
    const clipboardText = formatTasksForClipboardMarkdown(json.mvpTasks);
    assert.ok(clipboardText.includes('# MVP Task Breakdown'));
    assert.ok(clipboardText.includes('- [ ]'));
  });

  it('never invents confirmed requirements when no features are confirmed and keeps gaps To be confirmed', () => {
    const emptyRecord: AnalyzedProjectRecord = {
      rawClientMessage: 'Build something helpful for our clinic.',
      brief: {
        id: 'proj-empty-1',
        projectName: 'Clinic Tool',
        category: 'Other',
        description: 'Build something helpful for our clinic.',
        targetAudience: 'Clinic staff (AI-inferred — needs confirmation)',
        mainObjectives: 'Help staff.',
        expectedFeatures: [],
        timeline: 'Not decided',
        additionalInfo: '',
        submittedAt: '2026-12-18T10:00:00.000Z',
      },
      analysis: {
        projectId: 'proj-empty-1',
        engineLabel: 'Demo Rule-Based Engine',
        analyzedAt: '2026-12-18T10:00:00.000Z',
        completenessScore: 22,
        confirmedRequirements: [],
        missingInformation: [
          {
            id: 'missing-core-depth',
            area: 'Core Functionality',
            title: 'Detailed Feature Breakdown',
            whyItMatters: 'No core features have been specified yet.',
            priority: 'High',
          },
        ],
        unclearRequirements: [
          {
            id: 'unclear-helpful',
            vagueTerm: 'Helpful tool',
            originalStatement: 'Build something helpful for our clinic.',
            whyItIsUnclear: 'No concrete capabilities defined.',
            suggestedClarification: 'List specific clinic workflows.',
            sourceQuote: 'Build something helpful for our clinic.',
          },
        ],
        potentialRisks: [],
      },
    };

    const briefDoc = compileGeneratedProjectBrief(emptyRecord);
    const json = buildDeveloperHandoffJson(emptyRecord, briefDoc);
    const md = buildDeveloperHandoffMarkdown(emptyRecord, briefDoc);
    const tasks = buildMvpTaskBreakdown(emptyRecord, briefDoc);

    assert.equal(
      json.requirements.filter((r) => r.status === 'Confirmed').length,
      0,
      'Must not invent any confirmed requirements when none exist',
    );
    assert.ok(
      tasks.every((t) => t.origin === 'AI-Suggested Task'),
      'All tasks must be marked AI-Suggested Task when zero confirmed client requirements exist',
    );
    assert.ok(
      tasks.every((t) => t.confirmationStatus === 'To be confirmed'),
    );
    assert.ok(md.includes('None confirmed yet — **To be confirmed**'));
  });

  it('excludes answered Missing areas from unresolved To be confirmed list and leaks zero secrets', () => {
    const resolvedRecord: AnalyzedProjectRecord = {
      ...richProjectRecord,
      clarification: {
        ...richProjectRecord.clarification!,
        answers: {
          ...richProjectRecord.clarification!.answers,
          'q-auth': {
            questionId: 'q-auth',
            selectedValues: ['Yes'],
            customText: 'Email & password accounts',
            skipped: false,
            updatedAt: '2026-12-18T10:05:00.000Z',
          },
        },
      },
    };

    const briefDoc = compileGeneratedProjectBrief(resolvedRecord);
    const json = buildDeveloperHandoffJson(resolvedRecord, briefDoc);
    const md = buildDeveloperHandoffMarkdown(resolvedRecord, briefDoc);
    const serialized = `${JSON.stringify(json)}\n${md}`;

    assert.equal(
      json.unresolvedRequirements.some((u) => u.id === 'missing-auth'),
      false,
      'Answered Authentication question should resolve missing-auth from unresolvedRequirements',
    );
    assert.ok(
      json.unresolvedRequirements.some((u) => u.id === 'unclear-perf'),
      'Unanswered unclear requirement must stay labelled To be confirmed',
    );
    for (const task of json.mvpTasks) {
      assert.ok(task.title.trim().length > 0);
      assert.ok(task.description.trim().length > 0);
      assert.ok(task.relatedRequirement.trim().length > 0);
      assert.ok(task.acceptanceCriteria.length > 0);
    }
    for (const forbidden of ['GEMINI_API_KEY', 'sb_secret_', 'service_role', 'token_hash']) {
      assert.equal(
        serialized.includes(forbidden),
        false,
        `Export must not contain sensitive token ${forbidden}`,
      );
    }
  });

  it('exports all Guest Demo sample projects cleanly and triggers valid .md and .json downloads', async () => {
    const sampleProjects = createSampleAnalyzedProjects();
    assert.equal(sampleProjects.length, 4);

    for (const sample of sampleProjects) {
      const json = buildDeveloperHandoffJson(sample);
      const md = buildDeveloperHandoffMarkdown(sample);
      const roundTripped = JSON.parse(JSON.stringify(json)) as typeof json;
      assert.equal(roundTripped.projectOverview.projectName, sample.brief.projectName);
      assert.ok(roundTripped.mvpTasks.length >= 2);
      assert.ok(md.includes(`# Developer Handoff — ${sample.brief.projectName}`));
    }

    const capturedBlobs: Blob[] = [];
    const clickedAnchors: Array<{ href: string; download: string }> = [];
    let revokedUrl: string | null = null;
    const originalCreateObjectURL = URL.createObjectURL;
    const originalRevokeObjectURL = URL.revokeObjectURL;
    const originalDocument = (globalThis as { document?: unknown }).document;
    const originalWindow = (globalThis as { window?: unknown }).window;

    URL.createObjectURL = ((blob: Blob) => {
      capturedBlobs.push(blob);
      return 'blob:test-url';
    }) as typeof URL.createObjectURL;
    URL.revokeObjectURL = ((url: string) => {
      revokedUrl = url;
    }) as typeof URL.revokeObjectURL;

    (globalThis as { window?: unknown }).window = {
      setTimeout: ((fn: () => void) => {
        fn();
        return 0;
      }) as typeof setTimeout,
    };
    (globalThis as { document?: unknown }).document = {
      createElement: () => {
        const anchor = {
          href: '',
          download: '',
          style: { display: '' },
          click: () => {
            clickedAnchors.push({ href: anchor.href, download: anchor.download });
          },
        };
        return anchor;
      },
      body: {
        appendChild: () => undefined,
        removeChild: () => undefined,
      },
    };

    try {
      const firstSample = sampleProjects[0];
      const mdFile = downloadDeveloperHandoffMarkdown(firstSample);
      const jsonFile = downloadDeveloperHandoffJson(firstSample);

      assert.equal(mdFile, 'briefready-e-commerce-website-handoff.md');
      assert.equal(jsonFile, 'briefready-e-commerce-website-handoff.json');
      assert.equal(clickedAnchors.length, 2);
      assert.equal(revokedUrl, 'blob:test-url');
      assert.equal(capturedBlobs.length, 2);

      const mdText = await capturedBlobs[0].text();
      const jsonText = await capturedBlobs[1].text();
      assert.ok(mdText.includes('# Developer Handoff — E-commerce Website'));
      const parsedJson = JSON.parse(jsonText) as { schemaVersion: string; mvpTasks: unknown[] };
      assert.equal(parsedJson.schemaVersion, '1.0');
      assert.ok(parsedJson.mvpTasks.length > 0);
    } finally {
      URL.createObjectURL = originalCreateObjectURL;
      URL.revokeObjectURL = originalRevokeObjectURL;
      (globalThis as { document?: unknown }).document = originalDocument;
      (globalThis as { window?: unknown }).window = originalWindow;
    }
  });
});
