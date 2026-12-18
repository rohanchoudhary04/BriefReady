import { verifyExactSourceQuote } from '@/lib/evidenceUtils';
import { calculateWeightedCompleteness } from './completenessScoringService';
import type {
  ConfirmedRequirement,
  MissingInformationItem,
  PriorityLevel,
  ProjectRiskItem,
  RequirementAnalysisResult,
  SubmittedProjectBrief,
  UnclearRequirementItem,
} from '@/types/brief';

interface VaguePatternRule {
  id: string;
  term: string;
  patterns: RegExp[];
  whyItIsUnclear: string;
  suggestedClarification: string;
}

interface MissingAreaRule {
  id: string;
  area: string;
  title: string;
  keywords: RegExp[];
  whyItMatters: string;
  priority: PriorityLevel;
  appliesTo?: (brief: SubmittedProjectBrief, combinedText: string) => boolean;
}

const VAGUE_RULES: VaguePatternRule[] = [
  {
    id: 'vague-easy',
    term: 'Easy to use / Simple',
    patterns: [/\beasy[- ]to[- ]use\b/i, /\bintuitive\b/i, /\bsimple ui\b/i],
    whyItIsUnclear:
      '"Easy to use" is subjective and does not specify onboarding flows, accessibility standards, or task-completion targets.',
    suggestedClarification:
      'Define measurable UX goals (e.g., first-time user completes core flow in under 2 minutes, WCAG AA contrast, guided onboarding).',
  },
  {
    id: 'vague-fast',
    term: 'Fast performance / Quick',
    patterns: [
      /\bfast\b/i,
      /\bquick(?:ly)?\b/i,
      /\bhigh[- ]speed\b/i,
      /\binstant(?:ly)?\b/i,
    ],
    whyItIsUnclear:
      'No latency threshold, concurrency expectation, or page-load budget is defined.',
    suggestedClarification:
      'Specify target response times (e.g., API responses under 300ms, initial page load under 2s for 1,000 concurrent users).',
  },
  {
    id: 'vague-user-friendly',
    term: 'User-friendly',
    patterns: [/\buser[- ]friendly\b/i],
    whyItIsUnclear:
      'Different user groups (admins vs. first-time visitors) require different workflows and UI density.',
    suggestedClarification:
      'Identify primary user personas and specify which actions need simplified mobile vs. power-user desktop views.',
  },
  {
    id: 'vague-modern',
    term: 'Modern design / Clean UI',
    patterns: [
      /\bmodern\b/i,
      /\battractive\b/i,
      /\bsleek\b/i,
      /\bbeautiful\b/i,
    ],
    whyItIsUnclear:
      'Visual taste varies widely without brand guidelines, component references, or theme expectations.',
    suggestedClarification:
      'Confirm brand colors, dark/light mode support, and reference layouts or existing design systems.',
  },
  {
    id: 'vague-secure',
    term: 'Secure system / Safe',
    patterns: [/\bsecure\b/i, /\bsafe\b/i, /\bprotected\b/i],
    whyItIsUnclear:
      'Security requirements depend on whether PII, payments, or regulated records are stored.',
    suggestedClarification:
      'Clarify authentication methods (MFA/SSO), encryption requirements, and compliance standards (e.g., GDPR, SOC 2, PCI-DSS).',
  },
  {
    id: 'vague-scalable',
    term: 'Scalable application',
    patterns: [/\bscalable\b/i, /\bscale\b/i, /\bthousands of users\b/i],
    whyItIsUnclear:
      'Scaling architecture differs drastically between 1,000 monthly users and 100,000 concurrent users.',
    suggestedClarification:
      'Estimate expected launch traffic, peak concurrent users, and 12-month data growth targets.',
  },
  {
    id: 'vague-ai',
    term: 'Smart / Automated',
    patterns: [/\bsmart\b/i, /\bintelligent\b/i, /\bautomated\b/i],
    whyItIsUnclear:
      'Does not specify whether automation uses deterministic rules, scheduled jobs, or LLM/ML models.',
    suggestedClarification:
      'Define the exact trigger, decision logic, and fallback behavior when automation fails or lacks confidence.',
  },
];

