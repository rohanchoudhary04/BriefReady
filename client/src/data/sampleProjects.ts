import { compileGeneratedProjectBrief } from '@/services/briefGeneratorService';
import { createClarificationSession } from '@/services/clarificationQuestionEngine';
import {
  buildBriefAndAnalysisFromExtraction,
  extractClientMessageRuleBased,
} from '@/services/messageExtractionEngine';
import type { AnalyzedProjectRecord } from '@/types/brief';
import type { ClarificationAnswer } from '@/types/clarification';

export type SampleProjectStatus =
  | 'Completed'
  | 'In Progress'
  | 'Needs Clarification';

export interface SampleProjectItem {
  id: string;
  name: string;
  category: string;
  status: SampleProjectStatus;
  clarityScore: number;
  confirmedCount: number;
  missingCount: number;
  unclearCount: number;
  totalRequirements: number;
  lastUpdated: string;
  summary: string;
  route: string;
  isSampleDemo?: boolean;
}

export interface DashboardStatMetric {
  id: string;
  label: string;
  value: string;
  helper: string;
}

export const SAMPLE_DASHBOARD_STATS: DashboardStatMetric[] = [
  {
    id: 'total-projects',
    label: 'Total Projects',
    value: '4',
    helper: 'Active workspace briefs',
  },
  {
    id: 'completed-briefs',
    label: 'Completed Briefs',
    value: '2',
    helper: 'Ready for handoff',
  },
  {
    id: 'pending-clarifications',
    label: 'Pending Clarifications',
    value: '2',
    helper: 'Awaiting client responses',
  },
  {
    id: 'avg-clarity',
    label: 'Average Requirement Clarity',
    value: '85%',
    helper: 'Across active briefs',
  },
];

export const SAMPLE_DEMO_PROJECTS: SampleProjectItem[] = [
  {
    id: 'sample-ecommerce',
    name: 'E-commerce Website',
    category: 'E-commerce',
    status: 'Completed',
    clarityScore: 94,
    confirmedCount: 14,
    missingCount: 0,
    unclearCount: 1,
    totalRequirements: 15,
    lastUpdated: '2 hours ago',
    summary:
      'Multi-vendor storefront with Stripe checkout, order tracking, inventory alerts, and admin catalog management.',
    route: '/app/brief',
    isSampleDemo: true,
  },
  {
    id: 'sample-college',
    name: 'College Management System',
    category: 'SaaS Platform',
    status: 'In Progress',
    clarityScore: 82,
    confirmedCount: 9,
    missingCount: 2,
    unclearCount: 1,
    totalRequirements: 12,
    lastUpdated: 'Yesterday',
    summary:
      'Student enrollment, attendance logs, faculty grading workflows, and parent notification portal.',
    route: '/app/questions',
    isSampleDemo: true,
  },
  {
    id: 'sample-food-delivery',
    name: 'Food Delivery Application',
    category: 'Mobile Application',
    status: 'Needs Clarification',
    clarityScore: 68,
    confirmedCount: 6,
    missingCount: 3,
    unclearCount: 2,
    totalRequirements: 11,
    lastUpdated: '2 days ago',
    summary:
      'Customer mobile ordering, live courier GPS tracking, restaurant kitchen queue, and payout splits.',
    route: '/app/analysis',
    isSampleDemo: true,
  },
  {
    id: 'sample-portfolio',
    name: 'Portfolio Website',
    category: 'Web Application',
    status: 'Completed',
    clarityScore: 96,
    confirmedCount: 8,
    missingCount: 0,
    unclearCount: 0,
    totalRequirements: 8,
    lastUpdated: '4 days ago',
    summary:
      'Responsive case study showcase with CMS-managed articles, interactive inquiry form, and analytics.',
    route: '/app/brief',
    isSampleDemo: true,
  },
];

function buildSampleAnswers(
  questions: ReturnType<typeof createClarificationSession>['questions'],
  answeredAt: string,
  answerAll: boolean,
): Record<string, ClarificationAnswer> {
  const answers: Record<string, ClarificationAnswer> = {};
  const targets = answerAll ? questions : questions.slice(0, 1);

  for (const question of targets) {
    if (question.options && question.options.length > 0) {
      answers[question.id] = {
        questionId: question.id,
        selectedValues: [question.options[0].value],
        customText: '',
        skipped: false,
        updatedAt: answeredAt,
      };
    } else {
      answers[question.id] = {
        questionId: question.id,
        selectedValues: [],
        customText: 'Confirmed during initial discovery scoping.',
        skipped: false,
        updatedAt: answeredAt,
      };
    }
  }
  return answers;
}

