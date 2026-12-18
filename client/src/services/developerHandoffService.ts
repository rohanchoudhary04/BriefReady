import { compileGeneratedProjectBrief } from './briefGeneratorService';
import {
  NO_DIRECT_EVIDENCE_TEXT,
  verifyExactSourceQuote,
} from '@/lib/evidenceUtils';
import type { AnalyzedProjectRecord, PriorityLevel } from '@/types/brief';
import { isQuestionAnswered } from '@/types/clarification';
import type { GeneratedProjectBrief } from '@/types/generatedBrief';

export interface MvpTaskItem {
  id: string;
  title: string;
  description: string;
  priority: PriorityLevel;
  relatedRequirement: string;
  origin: 'Client-Confirmed Requirement' | 'AI-Suggested Task';
  confirmationStatus: 'Confirmed' | 'To be confirmed';
  acceptanceCriteria: string[];
}

export interface HandoffRequirementEntry {
  id: string;
  code: string;
  title: string;
  description: string;
  status: 'Confirmed' | 'To be confirmed';
  origin: 'Client-Confirmed' | 'To be confirmed';
  priority: PriorityLevel;
  evidence: string;
}

export interface HandoffClarificationEntry {
  questionId: string;
  category: string;
  question: string;
  priority: PriorityLevel;
  required: boolean;
  answerStatus: 'Answered' | 'Skipped' | 'To be confirmed';
  response: string;
}

export interface DeveloperHandoffJson {
  schemaVersion: '1.0';
  exportedAt: string;
  projectId: string;
  generatorLabel: string;
  completenessScore: number;
  compatibleTools: ['GitHub Issues', 'Jira', 'Linear'];
  projectOverview: {
    projectName: string;
    category: string;
    description: string;
    targetAudience: string;
    mainObjectives: string;
    timeline: string;
    generatedDate: string;
  };
  requirements: HandoffRequirementEntry[];
  unresolvedRequirements: Array<{
    id: string;
    kind: 'Missing' | 'Unclear' | 'Unconfirmed Scope';
    title: string;
    detail: string;
    status: 'To be confirmed';
    evidence: string;
  }>;
  technicalRequirements: Array<{
    area: string;
    value: string;
    status: 'Confirmed' | 'To be confirmed';
  }>;
  scopeBoundaries: {
    inScope: Array<{ title: string; detail: string; source: string }>;
    toBeConfirmedOrOutOfScope: Array<{
      title: string;
      detail: string;
      status: 'To be confirmed';
    }>;
  };
  clarificationAnswers: HandoffClarificationEntry[];
  risksAndAssumptions: {
    risks: Array<{
      title: string;
      description: string;
      level: PriorityLevel;
      relatedTo: string;
    }>;
    assumptions: string[];
    remainingQuestions: string[];
  };
  mvpTasks: MvpTaskItem[];
  acceptanceCriteria: Array<{
    criterionId: string;
    relatedTo: string;
    status: 'Confirmed' | 'To be confirmed';
    origin: 'Client-Confirmed Requirement' | 'AI-Suggested Task';
    criteria: string[];
  }>;
}

function slugifyFileName(name: string): string {
  const clean = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  return clean || 'project';
}

function normalizeAnswerSummary(
  selectedValues: string[],
  customText: string,
  skipped: boolean,
): string {
  if (skipped) return 'Skipped — To be confirmed';
  const parts: string[] = [];
  if (selectedValues.length > 0) {
    parts.push(selectedValues.join(', '));
  }
  if (customText.trim()) {
    parts.push(customText.trim());
  }
  return parts.length > 0 ? parts.join(' — ') : 'To be confirmed (no response yet)';
}

function resolveRawSourceText(record: AnalyzedProjectRecord): string {
  return (
    record.extraction?.rawMessage ??
    record.rawClientMessage ??
    [
      record.brief.description,
      record.brief.mainObjectives,
      record.brief.targetAudience,
      ...record.brief.expectedFeatures,
      record.brief.additionalInfo,
    ]
      .filter(Boolean)
      .join('\n')
  );
}