const MISSING_RULES: MissingAreaRule[] = [
  {
    id: 'missing-roles',
    area: 'User Roles',
    title: 'User Roles & Access Permissions',
    keywords: [
      /\brole/i,
      /\badmin/i,
      /\bpermission/i,
      /\borganizer/i,
      /\bmoderator/i,
      /\bstaff\b/i,
      /\bfaculty\b/i,
      /\bmanager\b/i,
    ],
    whyItMatters:
      'Unclear permission boundaries cause rework across database schemas, API authorization, and navigation.',
    priority: 'High',
  },
  {
    id: 'missing-auth',
    area: 'Authentication',
    title: 'Authentication & Session Requirements',
    keywords: [
      /\bauth/i,
      /\blogin\b/i,
      /\bsign[- ]?in\b/i,
      /\bsso\b/i,
      /\boauth\b/i,
      /\bpassword\b/i,
      /\bmfa\b/i,
      /\b2fa\b/i,
    ],
    whyItMatters:
      'Determines whether users need email/password, social OAuth, enterprise SSO, or guest access.',
    priority: 'High',
    appliesTo: (brief) => brief.category !== 'Other',
  },
  {
    id: 'missing-payments',
    area: 'Payments',
    title: 'Payment Processing & Billing Rules',
    keywords: [
      /\bstripe\b/i,
      /\bpayment/i,
      /\bcheckout\b/i,
      /\bbilling\b/i,
      /\bsubscription\b/i,
      /\binvoice\b/i,
      /\brefund\b/i,
      /\bpayout\b/i,
    ],
    whyItMatters:
      'Payment provider selection, taxes, refunds, and webhook handling directly shape backend architecture and compliance.',
    priority: 'High',
    appliesTo: (brief, text) =>
      brief.category === 'E-commerce' ||
      brief.category === 'SaaS Platform' ||
      /\b(shop|store|order|cart|buy|sell|delivery|paid|pricing|commerce)\b/i.test(
        text,
      ),
  },
  {
    id: 'missing-storage',
    area: 'Data Storage',
    title: 'Database & File Storage Requirements',
    keywords: [
      /\bdatabase\b/i,
      /\bmongo/i,
      /\bpostgres/i,
      /\bsql\b/i,
      /\bstorage\b/i,
      /\bupload\b/i,
      /\bs3\b/i,
      /\bbackup\b/i,
      /\bretention\b/i,
    ],
    whyItMatters:
      'Defines structured data modeling, media/file upload limits, and backup/retention expectations.',
    priority: 'Medium',
  },
  {
    id: 'missing-security',
    area: 'Security',
    title: 'Security & Privacy Compliance',
    keywords: [
      /\bgdpr\b/i,
      /\bhipaa\b/i,
      /\bpci\b/i,
      /\bcompliance\b/i,
      /\bencrypt/i,
      /\bprivacy\b/i,
      /\brate limit/i,
      /\baudit log/i,
    ],
    whyItMatters:
      'Identifies regulatory constraints, sensitive data handling, and audit logging before implementation.',
    priority: 'High',
    appliesTo: (brief, text) =>
      brief.category === 'E-commerce' ||
      brief.category === 'SaaS Platform' ||
      brief.category === 'AI / Machine Learning' ||
      /\b(user|student|patient|payment|account|data|portal)\b/i.test(text),
  },
  {
    id: 'missing-integrations',
    area: 'Integrations',
    title: 'Third-Party API & Notification Integrations',
    keywords: [
      /\bapi\b/i,
      /\bintegrat/i,
      /\bwebhook/i,
      /\bsmtp\b/i,
      /\bsendgrid\b/i,
      /\btwilio\b/i,
      /\bslack\b/i,
      /\bcalendar\b/i,
      /\bmaps\b/i,
      /\bemail\b/i,
    ],
    whyItMatters:
      'External APIs introduce rate limits, credentials, and error-handling dependencies that impact estimates.',
    priority: 'Medium',
  },
  {
    id: 'missing-performance',
    area: 'Performance',
    title: 'Performance, Load & Availability Targets',
    keywords: [
      /\blatency\b/i,
      /\buptime\b/i,
      /\bsla\b/i,
      /\bconcurrent\b/i,
      /\bms\b/i,
      /\bthroughput\b/i,
      /\boffline\b/i,
      /\bcach/i,
    ],
    whyItMatters:
      'Establishes whether caching, CDN distribution, or background queues are needed for launch.',
    priority: 'Medium',
  },
  {
    id: 'missing-deployment',
    area: 'Deployment',
    title: 'Hosting, Environments & Deployment Target',
    keywords: [
      /\bdeploy/i,
      /\bhosting\b/i,
      /\baws\b/i,
      /\bgcp\b/i,
      /\bvercel\b/i,
      /\bdocker\b/i,
      /\bapp store\b/i,
      /\bplay store\b/i,
      /\bci\/cd\b/i,
    ],
    whyItMatters:
      'Clarifies target platforms (web cloud hosting vs. iOS/Android store review timelines) and DevOps scope.',
    priority: 'Low',
  },
];

function extractSentenceForMatch(text: string, regex: RegExp): string {
  const sentences = text
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const match = sentences.find((sentence) => regex.test(sentence));
  return match ?? text.slice(0, 140);
}

