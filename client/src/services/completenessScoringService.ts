import type {
  CompletenessCategoryScore,
  ConfirmedRequirement,
  MissingInformationItem,
  SubmittedProjectBrief,
  UnclearRequirementItem,
} from '@/types/brief';
import type { ClientMessageExtraction, ExtractionStatus } from '@/types/extraction';

export interface CompletenessScoreResult {
  totalScore: number;
  breakdown: CompletenessCategoryScore[];
}

function statusScoreRatio(status: ExtractionStatus): number {
  switch (status) {
    case 'confirmed':
      return 1;
    case 'inferred':
      return 0.6;
    case 'unclear':
      return 0.35;
    case 'missing':
    default:
      return 0;
  }
}

function deriveCategoryStatus(
  earned: number,
  weight: number,
): CompletenessCategoryScore['status'] {
  const ratio = weight > 0 ? earned / weight : 0;
  if (ratio >= 0.78) return 'Complete';
  if (ratio >= 0.25) return 'Partial';
  return 'Missing';
}

function roundOneDecimal(num: number): number {
  return Math.round(num * 10) / 10;
}

/**
 * Deterministic, explainable 7-category completeness scoring algorithm.
 * Weights sum strictly to 100:
 *  - Project overview and objectives: 15%
 *  - Core features: 25%
 *  - Target audience and users: 10%
 *  - Timeline and budget: 15%
 *  - Technical requirements: 15%
 *  - Design and user experience: 10%
 *  - Security and integrations: 10%
 */
