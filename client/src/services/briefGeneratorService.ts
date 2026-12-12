import type { AnalyzedProjectRecord } from '@/types/brief';
import {
  isQuestionAnswered,
  type ClarificationAnswer,
  type ClarificationQuestion,
  type ClarificationSession,
} from '@/types/clarification';
import type {
  DeliverableChecklistItem,
  FunctionalRequirementItem,
  GeneratedProjectBrief,
  NonFunctionalRequirementItem,
  ProjectFeatureChecklistItem,
  ScopeItem,
  TechnicalRequirementEntry,
  UserRoleEntry,
} from '@/types/generatedBrief';

function formatAnswerText(answer: ClarificationAnswer | undefined): string {
  if (!answer || answer.skipped) return '';
  const parts: string[] = [];
  if (answer.selectedValues.length > 0) {
    parts.push(answer.selectedValues.join(', '));
  }
  if (answer.customText.trim()) {
    parts.push(answer.customText.trim());
  }
  return parts.join(' — ');
}

function findQuestionAndAnswer(
  session: ClarificationSession | undefined,
  idFragment: string,
): { question?: ClarificationQuestion; text: string } {
  if (!session) return { text: '' };
  const question = session.questions.find((q) => q.id.includes(idFragment));
  if (!question) return { text: '' };
  const answer = session.answers[question.id];
  return { question, text: formatAnswerText(answer) };
}

function formatReadableDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

function extractMatchingPhrases(text: string, regex: RegExp): string | null {
  const match = text.match(regex);
  return match ? match[0] : null;
}

/**
 * Deterministic brief compiler that merges original submitted project info,
 * Step 8 rule-based analysis, and Step 9 clarification answers without inventing
 * unstated requirements or fake technical commitments.
 */