function buildConfirmedRequirements(
  brief: SubmittedProjectBrief,
): ConfirmedRequirement[] {
  const confirmed: ConfirmedRequirement[] = [
    {
      id: 'conf-overview',
      title: `${brief.projectName} (${brief.category})`,
      description: brief.description.trim(),
      source: 'Project Description',
      sourceQuote: brief.description.trim(),
    },
    {
      id: 'conf-audience',
      title: 'Defined Target Audience',
      description: brief.targetAudience.trim(),
      source: 'Target Audience',
      sourceQuote: brief.targetAudience.trim(),
    },
    {
      id: 'conf-objectives',
      title: 'Primary Business & User Objectives',
      description: brief.mainObjectives.trim(),
      source: 'Main Objectives',
      sourceQuote: brief.mainObjectives.trim(),
    },
  ];

  if (brief.timeline && brief.timeline !== 'Not decided') {
    confirmed.push({
      id: 'conf-timeline',
      title: `Target Delivery Window: ${brief.timeline}`,
      description: `Delivery expectations have been scoped around a ${brief.timeline} timeline.`,
      source: 'Project Timeline',
    });
  }

  brief.expectedFeatures.forEach((feature, index) => {
    const cleanFeature = feature.trim();
    if (!cleanFeature) return;
    confirmed.push({
      id: `conf-feature-${index + 1}`,
      title: cleanFeature,
      description: `Explicitly requested capability included in the initial functional scope.`,
      source: 'Expected Features',
      sourceQuote: cleanFeature,
    });
  });

  if (brief.additionalInfo.trim().length >= 8) {
    confirmed.push({
      id: 'conf-additional',
      title: 'Additional Context & Constraints',
      description: brief.additionalInfo.trim(),
      source: 'Additional Information',
      sourceQuote: brief.additionalInfo.trim(),
    });
  }

  return confirmed;
}

function detectMissingInformation(
  brief: SubmittedProjectBrief,
  combinedText: string,
): MissingInformationItem[] {
  const missing: MissingInformationItem[] = [];

  if (brief.timeline === 'Not decided') {
    missing.push({
      id: 'missing-timeline',
      area: 'Timeline',
      title: 'Target Launch Timeline Not Decided',
      whyItMatters:
        'Without a target window, it is difficult to prioritize MVP capabilities versus later phases.',
      priority: 'Medium',
    });
  }

  if (brief.expectedFeatures.length < 3) {
    missing.push({
      id: 'missing-core-depth',
      area: 'Core Functionality',
      title: 'Detailed Feature Breakdown',
      whyItMatters:
        'Only a minimal set of features was listed; user journeys and edge cases should be expanded.',
      priority: 'High',
    });
  }

  for (const rule of MISSING_RULES) {
    if (rule.appliesTo && !rule.appliesTo(brief, combinedText)) {
      continue;
    }

    const hasSignal = rule.keywords.some((regex) => regex.test(combinedText));
    if (!hasSignal) {
      missing.push({
        id: rule.id,
        area: rule.area,
        title: rule.title,
        whyItMatters: rule.whyItMatters,
        priority: rule.priority,
      });
    }
  }

  return missing;
}

function detectUnclearRequirements(
  brief: SubmittedProjectBrief,
): UnclearRequirementItem[] {
  const sectionsToScan = [
    brief.description,
    brief.mainObjectives,
    ...brief.expectedFeatures,
    brief.additionalInfo,
  ]
    .map((s) => s.trim())
    .filter(Boolean);

  const fullText = sectionsToScan.join('\n');
  const unclear: UnclearRequirementItem[] = [];

  for (const rule of VAGUE_RULES) {
    const matchedRegex = rule.patterns.find((regex) => regex.test(fullText));
    if (matchedRegex) {
      const statement = extractSentenceForMatch(fullText, matchedRegex);
      unclear.push({
        id: rule.id,
        vagueTerm: rule.term,
        originalStatement: statement,
        whyItIsUnclear: rule.whyItIsUnclear,
        suggestedClarification: rule.suggestedClarification,
        sourceQuote: verifyExactSourceQuote(fullText, statement),
      });
    }
  }

  return unclear;
}