function makeSampleRecord(config: {
  id: string;
  projectName: string;
  rawMessage: string;
  hoursAgo: number;
  stage: 'completed' | 'in_progress' | 'needs_clarification';
}): AnalyzedProjectRecord {
  const timestamp = new Date(
    Date.now() - config.hoursAgo * 60 * 60 * 1000,
  ).toISOString();

  const extraction = extractClientMessageRuleBased(
    config.rawMessage,
    config.projectName,
    config.id,
  );
  extraction.extractedAt = timestamp;

  const { brief, analysis } = buildBriefAndAnalysisFromExtraction(extraction);
  brief.submittedAt = timestamp;
  analysis.analyzedAt = timestamp;

  const baseRecord: AnalyzedProjectRecord = {
    brief,
    analysis,
    rawClientMessage: config.rawMessage,
    extraction,
    isSampleDemo: true,
  };

  if (config.stage === 'needs_clarification') {
    return baseRecord;
  }

  const session = createClarificationSession(baseRecord);
  session.generatedAt = timestamp;
  session.updatedAt = timestamp;
  session.answers = buildSampleAnswers(
    session.questions,
    timestamp,
    config.stage === 'completed',
  );

  if (config.stage === 'in_progress') {
    return {
      ...baseRecord,
      clarification: session,
    };
  }

  session.completedAt = timestamp;
  const withClarification: AnalyzedProjectRecord = {
    ...baseRecord,
    clarification: session,
  };
  const generatedBrief = compileGeneratedProjectBrief(withClarification);
  generatedBrief.updatedAt = timestamp;

  return {
    ...withClarification,
    generatedBrief,
  };
}

/**
 * Generates realistic Guest Demo projects backed by full AnalyzedProjectRecord data
 * so View, Edit, Duplicate, Delete, Analysis, Questions, and Brief stages all work
 * consistently with persistent localStorage state.
 */
export function createSampleAnalyzedProjects(): AnalyzedProjectRecord[] {
  return [
    makeSampleRecord({
      id: 'sample-ecommerce',
      projectName: 'E-commerce Website',
      rawMessage:
        'We need an e-commerce platform for our clothing business with product listings, category filters, shopping cart, Stripe online payments, customer order tracking, and an admin inventory dashboard. Built with React and Node.js, target delivery in 2 months.',
      hoursAgo: 2,
      stage: 'completed',
    }),
    makeSampleRecord({
      id: 'sample-college',
      projectName: 'College Management System',
      rawMessage:
        'Build a web and mobile portal for college students, faculty, and administrators to manage attendance logs, exam results, timetables, and campus notices with role-based access control.',
      hoursAgo: 26,
      stage: 'in_progress',
    }),
    makeSampleRecord({
      id: 'sample-food-delivery',
      projectName: 'Food Delivery Application',
      rawMessage:
        'I want a modern, user-friendly food delivery mobile app where customers can browse local restaurants, place orders, and track courier deliveries in real time.',
      hoursAgo: 52,
      stage: 'needs_clarification',
    }),
    makeSampleRecord({
      id: 'sample-portfolio',
      projectName: 'Portfolio Website',
      rawMessage:
        'We need a responsive portfolio website for our design studio featuring case study pages, CMS blog articles, a client inquiry form, and analytics tracking. Target launch in less than 1 month.',
      hoursAgo: 96,
      stage: 'completed',
    }),
  ];
}

export function deriveProjectStatus(
  record: AnalyzedProjectRecord,
): SampleProjectStatus {
  if (record.generatedBrief || record.clarification?.completedAt) {
    return 'Completed';
  }
  const hasClarificationAnswers =
    record.clarification &&
    Object.values(record.clarification.answers).some(
      (a) =>
        a.skipped || a.selectedValues.length > 0 || a.customText.trim().length > 0,
    );
  if (
    hasClarificationAnswers ||
    (record.analysis.missingInformation.length === 0 &&
      record.analysis.unclearRequirements.length === 0)
  ) {
    return 'In Progress';
  }
  return 'Needs Clarification';
}

export function formatRelativeTimestamp(isoDate: string): string {
  const time = new Date(isoDate).getTime();
  if (Number.isNaN(time)) return 'Recently';
  const diffMs = Math.max(0, Date.now() - time);
  const diffMinutes = Math.floor(diffMs / 60_000);
  if (diffMinutes < 1) return 'Just now';
  if (diffMinutes < 60) {
    return `${diffMinutes} min${diffMinutes === 1 ? '' : 's'} ago`;
  }
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) {
    return `${diffHours} hour${diffHours === 1 ? '' : 's'} ago`;
  }
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays} days ago`;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
  }).format(new Date(time));
}

export function toProjectSummaryItem(
  record: AnalyzedProjectRecord,
): SampleProjectItem {
  const status = deriveProjectStatus(record);
  const confirmedCount = record.analysis.confirmedRequirements.length;
  const missingCount = record.analysis.missingInformation.length;
  const unclearCount = record.analysis.unclearRequirements.length;
  const totalRequirements = Math.max(
    1,
    confirmedCount + missingCount + unclearCount,
  );
  const latestIso =
    record.generatedBrief?.updatedAt ??
    record.clarification?.updatedAt ??
    record.analysis.analyzedAt ??
    record.brief.submittedAt;

  const route =
    status === 'Completed'
      ? '/app/brief'
      : status === 'In Progress'
        ? '/app/questions'
        : '/app/analysis';

  return {
    id: record.brief.id,
    name: record.brief.projectName || 'Untitled Project',
    category: record.brief.category,
    status,
    clarityScore: record.analysis.completenessScore,
    confirmedCount,
    missingCount,
    unclearCount,
    totalRequirements,
    lastUpdated: formatRelativeTimestamp(latestIso),
    summary: record.brief.description,
    route,
    isSampleDemo: Boolean(record.isSampleDemo),
  };
}