export function compileGeneratedProjectBrief(
  record: AnalyzedProjectRecord,
): GeneratedProjectBrief {
  const { brief, analysis, clarification, extraction } = record;
  const now = new Date().toISOString();
  const combinedBriefText = [
    record.rawClientMessage,
    brief.description,
    brief.mainObjectives,
    brief.expectedFeatures.join(' '),
    brief.additionalInfo,
  ]
    .filter(Boolean)
    .join(' ');

  // 1. Pull specific clarification answers if answered
  const audienceConfirmQA = findQuestionAndAnswer(
    clarification,
    '-q-confirm-audience',
  );
  const deliveryDateQA = findQuestionAndAnswer(
    clarification,
    '-q-delivery-date',
  );
  const budgetQA = findQuestionAndAnswer(clarification, '-q-budget');
  const restaurantBookingQA = findQuestionAndAnswer(
    clarification,
    '-q-restaurant-booking',
  );
  const restaurantMenuAdminQA = findQuestionAndAnswer(
    clarification,
    '-q-restaurant-menu-admin',
  );
  const collegeDataSourceQA = findQuestionAndAnswer(
    clarification,
    '-q-college-data-source',
  );
  const collegePlatformsQA = findQuestionAndAnswer(
    clarification,
    '-q-college-platforms',
  );
  const ecomAccountsQA = findQuestionAndAnswer(clarification, '-q-ecom-accounts');
  const ecomInventoryQA = findQuestionAndAnswer(
    clarification,
    '-q-ecom-inventory',
  );
  const rolesQA = findQuestionAndAnswer(clarification, '-q-roles');
  const adminTiersQA = findQuestionAndAnswer(clarification, '-q-admin-tiers');
  const authQA = findQuestionAndAnswer(clarification, '-q-auth');
  const paymentsQA = findQuestionAndAnswer(clarification, '-q-payments');
  const orderTrackingQA = findQuestionAndAnswer(
    clarification,
    '-q-order-tracking',
  );
  const coreFlowsQA = findQuestionAndAnswer(clarification, '-q-core-flows');
  const automationQA = findQuestionAndAnswer(
    clarification,
    '-q-automation-behavior',
  );
  const securityQA = findQuestionAndAnswer(clarification, '-q-security');
  const integrationsQA = findQuestionAndAnswer(
    clarification,
    '-q-notifications-integrations',
  );
  const uxQA = findQuestionAndAnswer(clarification, '-q-ux-priority');
  const brandQA = findQuestionAndAnswer(clarification, '-q-brand-design');
  const storageQA = findQuestionAndAnswer(clarification, '-q-storage');
  const realtimeQA = findQuestionAndAnswer(clarification, '-q-realtime-perf');
  const scaleQA = findQuestionAndAnswer(clarification, '-q-scale');
  const deploymentQA = findQuestionAndAnswer(clarification, '-q-deployment');
  const mvpScopeQA = findQuestionAndAnswer(clarification, '-q-mvp-scope');

  // 2. Project Scope (In Scope vs Out of Scope / Not Yet Confirmed)
  const inScope: ScopeItem[] = brief.expectedFeatures.map((feature, idx) => ({
    id: `scope-in-${idx + 1}`,
    title: feature,
    detail: 'Confirmed in the initial Expected Features list.',
    source: 'Initial Brief',
  }));

  const answeredInScopePairs: Array<{ label: string; text: string }> = [
    { label: 'Confirmed Audience', text: audienceConfirmQA.text },
    { label: 'Target Delivery Timeline', text: deliveryDateQA.text },
    { label: 'Budget Range', text: budgetQA.text },
    { label: 'Table Booking Workflow', text: restaurantBookingQA.text },
    { label: 'Menu Admin Management', text: restaurantMenuAdminQA.text },
    { label: 'Academic Data Integration', text: collegeDataSourceQA.text },
    { label: 'Mobile App Platforms', text: collegePlatformsQA.text },
    { label: 'Checkout & Customer Accounts', text: ecomAccountsQA.text },
    { label: 'Inventory Management', text: ecomInventoryQA.text },
    { label: 'User Authentication', text: authQA.text },
    { label: 'Payment Methods', text: paymentsQA.text },
    { label: 'Order / Status Tracking', text: orderTrackingQA.text },
    { label: 'Core Launch Flows', text: coreFlowsQA.text },
    { label: 'Automation Behavior', text: automationQA.text },
    { label: 'Security Controls', text: securityQA.text },
    { label: 'Notifications & Integrations', text: integrationsQA.text },
  ];

  answeredInScopePairs.forEach((entry, idx) => {
    if (!entry.text) return;
    inScope.push({
      id: `scope-qa-${idx + 1}`,
      title: entry.label,
      detail: entry.text,
      source: 'Clarification Answer',
    });
  });

  const outOfScope: ScopeItem[] = [];
  if (mvpScopeQA.text) {
    outOfScope.push({
      id: 'scope-out-explicit',
      title: 'Explicit MVP Exclusions',
      detail: mvpScopeQA.text,
      source: 'Clarification Answer',
    });
  }

  // Flag unanswered / skipped questions or unaddressed missing items as Not Yet Confirmed
  const unansweredQuestions = clarification
    ? clarification.questions.filter(
        (q) => !isQuestionAnswered(q, clarification.answers[q.id]),
      )
    : [];
  const skippedQuestions = clarification
    ? clarification.questions.filter((q) => clarification.answers[q.id]?.skipped)
    : [];

  skippedQuestions.forEach((q, idx) => {
    outOfScope.push({
      id: `scope-skipped-${idx + 1}`,
      title: q.title,
      detail: 'Skipped by user during clarification; not confirmed for initial build.',
      source: 'Skipped Clarification',
    });
  });

  unansweredQuestions.forEach((q, idx) => {
    outOfScope.push({
      id: `scope-unanswered-${idx + 1}`,
      title: q.title,
      detail: 'Awaiting client response before committing to build scope.',
      source: 'Unanswered Question',
    });
  });

  if (outOfScope.length === 0 && analysis.missingInformation.length > 0 && !clarification) {
    analysis.missingInformation.forEach((m, idx) => {
      outOfScope.push({
        id: `scope-missing-${idx + 1}`,
        title: m.title,
        detail: m.whyItMatters,
        source: 'Unconfirmed Requirement',
      });
    });
  }

  // 3. Functional Requirements (FR-001, FR-002...)
  const functionalRequirements: FunctionalRequirementItem[] = [];
  let frCounter = 1;
  const nextFrCode = () => `FR-${String(frCounter++).padStart(3, '0')}`;

  brief.expectedFeatures.forEach((feature, idx) => {
    functionalRequirements.push({
      id: `fr-feat-${idx + 1}`,
      code: nextFrCode(),
      name: feature,
      description: `Deliver ${feature} aligned with "${brief.projectName}" objectives (${brief.mainObjectives}).`,
      priority: idx < 2 ? 'High' : 'Medium',
      status: 'Confirmed',
    });
  });

  if (authQA.text) {
    functionalRequirements.push({
      id: 'fr-auth',
      code: nextFrCode(),
      name: 'User Authentication Flow',
      description: `Support ${authQA.text} for account sign-in and session management.`,
      priority: 'High',
      status: 'Confirmed',
    });
  }

  if (paymentsQA.text) {
    functionalRequirements.push({
      id: 'fr-payments',
      code: nextFrCode(),
      name: 'Payment Processing & Checkout',
      description: `Enable customer payments via ${paymentsQA.text}.`,
      priority: 'High',
      status: 'Confirmed',
    });
  }

  if (orderTrackingQA.text && !orderTrackingQA.text.includes('Not needed')) {
    functionalRequirements.push({
      id: 'fr-tracking',
      code: nextFrCode(),
      name: 'Order & Status Tracking',
      description: `Provide status visibility using: ${orderTrackingQA.text}.`,
      priority: 'Medium',
      status: 'Confirmed',
    });
  }

  if (coreFlowsQA.text) {
    functionalRequirements.push({
      id: 'fr-core-flows',
      code: nextFrCode(),
      name: 'Primary MVP User Journeys',
      description: coreFlowsQA.text,
      priority: 'High',
      status: 'Confirmed',
    });
  }

  if (automationQA.text) {
    functionalRequirements.push({
      id: 'fr-automation',
      code: nextFrCode(),
      name: 'Automated / AI Workflow Rules',
      description: automationQA.text,
      priority: 'High',
      status: 'Confirmed',
    });
  }

  // Add unconfirmed high-priority missing items clearly marked Needs Clarification
  if (!authQA.text && analysis.missingInformation.some((m) => m.id === 'missing-auth')) {
    functionalRequirements.push({
      id: 'fr-auth-pending',
      code: nextFrCode(),
      name: 'User Authentication Flow',
      description:
        'Authentication method has not yet been confirmed by the client.',
      priority: 'High',
      status: 'Needs Clarification',
    });
  }

  // 4. Non-Functional Requirements (no invented technical commitments)
  const hasResponsiveCue = /\b(mobile-friendly|responsive|ios|android|web)\b/i.test(
    combinedBriefText,
  );
  const hasExplicitPerfCue = /\b(\d+\s*ms|\d+\s*s\b|sla|uptime|offline)\b/i.test(
    combinedBriefText,
  );

  const nonFunctionalRequirements: NonFunctionalRequirementItem[] = [
    {
      id: 'nfr-performance',
      category: 'Performance',
      specification: realtimeQA.text
        ? `Real-time live updates required: ${realtimeQA.text}. Explicit latency SLA not specified.`
        : hasExplicitPerfCue
          ? `Mentioned in brief: ${extractMatchingPhrases(combinedBriefText, /[^.!?]*\b(\d+\s*ms|sla|uptime|offline)[^.!?]*/i) ?? 'Performance targets noted'}.`
          : 'Needs clarification — no explicit latency or page-load threshold provided.',
      status: realtimeQA.text || hasExplicitPerfCue ? 'Confirmed' : 'Needs clarification',
    },
    {
      id: 'nfr-security',
      category: 'Security',
      specification: securityQA.text
        ? `Confirmed security controls: ${securityQA.text}.`
        : /\b(gdpr|hipaa|pci|encrypt|2fa|mfa)\b/i.test(combinedBriefText)
          ? 'Security/compliance terms mentioned in brief; detailed controls should be verified.'
          : 'Needs clarification — data protection and security controls not yet confirmed.',
      status: securityQA.text ? 'Confirmed' : 'Needs clarification',
    },
    {
      id: 'nfr-scalability',
      category: 'Scalability',
      specification: scaleQA.text
        ? `Target initial scale: ${scaleQA.text}.`
        : 'Not specified — expected monthly active users and peak concurrency not defined.',
      status: scaleQA.text ? 'Confirmed' : 'Not specified',
    },
    {
      id: 'nfr-usability',
      category: 'Usability',
      specification:
        uxQA.text || brandQA.text
          ? [uxQA.text, brandQA.text].filter(Boolean).join(' · ')
          : hasResponsiveCue
            ? 'Responsive / mobile-friendly usability requested; exact accessibility level (e.g. WCAG AA) not specified.'
            : 'Not specified — accessibility and onboarding standards not defined.',
      status: uxQA.text || brandQA.text ? 'Confirmed' : 'Not specified',
    },
    {
      id: 'nfr-reliability',
      category: 'Reliability',
      specification: /\b(uptime|backup|recovery|sla)\b/i.test(combinedBriefText)
        ? 'Reliability or backup concepts referenced in brief; exact uptime SLA not confirmed.'
        : 'Not specified — uptime SLA, backup frequency, and disaster recovery expectations not provided.',
      status: 'Not specified',
    },
    {
      id: 'nfr-compatibility',
      category: 'Compatibility',
      specification:
        brief.category === 'Mobile Application'
          ? 'Mobile application target noted; confirm specific iOS/Android OS version minimums.'
          : hasResponsiveCue
            ? 'Modern desktop and mobile web browsers implied by brief context.'
            : 'Not specified — supported browsers, OS versions, and screen breakpoints not listed.',
      status: hasResponsiveCue ? 'Confirmed' : 'Not specified',
    },
  ];

  // 5. User Roles and Audience
  const roles: UserRoleEntry[] = [];
  if (rolesQA.text) {
    const tokens = rolesQA.text
      .split(/,|—/)
      .map((s) => s.trim())
      .filter(Boolean);
    tokens.forEach((roleName, idx) => {
      roles.push({
        id: `role-${idx + 1}`,
        role: roleName,
        responsibilities:
          roleName.toLowerCase().includes('admin')
            ? 'Manage platform settings, users, and operational records.'
            : roleName.toLowerCase().includes('guest')
              ? 'Browse public views without full account privileges.'
              : `Use core "${brief.projectName}" workflows.`,
        permissions:
          adminTiersQA.text && roleName.toLowerCase().includes('admin')
            ? `Admin permission tiers confirmed: ${adminTiersQA.text}`
            : 'Exact permission matrix not specified',
        status: 'Confirmed',
      });
    });
  } else {
    roles.push({
      id: 'role-unspecified',
      role: 'User Roles',
      responsibilities: `Primary audience identified as: ${brief.targetAudience}`,
      permissions: 'Not specified — clarify distinct user roles and admin permissions.',
      status: 'Not specified',
    });
  }

  // 6. Project Features Checklist
  const features: ProjectFeatureChecklistItem[] = brief.expectedFeatures.map(
    (feature, idx) => ({
      id: `feat-check-${idx + 1}`,
      name: feature,
      description: `Client-requested feature for ${brief.projectName}.`,
      priority: idx < 2 ? 'High' : 'Medium',
      completed: false,
    }),
  );

  // 7. Technical Requirements (only actual supplied info)
  const stackMention = extractMatchingPhrases(
    brief.additionalInfo,
    /[^.!?]*\b(react|next|node|express|python|django|flutter|typescript|tailwind|postgres|mongo|aws|vercel|firebase|supabase)[^.!?]*/i,
  );

  const technicalRequirements: TechnicalRequirementEntry[] = [
    {
      id: 'tech-stack',
      area: 'Preferred Technology Stack',
      value: stackMention
        ? stackMention.trim()
        : 'Not specified in brief inputs.',
      status: stackMention ? 'Confirmed' : 'Not specified',
    },
    {
      id: 'tech-auth',
      area: 'Authentication',
      value: authQA.text
        ? authQA.text
        : /\b(sso|oauth|login|auth)\b/i.test(combinedBriefText)
          ? 'Authentication mentioned in brief; exact provider flow needs confirmation.'
          : 'Not specified.',
      status: authQA.text ? 'Confirmed' : 'Not specified',
    },
    {
      id: 'tech-db',
      area: 'Database Requirements',
      value: storageQA.text
        ? storageQA.text
        : /\b(postgres|mongo|sql|database|storage)\b/i.test(combinedBriefText)
          ? 'Data storage referenced in brief; exact schema and retention rules not specified.'
          : 'Not specified.',
      status: storageQA.text ? 'Confirmed' : 'Not specified',
    },
    {
      id: 'tech-integrations',
      area: 'Integrations',
      value: integrationsQA.text ? integrationsQA.text : 'Not specified.',
      status: integrationsQA.text ? 'Confirmed' : 'Not specified',
    },
    {
      id: 'tech-hosting',
      area: 'Hosting & Deployment',
      value: deploymentQA.text
        ? deploymentQA.text
        : /\b(aws|gcp|azure|vercel|docker|app store|play store)\b/i.test(
              combinedBriefText,
            )
          ? extractMatchingPhrases(
              combinedBriefText,
              /[^.!?]*\b(aws|gcp|azure|vercel|docker|app store|play store)[^.!?]*/i,
            )?.trim() ?? 'Hosting referenced in brief.'
          : 'Not specified.',
      status: deploymentQA.text ? 'Confirmed' : 'Not specified',
    },
    {
      id: 'tech-third-party',
      area: 'Third-Party Services',
      value:
        [paymentsQA.text, integrationsQA.text].filter(Boolean).join(' · ') ||
        'Not specified.',
      status:
        paymentsQA.text || integrationsQA.text ? 'Confirmed' : 'Not specified',
    },
  ];

  // 8. Project Timeline (never invent calendar dates)
  const milestoneNote = extractMatchingPhrases(
    brief.additionalInfo,
    /[^.!?]*\b(milestone|phase|launch|deadline|beta|mvp)[^.!?]*/i,
  );
  const milestones = milestoneNote
    ? [milestoneNote.trim()]
    : ['No explicit milestone dates provided by client.'];

  // 9. Risks and Open Questions
  const unresolvedRequirements = analysis.missingInformation
    .filter((m) => {
      if (m.id === 'missing-roles' && rolesQA.text) return false;
      if (m.id === 'missing-auth' && authQA.text) return false;
      if (m.id === 'missing-payments' && paymentsQA.text) return false;
      if (m.id === 'missing-security' && securityQA.text) return false;
      if (m.id === 'missing-storage' && storageQA.text) return false;
      if (m.id === 'missing-integrations' && integrationsQA.text) return false;
      if (m.id === 'missing-deployment' && deploymentQA.text) return false;
      return true;
    })
    .map((m) => `${m.title} (${m.priority} Priority)`);

  const remainingQuestions = unansweredQuestions.map((q) => q.title);

  const assumptions = analysis.unclearRequirements.map(
    (u) => `"${u.vagueTerm}" in brief — ${u.suggestedClarification}`,
  );

  // 10. Deliverables Checklist (distinguishing confirmed vs suggested)
  const deliverables: DeliverableChecklistItem[] = [
    {
      id: 'del-arch-spec',
      title: 'Technical architecture & data model sign-off',
      phase: 'Discovery & Architecture',
      priority: 'High',
      status: 'Pending',
      origin: 'Suggested Deliverable',
    },
    ...(authQA.text
      ? [
          {
            id: 'del-auth',
            title: `Implement authentication (${authQA.text})`,
            phase: 'Core Engineering' as const,
            priority: 'High' as const,
            status: 'Pending' as const,
            origin: 'Confirmed Requirement' as const,
          },
        ]
      : []),
    ...(paymentsQA.text
      ? [
          {
            id: 'del-payments',
            title: `Integrate payments (${paymentsQA.text})`,
            phase: 'Core Engineering' as const,
            priority: 'High' as const,
            status: 'Pending' as const,
            origin: 'Confirmed Requirement' as const,
          },
        ]
      : []),
    ...brief.expectedFeatures.map((feature, idx) => ({
      id: `del-feature-${idx + 1}`,
      title: `Build & test: ${feature}`,
      phase: 'Core Engineering' as const,
      priority: (idx < 2 ? 'High' : 'Medium') as 'High' | 'Medium',
      status: 'Pending' as const,
      origin: 'Confirmed Requirement' as const,
    })),
    {
      id: 'del-ui-responsive',
      title: 'Responsive UI review & accessibility check',
      phase: 'Design & UX',
      priority: 'Medium',
      status: 'Pending',
      origin: 'Suggested Deliverable',
    },
    {
      id: 'del-qa-launch',
      title: 'End-to-end QA testing & deployment readiness checklist',
      phase: 'QA & Launch',
      priority: 'High',
      status: 'Pending',
      origin: 'Suggested Deliverable',
    },
  ];

  const overviewAudience =
    audienceConfirmQA.text ||
    (extraction?.targetAudience.status === 'confirmed'
      ? extraction.targetAudience.value
      : brief.targetAudience);

  const overviewTimeline =
    deliveryDateQA.text &&
    ['Less than 1 month', '1–3 months', '3–6 months', 'More than 6 months'].includes(
      deliveryDateQA.text,
    )
      ? (deliveryDateQA.text as typeof brief.timeline)
      : brief.timeline;

  return {
    projectId: brief.id,
    generatorLabel: 'Demo Rule-Based Engine',
    aiMode: 'fallback',
    generatedAt: now,
    updatedAt: now,
    overview: {
      projectName: brief.projectName,
      category: brief.category,
      description: brief.description,
      targetAudience: overviewAudience,
      mainObjectives: brief.mainObjectives,
      timeline: overviewTimeline,
      generatedDate: formatReadableDate(now),
    },
    inScope,
    outOfScope,
    functionalRequirements,
    nonFunctionalRequirements,
    userRoles: {
      targetAudience: overviewAudience,
      roles,
    },
    features,
    technicalRequirements,
    timelineSection: {
      expectedDuration: overviewTimeline,
      milestones: deliveryDateQA.text
        ? [`Client target delivery: ${deliveryDateQA.text}`]
        : milestones,
      deadlines: deliveryDateQA.text
        ? deliveryDateQA.text
        : milestoneNote
          ? 'See milestone note above.'
          : 'Not specified — confirm target launch date with client.',
    },
    risksAndOpenQuestions: {
      risks: analysis.potentialRisks,
      unresolvedRequirements,
      remainingQuestions,
      assumptions,
    },
    deliverables,
  };
}