function identifyProjectRisks(
  brief: SubmittedProjectBrief,
  missing: MissingInformationItem[],
  unclear: UnclearRequirementItem[],
): ProjectRiskItem[] {
  const risks: ProjectRiskItem[] = [];
  const missingAreas = new Set(missing.map((item) => item.area));

  if (missingAreas.has('User Roles') || missingAreas.has('Authentication')) {
    risks.push({
      id: 'risk-permissions',
      title: 'Undefined User Permissions & Access Scope',
      description: `Missing clarity around ${
        missingAreas.has('User Roles') && missingAreas.has('Authentication')
          ? 'user roles and authentication'
          : missingAreas.has('User Roles')
            ? 'user roles'
            : 'authentication'
      } for "${brief.projectName}" can force late authorization refactors.`,
      level: 'High',
      relatedTo: 'User Roles / Authentication',
    });
  }

  if (missingAreas.has('Security') || missingAreas.has('Payments')) {
    risks.push({
      id: 'risk-security-compliance',
      title: 'Missing Security or Payment Compliance Details',
      description:
        'Unaddressed compliance, data protection, or payment rules increase implementation and launch review risk.',
      level: 'High',
      relatedTo: missingAreas.has('Payments') ? 'Payments & Security' : 'Security',
    });
  }

  if (unclear.length > 0 || brief.timeline === 'Not decided') {
    risks.push({
      id: 'risk-scope',
      title: 'Scope Creep & Ambiguous Acceptance Criteria',
      description:
        unclear.length > 0
          ? `${unclear.length} subjective or vague requirement phrase(s) could lead to mismatched client expectations.`
          : 'An undecided timeline makes it harder to lock MVP boundaries.',
      level: unclear.length >= 2 ? 'High' : 'Medium',
      relatedTo: unclear.length > 0 ? 'Unclear Requirements' : 'Timeline',
    });
  }

  if (missingAreas.has('Integrations')) {
    risks.push({
      id: 'risk-integrations',
      title: 'Undefined Third-Party Integration Dependencies',
      description:
        'External service providers, API limits, and credential requirements are not yet specified.',
      level: 'Medium',
      relatedTo: 'Integrations',
    });
  }

  if (
    missingAreas.has('Performance') ||
    missingAreas.has('Data Storage') ||
    missingAreas.has('Deployment')
  ) {
    risks.push({
      id: 'risk-architecture',
      title: 'Unspecified Architecture & Performance Expectations',
      description:
        'Missing storage, deployment, or performance targets may cause estimation variance during technical design.',
      level: missingAreas.has('Data Storage') ? 'Medium' : 'Low',
      relatedTo: 'Storage / Performance / Deployment',
    });
  }

  return risks;
}

/**
 * Deterministic rule-based analysis engine used prior to Google Gemini API
 * integration. Replace or wrap with an async API adapter in the AI phase.
 */
export function analyzeProjectBrief(
  brief: SubmittedProjectBrief,
): RequirementAnalysisResult {
  const combinedText = [
    brief.projectName,
    brief.category,
    brief.description,
    brief.targetAudience,
    brief.mainObjectives,
    brief.expectedFeatures.join(' '),
    brief.additionalInfo,
  ]
    .filter(Boolean)
    .join(' ');

  const confirmedRequirements = buildConfirmedRequirements(brief);
  const missingInformation = detectMissingInformation(brief, combinedText);
  const unclearRequirements = detectUnclearRequirements(brief);
  const potentialRisks = identifyProjectRisks(
    brief,
    missingInformation,
    unclearRequirements,
  );
  const { totalScore: completenessScore, breakdown: categoryBreakdown } =
    calculateWeightedCompleteness({
      brief,
      confirmed: confirmedRequirements,
      missing: missingInformation,
      unclear: unclearRequirements,
    });

  const importantAssumptions: string[] = [];
  if (missingInformation.some((m) => m.id === 'missing-auth')) {
    importantAssumptions.push(
      'Assumes standard user login will be needed unless confirmed as a public-only experience.',
    );
  }
  if (missingInformation.some((m) => m.id === 'missing-storage')) {
    importantAssumptions.push(
      'Assumes persistent cloud database storage will be required for user-submitted records.',
    );
  }
  if (brief.timeline === 'Not decided') {
    importantAssumptions.push(
      'Assumes an MVP-first phased rollout until target launch dates are confirmed.',
    );
  }

  const descriptionSuggestions: string[] = [];
  if (unclearRequirements.length > 0) {
    descriptionSuggestions.push(
      `Replace ${unclearRequirements.length} subjective phrase(s) (e.g. "${unclearRequirements[0].vagueTerm}") with measurable targets.`,
    );
  }
  if (missingInformation.length > 0) {
    descriptionSuggestions.push(
      `Specify ${missingInformation
        .slice(0, 3)
        .map((m) => m.area.toLowerCase())
        .join(', ')} details directly in the project description.`,
    );
  }
  if (brief.expectedFeatures.length < 4) {
    descriptionSuggestions.push(
      'Expand Expected Features with admin/management workflows and edge-case behaviors.',
    );
  }

  return {
    projectId: brief.id,
    engineLabel: 'Demo Rule-Based Engine',
    aiMode: 'fallback',
    analyzedAt: new Date().toISOString(),
    completenessScore,
    categoryBreakdown,
    confirmedRequirements,
    missingInformation,
    unclearRequirements,
    potentialRisks,
    importantAssumptions,
    descriptionSuggestions,
  };
}