function buildHandoffRequirements(
  record: AnalyzedProjectRecord,
  briefDoc: GeneratedProjectBrief,
): {
  requirements: HandoffRequirementEntry[];
  unresolvedRequirements: DeveloperHandoffJson['unresolvedRequirements'];
} {
  const rawSource = resolveRawSourceText(record);
  const requirements: HandoffRequirementEntry[] = [];
  const unresolvedRequirements: DeveloperHandoffJson['unresolvedRequirements'] =
    [];

  // 1. Functional requirements from Generated Brief (never promoting non-confirmed to Confirmed)
  briefDoc.functionalRequirements.forEach((fr, idx) => {
    const isConfirmed = fr.status === 'Confirmed';
    const matchingConfirmed = record.analysis.confirmedRequirements.find(
      (c) =>
        c.title.toLowerCase().includes(fr.name.toLowerCase()) ||
        fr.name.toLowerCase().includes(c.title.toLowerCase()),
    );
    const verifiedEvidence =
      verifyExactSourceQuote(rawSource, matchingConfirmed?.sourceQuote) ??
      verifyExactSourceQuote(rawSource, fr.name);

    requirements.push({
      id: fr.id,
      code: fr.code || `FR-${String(idx + 1).padStart(3, '0')}`,
      title: fr.name,
      description: isConfirmed
        ? fr.description
        : fr.description.toLowerCase().includes('to be confirmed')
          ? fr.description
          : `To be confirmed — ${fr.description}`,
      status: isConfirmed ? 'Confirmed' : 'To be confirmed',
      origin: isConfirmed ? 'Client-Confirmed' : 'To be confirmed',
      priority: fr.priority,
      evidence: verifiedEvidence ?? NO_DIRECT_EVIDENCE_TEXT,
    });
  });

  // 2. Confirmed analysis requirements not already covered above
  record.analysis.confirmedRequirements.forEach((conf, idx) => {
    const alreadyExists = requirements.some(
      (r) => r.title.toLowerCase() === conf.title.toLowerCase(),
    );
    if (alreadyExists) return;

    const verifiedEvidence = verifyExactSourceQuote(
      rawSource,
      conf.sourceQuote ?? conf.description,
    );
    requirements.push({
      id: conf.id,
      code: `CR-${String(idx + 1).padStart(3, '0')}`,
      title: conf.title,
      description: conf.description,
      status: 'Confirmed',
      origin: 'Client-Confirmed',
      priority: 'High',
      evidence: verifiedEvidence ?? NO_DIRECT_EVIDENCE_TEXT,
    });
  });

  // 3. Unresolved Missing & Unclear items (explicitly To be confirmed)
  const answeredQuestions = record.clarification
    ? record.clarification.questions.filter((q) => {
        const ans = record.clarification?.answers[q.id];
        return Boolean(ans && !ans.skipped && isQuestionAnswered(q, ans));
      })
    : [];

  const answeredContext = answeredQuestions
    .map((q) => {
      const ans = record.clarification?.answers[q.id];
      return `${q.title} ${q.sourceTag} ${q.category} ${ans?.selectedValues.join(' ') ?? ''} ${ans?.customText ?? ''}`;
    })
    .join(' ')
    .toLowerCase();

  const isMissingAddressed = (area: string, title: string): boolean => {
    if (answeredQuestions.length === 0) return false;
    const areaLower = area.trim().toLowerCase();
    if (
      areaLower.length >= 3 &&
      answeredQuestions.some(
        (q) =>
          q.sourceTag.toLowerCase().includes(areaLower) ||
          q.category.toLowerCase().includes(areaLower) ||
          q.title.toLowerCase().includes(areaLower),
      )
    ) {
      return true;
    }
    const tokens = `${area} ${title}`
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((t) => t.length >= 4);
    if (tokens.length === 0) return false;
    return (
      tokens.filter((t) => answeredContext.includes(t)).length >=
      Math.min(2, tokens.length)
    );
  };

  const isUnclearAddressed = (
    vagueTerm: string,
    originalStatement: string,
  ): boolean => {
    if (answeredQuestions.length === 0) return false;
    const firstWord = vagueTerm
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .find((t) => t.length >= 4);
    if (
      firstWord &&
      answeredQuestions.some(
        (q) =>
          q.sourceTag.toLowerCase().includes(firstWord) ||
          q.title.toLowerCase().includes(firstWord),
      )
    ) {
      return true;
    }
    const tokens = `${vagueTerm} ${originalStatement}`
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((t) => t.length >= 4);
    if (tokens.length === 0) return false;
    return (
      tokens.filter((t) => answeredContext.includes(t)).length >=
      Math.min(2, tokens.length)
    );
  };

  record.analysis.missingInformation.forEach((m) => {
    if (isMissingAddressed(m.area, m.title)) return;
    unresolvedRequirements.push({
      id: m.id,
      kind: 'Missing',
      title: `${m.title} — To be confirmed`,
      detail: `To be confirmed — ${m.whyItMatters}`,
      status: 'To be confirmed',
      evidence: NO_DIRECT_EVIDENCE_TEXT,
    });
  });

  record.analysis.unclearRequirements.forEach((u) => {
    if (isUnclearAddressed(u.vagueTerm, u.originalStatement)) return;
    const verifiedEvidence = verifyExactSourceQuote(
      rawSource,
      u.sourceQuote ?? u.originalStatement,
    );
    unresolvedRequirements.push({
      id: u.id,
      kind: 'Unclear',
      title: `${u.vagueTerm} — To be confirmed`,
      detail: `To be confirmed — ${u.whyItIsUnclear} Suggested clarification: ${u.suggestedClarification}`,
      status: 'To be confirmed',
      evidence: verifiedEvidence ?? NO_DIRECT_EVIDENCE_TEXT,
    });
  });

  briefDoc.outOfScope.forEach((item) => {
    const alreadyAdded = unresolvedRequirements.some((u) =>
      u.title.toLowerCase().includes(item.title.toLowerCase()),
    );
    if (alreadyAdded) return;
    unresolvedRequirements.push({
      id: item.id,
      kind: 'Unconfirmed Scope',
      title: item.title.toLowerCase().includes('to be confirmed')
        ? item.title
        : `${item.title} — To be confirmed`,
      detail: item.detail.toLowerCase().includes('to be confirmed')
        ? item.detail
        : `To be confirmed — ${item.detail}`,
      status: 'To be confirmed',
      evidence: NO_DIRECT_EVIDENCE_TEXT,
    });
  });

  return { requirements, unresolvedRequirements };
}