export function calculateWeightedCompleteness(params: {
  brief: SubmittedProjectBrief;
  confirmed: ConfirmedRequirement[];
  missing: MissingInformationItem[];
  unclear: UnclearRequirementItem[];
  extraction?: ClientMessageExtraction;
}): CompletenessScoreResult {
  const { brief, missing, unclear, extraction } = params;
  const missingIds = new Set(missing.map((m) => m.id));
  const combinedText = [
    extraction?.rawMessage,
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

  // -------------------------------------------------------------------------
  // 1. Project Overview & Objectives (15%)
  // -------------------------------------------------------------------------
  let overviewEarned = 0;
  const overviewNotes: string[] = [];
  if (extraction) {
    const nameRatio = statusScoreRatio(extraction.overview.projectName.status);
    const catRatio = statusScoreRatio(extraction.overview.projectCategory.status);
    const descRatio = statusScoreRatio(extraction.overview.projectDescription.status);
    const objRatio = statusScoreRatio(extraction.objectives.status);

    overviewEarned =
      nameRatio * 3 + catRatio * 3 + descRatio * 5 + objRatio * 4;

    if (extraction.objectives.status === 'confirmed') {
      overviewNotes.push('Overview and objectives confirmed');
    } else if (extraction.objectives.status === 'inferred') {
      overviewNotes.push('Description clear; objectives inferred');
    } else {
      overviewNotes.push('Main objectives need confirmation');
    }
  } else {
    const hasName = brief.projectName.trim().length >= 2 ? 3 : 0;
    const hasCat = brief.category ? 3 : 0;
    const hasDesc = brief.description.trim().length >= 30 ? 5 : 2.5;
    const hasObj = brief.mainObjectives.trim().length >= 10 ? 4 : 0;
    overviewEarned = hasName + hasCat + hasDesc + hasObj;
    overviewNotes.push('Project overview, category, and objectives provided');
  }

  // -------------------------------------------------------------------------
  // 2. Core Features (25%)
  // -------------------------------------------------------------------------
  let featuresEarned = 0;
  let featuresNote = '';
  if (extraction) {
    const items = extraction.featuresAndRequirements;
    const confirmedItems = items.filter((i) => i.status === 'confirmed');
    const inferredItems = items.filter((i) => i.status === 'inferred');
    const unclearItems = items.filter((i) => i.status === 'unclear');

    const effectiveCount =
      confirmedItems.length +
      inferredItems.length * 0.6 +
      unclearItems.length * 0.35;

    // 3+ clear features earns full 25 pts; 2 earns ~21; 1 earns ~14; vague-only earns ~7-10
    const baseRatio = Math.min(1, effectiveCount / 3);
    // Slight clarity adjustment only when core features themselves are unclear
    const clarityPenalty = Math.min(0.25, unclearItems.length * 0.08);
    featuresEarned = Math.max(0, baseRatio * 25 * (1 - clarityPenalty));

    if (confirmedItems.length >= 3) {
      featuresNote = `${confirmedItems.length} core features explicitly stated`;
    } else if (confirmedItems.length > 0) {
      featuresNote = `${confirmedItems.length} confirmed feature(s); expand additional flows`;
    } else if (unclearItems.length > 0) {
      featuresNote = `Only vague feature statements (${unclearItems.length}) detected`;
    } else {
      featuresNote = 'Core features not clearly defined';
    }
  } else {
    const count = brief.expectedFeatures.length;
    const baseRatio = Math.min(1, count / 3);
    const unclearPenalty = Math.min(0.2, unclear.length * 0.05);
    featuresEarned = Math.max(0, baseRatio * 25 * (1 - unclearPenalty));
    featuresNote = `${count} expected feature(s) specified`;
  }

  // -------------------------------------------------------------------------
  // 3. Target Audience & Users (10%)
  // -------------------------------------------------------------------------
  let audienceEarned = 0;
  let audienceNote = '';
  if (extraction) {
    const audRatio = statusScoreRatio(extraction.targetAudience.status);
    const rolesRatio = statusScoreRatio(
      extraction.technicalPreferences.userRoles.status,
    );
    audienceEarned = audRatio * 7 + rolesRatio * 3;
    audienceNote =
      extraction.targetAudience.status === 'confirmed'
        ? extraction.technicalPreferences.userRoles.status === 'confirmed'
          ? 'Target audience and user roles confirmed'
          : 'Target audience confirmed; specific user roles not detailed'
        : extraction.targetAudience.status === 'inferred'
          ? 'Target audience only implied; needs confirmation'
          : 'Target audience and user roles missing';
  } else {
    const hasAudience = brief.targetAudience.trim().length >= 3 ? 7 : 0;
    const hasRoles = !missingIds.has('missing-roles') ? 3 : 0;
    audienceEarned = hasAudience + hasRoles;
    audienceNote = hasRoles
      ? 'Audience and user roles specified'
      : 'Target audience specified; user roles missing';
  }

  // -------------------------------------------------------------------------
  // 4. Timeline & Budget (15%) -> Timeline 10%, Budget 5%
  // Missing budget or exact timeline reduces score gently without crushing it.
  // -------------------------------------------------------------------------
  let timelineBudgetEarned = 0;
  const tbNotes: string[] = [];
  if (extraction) {
    const tlRatio = statusScoreRatio(extraction.timelineAndBudget.timeline.status);
    const budRatio = statusScoreRatio(extraction.timelineAndBudget.budget.status);
    timelineBudgetEarned = tlRatio * 10 + budRatio * 5;
    tbNotes.push(
      extraction.timelineAndBudget.timeline.status === 'confirmed'
        ? 'Timeline confirmed'
        : 'Timeline missing',
    );
    tbNotes.push(
      extraction.timelineAndBudget.budget.status === 'confirmed'
        ? 'Budget confirmed'
        : 'Budget missing (optional)',
    );
  } else {
    const hasTimeline = brief.timeline !== 'Not decided' ? 10 : 0;
    const hasBudget = /\b(budget|\$\d+|usd|eur|inr|\d+k)\b/i.test(
      brief.additionalInfo,
    )
      ? 5
      : 0;
    timelineBudgetEarned = hasTimeline + hasBudget;
    tbNotes.push(hasTimeline ? 'Timeline provided' : 'Timeline undecided');
    tbNotes.push(hasBudget ? 'Budget noted' : 'Budget not specified (optional)');
  }

  // -------------------------------------------------------------------------
  // 5. Technical Requirements (15%)
  // Credit explicit functional/technical scope signals, tech stack, storage, deployment.
  // -------------------------------------------------------------------------
  let techEarned = 0;
  const techSignals: string[] = [];
  if (extraction) {
    const confirmedFeatureCount = extraction.featuresAndRequirements.filter(
      (i) => i.status === 'confirmed',
    ).length;
    const hasPlatformSignal =
      confirmedFeatureCount >= 2 ||
      (confirmedFeatureCount >= 1 &&
        extraction.overview.projectCategory.status === 'confirmed');
    if (hasPlatformSignal) {
      techEarned += 5;
      techSignals.push('platform & functional scope clear');
    }

    const techRatio = statusScoreRatio(
      extraction.technicalPreferences.technologies.status,
    );
    techEarned += techRatio * 4;
    if (techRatio > 0) techSignals.push('tech stack noted');

    const hasStorageSignal = !missingIds.has('missing-storage');
    const hasDeploySignal = !missingIds.has('missing-deployment');
    if (hasStorageSignal) {
      techEarned += 3;
      techSignals.push('data storage noted');
    }
    if (hasDeploySignal) {
      techEarned += 3;
      techSignals.push('deployment noted');
    }
  } else {
    if (brief.expectedFeatures.length >= 2) {
      techEarned += 5;
      techSignals.push('functional scope clear');
    }
    if (
      /\b(react|next|node|express|python|django|flutter|postgres|mongo|firebase|supabase)\b/i.test(
        combinedText,
      )
    ) {
      techEarned += 4;
      techSignals.push('stack specified');
    }
    if (!missingIds.has('missing-storage')) {
      techEarned += 3;
      techSignals.push('storage specified');
    }
    if (!missingIds.has('missing-deployment')) {
      techEarned += 3;
      techSignals.push('deployment specified');
    }
  }

  // -------------------------------------------------------------------------
  // 6. Design & User Experience (10%)
  // -------------------------------------------------------------------------
  let designEarned = 0;
  let designNote = '';
  if (extraction) {
    const dStatus = extraction.designPreferences.status;
    if (dStatus === 'confirmed') {
      designEarned = 10;
      designNote = 'Design preferences explicitly stated';
    } else if (dStatus === 'inferred') {
      designEarned = 6;
      designNote = 'Design expectations inferred';
    } else if (dStatus === 'unclear') {
      designEarned = 4;
      designNote = 'Vague design terms (e.g. "modern" / "user-friendly") need specifics';
    } else {
      designEarned = 0;
      designNote = 'Design preferences not specified';
    }
  } else {
    const hasDesignUnclear = unclear.some((u) =>
      /\b(modern|user[- ]friendly|easy)\b/i.test(u.vagueTerm),
    );
    const hasDesignSignal = /\b(responsive|mobile-friendly|wcag|brand|theme)\b/i.test(
      combinedText,
    );
    if (hasDesignSignal && !hasDesignUnclear) {
      designEarned = 8;
      designNote = 'Responsive / UI expectations noted';
    } else if (hasDesignUnclear) {
      designEarned = 4;
      designNote = 'Subjective UI terms need precision';
    } else {
      designEarned = 0;
      designNote = 'Design details not specified';
    }
  }

  // -------------------------------------------------------------------------
  // 7. Security & Integrations (10%)
  // -------------------------------------------------------------------------
  let secIntEarned = 0;
  const secNotes: string[] = [];

  const hasAuth = !missingIds.has('missing-auth');
  const hasSecurity = !missingIds.has('missing-security');
  const hasIntegrations = !missingIds.has('missing-integrations');
  const hasPaymentIntegration = /\b(online payments?|payments?|stripe|paypal|checkout)\b/i.test(
    combinedText,
  );

  if (hasAuth) {
    secIntEarned += 3.5;
    secNotes.push('authentication noted');
  }
  if (hasSecurity) {
    secIntEarned += 3.5;
    secNotes.push('security noted');
  } else if (
    extraction?.technicalPreferences.securityAndPerformance.status === 'unclear'
  ) {
    secIntEarned += 1.5;
    secNotes.push('security/performance vague');
  }

  if (hasIntegrations) {
    secIntEarned += 3;
    secNotes.push('integrations specified');
  } else if (hasPaymentIntegration) {
    secIntEarned += 2;
    secNotes.push('payment integration implied');
  }

  const breakdown: CompletenessCategoryScore[] = [
    {
      id: 'cat-overview',
      label: 'Project Overview & Objectives',
      weight: 15,
      score: roundOneDecimal(overviewEarned),
      status: deriveCategoryStatus(overviewEarned, 15),
      explanation: overviewNotes.join('; '),
    },
    {
      id: 'cat-features',
      label: 'Core Features',
      weight: 25,
      score: roundOneDecimal(featuresEarned),
      status: deriveCategoryStatus(featuresEarned, 25),
      explanation: featuresNote,
    },
    {
      id: 'cat-audience',
      label: 'Target Audience & Users',
      weight: 10,
      score: roundOneDecimal(audienceEarned),
      status: deriveCategoryStatus(audienceEarned, 10),
      explanation: audienceNote,
    },
    {
      id: 'cat-timeline-budget',
      label: 'Timeline & Budget',
      weight: 15,
      score: roundOneDecimal(timelineBudgetEarned),
      status: deriveCategoryStatus(timelineBudgetEarned, 15),
      explanation: tbNotes.join('; '),
    },
    {
      id: 'cat-technical',
      label: 'Technical Requirements',
      weight: 15,
      score: roundOneDecimal(techEarned),
      status: deriveCategoryStatus(techEarned, 15),
      explanation:
        techSignals.length > 0
          ? techSignals.join(', ')
          : 'Stack, storage, and hosting not specified',
    },
    {
      id: 'cat-design',
      label: 'Design & User Experience',
      weight: 10,
      score: roundOneDecimal(designEarned),
      status: deriveCategoryStatus(designEarned, 10),
      explanation: designNote,
    },
    {
      id: 'cat-security-integrations',
      label: 'Security & Integrations',
      weight: 10,
      score: roundOneDecimal(secIntEarned),
      status: deriveCategoryStatus(secIntEarned, 10),
      explanation:
        secNotes.length > 0
          ? secNotes.join(', ')
          : 'Auth, security rules, and integrations not specified',
    },
  ];

  const rawTotal = breakdown.reduce((sum, item) => sum + item.score, 0);
  const totalScore = Math.max(5, Math.min(100, Math.round(rawTotal)));

  return {
    totalScore,
    breakdown,
  };
}