/**
 * Generates actionable MVP development tasks grounded strictly in the project's
 * brief and analysis data, clearly separating Client-Confirmed Requirements from
 * AI-Suggested engineering/clarification tasks.
 */
export function buildMvpTaskBreakdown(
  record: AnalyzedProjectRecord,
  briefDoc?: GeneratedProjectBrief,
): MvpTaskItem[] {
  const resolvedBrief =
    briefDoc ?? record.generatedBrief ?? compileGeneratedProjectBrief(record);
  const tasks: MvpTaskItem[] = [];
  let taskCounter = 1;
  const nextTaskId = () => `TASK-${String(taskCounter++).padStart(3, '0')}`;

  const confirmedTechStack = resolvedBrief.technicalRequirements.find(
    (t) => t.area === 'Preferred Technology Stack' && t.status === 'Confirmed',
  );

  // 1. AI-Suggested foundational setup task grounded in real brief tech/scope
  tasks.push({
    id: nextTaskId(),
    title: `Initialize ${resolvedBrief.overview.projectName} workspace & core schema`,
    description: confirmedTechStack
      ? `Set up repository, environment configuration, and initial project structure aligned with client-stated stack (${confirmedTechStack.value}).`
      : `Set up repository, environment configuration, and initial project structure for ${resolvedBrief.overview.category} (Target stack: To be confirmed).`,
    priority: 'High',
    relatedRequirement: `Project Overview (${resolvedBrief.overview.category})`,
    origin: 'AI-Suggested Task',
    confirmationStatus: confirmedTechStack ? 'Confirmed' : 'To be confirmed',
    acceptanceCriteria: [
      'Repository initializes and runs cleanly in local development with typed environment validation.',
      confirmedTechStack
        ? `Base architecture reflects supplied stack notes (${confirmedTechStack.value}).`
        : 'To be confirmed: Confirm target framework, database engine, and hosting platform with client.',
    ],
  });

  // 2. Client-Confirmed functional requirements -> Concrete MVP build tasks
  const confirmedFunctional = resolvedBrief.functionalRequirements.filter(
    (fr) => fr.status === 'Confirmed',
  );

  if (confirmedFunctional.length > 0) {
    confirmedFunctional.forEach((fr) => {
      tasks.push({
        id: nextTaskId(),
        title: `Implement ${fr.name}`,
        description: fr.description,
        priority: fr.priority,
        relatedRequirement: `${fr.code}: ${fr.name}`,
        origin: 'Client-Confirmed Requirement',
        confirmationStatus: 'Confirmed',
        acceptanceCriteria: [
          `${fr.name} workflow is implemented end-to-end as requested by the client.`,
          `Edge cases, validation errors, and empty states for ${fr.name} are handled cleanly.`,
          'Verified against documented scope before MVP sign-off.',
        ],
      });
    });
  } else {
    // Fallback to deliverables strictly marked Confirmed Requirement when functional list has none
    resolvedBrief.deliverables
      .filter((d) => d.origin === 'Confirmed Requirement')
      .forEach((d) => {
        tasks.push({
          id: nextTaskId(),
          title: d.title,
          description: `Deliver confirmed capability in phase: ${d.phase}.`,
          priority: d.priority,
          relatedRequirement: d.title,
          origin: 'Client-Confirmed Requirement',
          confirmationStatus: 'Confirmed',
          acceptanceCriteria: [
            `${d.title} is implemented and verifiable in a working environment.`,
          ],
        });
      });
  }

  // 3. Unresolved functional requirements & Missing/Unclear gaps -> Explicit To be confirmed spike tasks
  const { unresolvedRequirements } = buildHandoffRequirements(record, resolvedBrief);
  const tbcFunctional = resolvedBrief.functionalRequirements.filter(
    (fr) => fr.status !== 'Confirmed',
  );

  tbcFunctional.forEach((fr) => {
    tasks.push({
      id: nextTaskId(),
      title: `Clarify & implement ${fr.name} (To be confirmed)`,
      description: `Blocked on client confirmation: ${fr.description}`,
      priority: fr.priority,
      relatedRequirement: `${fr.code}: ${fr.name} (To be confirmed)`,
      origin: 'AI-Suggested Task',
      confirmationStatus: 'To be confirmed',
      acceptanceCriteria: [
        `To be confirmed: Obtain written client sign-off on ${fr.name} requirements before building.`,
        'Document agreed behavior and edge cases once confirmed.',
      ],
    });
  });

  unresolvedRequirements
    .filter(
      (u) =>
        !tbcFunctional.some((fr) =>
          u.title.toLowerCase().includes(fr.name.toLowerCase()),
        ),
    )
    .slice(0, 5)
    .forEach((u) => {
      tasks.push({
        id: nextTaskId(),
        title: `Resolve ${u.title.replace(/\s*—\s*To be confirmed$/i, '')} (To be confirmed)`,
        description: u.detail,
        priority: u.kind === 'Missing' ? 'High' : 'Medium',
        relatedRequirement: `${u.kind}: ${u.title}`,
        origin: 'AI-Suggested Task',
        confirmationStatus: 'To be confirmed',
        acceptanceCriteria: [
          `To be confirmed: Confirm specification details for "${u.title.replace(/\s*—\s*To be confirmed$/i, '')}" with the client.`,
        ],
      });
    });

  // 4. AI-Suggested QA & handoff verification task (explicitly separated from client scope)
  tasks.push({
    id: nextTaskId(),
    title: 'Run end-to-end QA & client acceptance walkthrough',
    description: `Verify all confirmed requirements for ${resolvedBrief.overview.projectName} and review open "To be confirmed" items before production launch.`,
    priority: 'High',
    relatedRequirement: 'Deliverables & Launch Readiness (AI-Suggested)',
    origin: 'AI-Suggested Task',
    confirmationStatus:
      unresolvedRequirements.length === 0 && tbcFunctional.length === 0
        ? 'Confirmed'
        : 'To be confirmed',
    acceptanceCriteria: [
      'All Client-Confirmed functional requirements pass end-to-end verification.',
      unresolvedRequirements.length > 0
        ? 'To be confirmed: Confirm final sign-off or defer remaining "To be confirmed" items.'
        : 'No unresolved scope blockers remain open.',
    ],
  });

  return tasks;
}

/**
 * Compiles structured Developer Handoff JSON suitable for engineering workflows
 * and issue-tracker import (GitHub Issues, Jira, Linear).
 */
export function buildDeveloperHandoffJson(
  record: AnalyzedProjectRecord,
  briefDoc?: GeneratedProjectBrief,
): DeveloperHandoffJson {
  const resolvedBrief =
    briefDoc ?? record.generatedBrief ?? compileGeneratedProjectBrief(record);
  const { requirements, unresolvedRequirements } = buildHandoffRequirements(
    record,
    resolvedBrief,
  );
  const mvpTasks = buildMvpTaskBreakdown(record, resolvedBrief);

  const clarificationAnswers: HandoffClarificationEntry[] =
    record.clarification?.questions.map((q) => {
      const ans = record.clarification?.answers[q.id];
      const answered = isQuestionAnswered(q, ans);
      const status: HandoffClarificationEntry['answerStatus'] = ans?.skipped
        ? 'Skipped'
        : answered
          ? 'Answered'
          : 'To be confirmed';
      return {
        questionId: q.id,
        category: q.category,
        question: q.title,
        priority: q.priority,
        required: q.required,
        answerStatus: status,
        response: normalizeAnswerSummary(
          ans?.selectedValues ?? [],
          ans?.customText ?? '',
          Boolean(ans?.skipped),
        ),
      };
    }) ?? [];

  const technicalRequirements = resolvedBrief.technicalRequirements.map((t) => ({
    area: t.area,
    value: t.status === 'Confirmed' ? t.value : `To be confirmed — ${t.value}`,
    status: (t.status === 'Confirmed' ? 'Confirmed' : 'To be confirmed') as
      | 'Confirmed'
      | 'To be confirmed',
  }));

  const acceptanceCriteria = mvpTasks.map((task, idx) => ({
    criterionId: `AC-${String(idx + 1).padStart(3, '0')}`,
    relatedTo: `${task.id}: ${task.relatedRequirement}`,
    status: task.confirmationStatus,
    origin: task.origin,
    criteria: task.acceptanceCriteria,
  }));

  return {
    schemaVersion: '1.0',
    exportedAt: new Date().toISOString(),
    projectId: resolvedBrief.projectId,
    generatorLabel: resolvedBrief.generatorLabel,
    completenessScore: record.analysis.completenessScore,
    compatibleTools: ['GitHub Issues', 'Jira', 'Linear'],
    projectOverview: {
      projectName: resolvedBrief.overview.projectName.trim() || 'Untitled Project',
      category: resolvedBrief.overview.category,
      description:
        resolvedBrief.overview.description.trim() || 'To be confirmed — no description provided.',
      targetAudience:
        resolvedBrief.overview.targetAudience.trim() || 'To be confirmed — target audience not specified.',
      mainObjectives:
        resolvedBrief.overview.mainObjectives.trim() || 'To be confirmed — main objectives not specified.',
      timeline: resolvedBrief.overview.timeline || 'Not decided',
      generatedDate: resolvedBrief.overview.generatedDate,
    },
    requirements,
    unresolvedRequirements,
    technicalRequirements,
    scopeBoundaries: {
      inScope: resolvedBrief.inScope.map((item) => ({
        title: item.title,
        detail: item.detail,
        source: item.source,
      })),
      toBeConfirmedOrOutOfScope: resolvedBrief.outOfScope.map((item) => ({
        title: item.title,
        detail: item.detail.toLowerCase().includes('to be confirmed')
          ? item.detail
          : `To be confirmed — ${item.detail}`,
        status: 'To be confirmed',
      })),
    },
    clarificationAnswers,
    risksAndAssumptions: {
      risks: resolvedBrief.risksAndOpenQuestions.risks.map((r) => ({
        title: r.title,
        description: r.description,
        level: r.level,
        relatedTo: r.relatedTo,
      })),
      assumptions: [
        ...(record.analysis.importantAssumptions ?? []),
        ...resolvedBrief.risksAndOpenQuestions.assumptions,
      ].filter((value, index, self) => self.indexOf(value) === index),
      remainingQuestions: resolvedBrief.risksAndOpenQuestions.remainingQuestions,
    },
    mvpTasks,
    acceptanceCriteria,
  };
}

/**
 * Formats the MVP Task Breakdown as clean Markdown ready to paste into
 * GitHub Issues, Jira, or Linear.
 */
export function formatTasksForClipboardMarkdown(tasks: MvpTaskItem[]): string {
  const lines: string[] = [
    '# MVP Task Breakdown',
    '',
    '> Exported from BriefReady. Client-Confirmed Requirements are explicitly separated from AI-Suggested Tasks.',
    '',
  ];

  tasks.forEach((task) => {
    lines.push(
      `## [${task.id}] ${task.title}`,
      `- **Priority:** ${task.priority}`,
      `- **Origin:** ${task.origin}`,
      `- **Status:** ${task.confirmationStatus}`,
      `- **Related Requirement:** ${task.relatedRequirement}`,
      '',
      task.description,
      '',
      '**Acceptance Criteria:**',
      ...task.acceptanceCriteria.map((ac) => `- [ ] ${ac}`),
      '',
    );
  });

  return lines.join('\n').trim() + '\n';
}

/**
 * Compiles the full Developer Handoff Markdown specification document.
 */
export function buildDeveloperHandoffMarkdown(
  record: AnalyzedProjectRecord,
  briefDoc?: GeneratedProjectBrief,
): string {
  const resolvedBrief =
    briefDoc ?? record.generatedBrief ?? compileGeneratedProjectBrief(record);
  const handoff = buildDeveloperHandoffJson(record, resolvedBrief);
  const confirmedReqs = handoff.requirements.filter(
    (r) => r.status === 'Confirmed',
  );
  const unconfirmedReqs = handoff.requirements.filter(
    (r) => r.status !== 'Confirmed',
  );

  const lines: string[] = [
    `# Developer Handoff — ${handoff.projectOverview.projectName}`,
    '',
    `> Generated by BriefReady (${handoff.generatorLabel}) · Completeness Score: ${handoff.completenessScore}% · Compatible with GitHub Issues / Jira / Linear`,
    '',
    '## 1. Project Overview',
    `- **Project Name:** ${handoff.projectOverview.projectName}`,
    `- **Category:** ${handoff.projectOverview.category}`,
    `- **Timeline:** ${handoff.projectOverview.timeline}`,
    `- **Target Audience:** ${handoff.projectOverview.targetAudience}`,
    `- **Generated Date:** ${handoff.projectOverview.generatedDate}`,
    '',
    `**Description:** ${handoff.projectOverview.description}`,
    '',
    `**Main Objectives:** ${handoff.projectOverview.mainObjectives}`,
    '',
    '## 2. Confirmed Requirements (Client-Confirmed)',
  ];

  if (confirmedReqs.length === 0) {
    lines.push('- None confirmed yet — **To be confirmed** with client.');
  } else {
    confirmedReqs.forEach((req) => {
      lines.push(
        `- **${req.code} — ${req.title}** (${req.priority} Priority · \`Confirmed\`)`,
        `  - ${req.description}`,
        `  - **Evidence:** ${req.evidence === NO_DIRECT_EVIDENCE_TEXT ? NO_DIRECT_EVIDENCE_TEXT : `"${req.evidence}"`}`,
      );
    });
  }

  lines.push('', '## 3. Unresolved Requirements (To be confirmed)');
  if (
    unconfirmedReqs.length === 0 &&
    handoff.unresolvedRequirements.length === 0
  ) {
    lines.push('- All identified requirements have been confirmed.');
  } else {
    unconfirmedReqs.forEach((req) => {
      lines.push(
        `- **${req.code} — ${req.title}** (\`To be confirmed\`)`,
        `  - ${req.description}`,
        `  - **Evidence:** ${req.evidence === NO_DIRECT_EVIDENCE_TEXT ? NO_DIRECT_EVIDENCE_TEXT : `"${req.evidence}"`}`,
      );
    });
    handoff.unresolvedRequirements.forEach((u) => {
      lines.push(
        `- **[${u.kind}] ${u.title}** (\`To be confirmed\`)`,
        `  - ${u.detail}`,
      );
    });
  }

  lines.push('', '## 4. Technical Requirements');
  handoff.technicalRequirements.forEach((tech) => {
    lines.push(`- **${tech.area}** (\`${tech.status}\`): ${tech.value}`);
  });

  lines.push('', '## 5. Scope Boundaries');
  lines.push('### In Scope (Confirmed)');
  if (handoff.scopeBoundaries.inScope.length === 0) {
    lines.push('- None explicitly confirmed — **To be confirmed**.');
  } else {
    handoff.scopeBoundaries.inScope.forEach((s) => {
      lines.push(`- **${s.title}** (${s.source}): ${s.detail}`);
    });
  }

  lines.push('', '### Out of Scope / To be confirmed');
  if (handoff.scopeBoundaries.toBeConfirmedOrOutOfScope.length === 0) {
    lines.push('- No excluded or unconfirmed scope items.');
  } else {
    handoff.scopeBoundaries.toBeConfirmedOrOutOfScope.forEach((s) => {
      lines.push(`- **${s.title}** (\`To be confirmed\`): ${s.detail}`);
    });
  }

  lines.push('', '## 6. Risks & Assumptions (AI-Assisted Verification Needed)');
  lines.push('### Identified Risks');
  if (handoff.risksAndAssumptions.risks.length === 0) {
    lines.push('- No major project risks flagged.');
  } else {
    handoff.risksAndAssumptions.risks.forEach((r) => {
      lines.push(`- **[${r.level}] ${r.title}** (${r.relatedTo}): ${r.description}`);
    });
  }

  lines.push('', '### Assumptions & Open Questions (AI-Suggested / To be confirmed)');
  if (
    handoff.risksAndAssumptions.assumptions.length === 0 &&
    handoff.risksAndAssumptions.remainingQuestions.length === 0
  ) {
    lines.push('- None remaining.');
  } else {
    handoff.risksAndAssumptions.assumptions.forEach((a) => {
      lines.push(`- Assumption (AI-Suggested — verify with client): ${a}`);
    });
    handoff.risksAndAssumptions.remainingQuestions.forEach((q) => {
      lines.push(`- Open Question (\`To be confirmed\`): ${q}`);
    });
  }

  lines.push('', '## 7. Acceptance Criteria');
  handoff.acceptanceCriteria.forEach((ac) => {
    lines.push(
      `### ${ac.criterionId} — ${ac.relatedTo} (\`${ac.status}\` · ${ac.origin})`,
      ...ac.criteria.map((c) => `- [ ] ${c}`),
      '',
    );
  });

  lines.push('## 8. MVP Task Breakdown');
  handoff.mvpTasks.forEach((task) => {
    lines.push(
      `### [${task.id}] ${task.title}`,
      `- **Origin:** ${task.origin} | **Status:** \`${task.confirmationStatus}\` | **Priority:** ${task.priority}`,
      `- **Related Requirement:** ${task.relatedRequirement}`,
      `- **Description:** ${task.description}`,
      '',
    );
  });

  return lines.join('\n').trim() + '\n';
}

function triggerFileDownload(
  content: string,
  fileName: string,
  mimeType: string,
): string {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1000);
  return fileName;
}

export function downloadDeveloperHandoffMarkdown(
  record: AnalyzedProjectRecord,
  briefDoc?: GeneratedProjectBrief,
): string {
  const resolvedBrief =
    briefDoc ?? record.generatedBrief ?? compileGeneratedProjectBrief(record);
  const md = buildDeveloperHandoffMarkdown(record, resolvedBrief);
  const fileName = `briefready-${slugifyFileName(resolvedBrief.overview.projectName)}-handoff.md`;
  return triggerFileDownload(md, fileName, 'text/markdown;charset=utf-8');
}

export function downloadDeveloperHandoffJson(
  record: AnalyzedProjectRecord,
  briefDoc?: GeneratedProjectBrief,
): string {
  const resolvedBrief =
    briefDoc ?? record.generatedBrief ?? compileGeneratedProjectBrief(record);
  const json = buildDeveloperHandoffJson(record, resolvedBrief);
  const fileName = `briefready-${slugifyFileName(resolvedBrief.overview.projectName)}-handoff.json`;
  return triggerFileDownload(
    `${JSON.stringify(json, null, 2)}\n`,
    fileName,
    'application/json;charset=utf-8',
  );
}
