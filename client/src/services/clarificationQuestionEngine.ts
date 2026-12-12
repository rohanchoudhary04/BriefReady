import type {
  AnalyzedProjectRecord,
  RequirementAnalysisResult,
  SubmittedProjectBrief,
} from '@/types/brief';
import type {
  ClarificationQuestion,
  ClarificationSession,
} from '@/types/clarification';
import type { ClientMessageExtraction } from '@/types/extraction';

function combineBriefText(brief: SubmittedProjectBrief): string {
  return [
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
}

/**
 * Rule-based demo question generator driven by Step 8/13 extraction & analysis results.
 * Designed as a clean, replaceable service prior to Gemini API integration.
 */
export function generateClarificationQuestions(
  brief: SubmittedProjectBrief,
  analysis: RequirementAnalysisResult,
  extraction?: ClientMessageExtraction,
): ClarificationQuestion[] {
  const questions: ClarificationQuestion[] = [];
  const missingIds = new Set(analysis.missingInformation.map((m) => m.id));
  const unclearIds = new Set(analysis.unclearRequirements.map((u) => u.id));
  const combinedText = `${extraction?.rawMessage ?? ''} ${combineBriefText(brief)}`;

  // 0. Extraction-specific contextual questions (Restaurant, College App, E-commerce, Budget, Timeline, Inferred Audience)
  if (extraction) {
    if (extraction.targetAudience.status === 'inferred') {
      questions.push({
        id: `${brief.id}-q-confirm-audience`,
        projectId: brief.id,
        category: 'User & Audience',
        title: `We inferred your primary audience as "${extraction.targetAudience.value}". Can you confirm who will use this product?`,
        whyItMatters:
          'Target audience was only implied in your message; confirming user personas prevents designing the wrong workflows.',
        priority: 'High',
        required: true,
        answerType: 'text',
        placeholder: 'Confirm or describe the primary user groups and any secondary admin users...',
        sourceTag: 'Inferred: Target Audience',
      });
    }

    if (extraction.timelineAndBudget.timeline.status === 'missing') {
      questions.push({
        id: `${brief.id}-q-delivery-date`,
        projectId: brief.id,
        category: 'Core Features',
        title: 'What is your expected project delivery date or target timeline?',
        whyItMatters:
          'No timeline was mentioned in the client message; delivery targets determine MVP scope and sprint phasing.',
        priority: 'High',
        required: true,
        answerType: 'single_select',
        allowCustomAnswer: true,
        sourceTag: 'Missing: Timeline',
        options: [
          { id: 'tl-1m', label: 'Less than 1 month (Urgent MVP)', value: 'Less than 1 month' },
          { id: 'tl-1-3m', label: '1–3 months', value: '1–3 months' },
          { id: 'tl-3-6m', label: '3–6 months', value: '3–6 months' },
          { id: 'tl-flex', label: 'Flexible / Not decided yet', value: 'Flexible' },
        ],
      });
    }

    if (extraction.timelineAndBudget.budget.status === 'missing') {
      questions.push({
        id: `${brief.id}-q-budget`,
        projectId: brief.id,
        category: 'Core Features',
        title: 'What is your approximate project budget range?',
        whyItMatters:
          'Budget wasn’t mentioned in the client message and guides custom build vs. third-party tool choices.',
        priority: 'Medium',
        required: false,
        answerType: 'single_select',
        allowCustomAnswer: true,
        sourceTag: 'Missing: Budget',
        options: [
          { id: 'bud-mvp', label: 'Lean MVP ($1,500 – $5,000)', value: '$1,500 – $5,000' },
          { id: 'bud-mid', label: 'Standard Build ($5,000 – $15,000)', value: '$5,000 – $15,000' },
          { id: 'bud-full', label: 'Full Platform ($15,000+)', value: '$15,000+' },
          { id: 'bud-tbd', label: 'Not yet decided', value: 'Not yet decided' },
        ],
      });
    }
  }

  // Domain-specific: Restaurant / Table Booking
  if (/\b(restaurant|menu|book tables|table booking|reservation)\b/i.test(combinedText)) {
    questions.push({
      id: `${brief.id}-q-restaurant-booking`,
      projectId: brief.id,
      category: 'Core Features',
      title: 'How should table bookings work (instant confirmation vs. staff approval, party size, and time slots)?',
      whyItMatters:
        'Defines whether a simple reservation form suffices or live table capacity & calendar availability rules are needed.',
      priority: 'High',
      required: true,
      answerType: 'multiple_choice',
      allowCustomAnswer: true,
      sourceTag: 'Domain Scope: Table Booking',
      options: [
        { id: 'res-instant', label: 'Instant booking with party size & time slots', value: 'Instant slot booking' },
        { id: 'res-approval', label: 'Request form confirmed manually by restaurant staff', value: 'Manual staff approval' },
        { id: 'res-embed', label: 'Embed existing tool (OpenTable / Resy)', value: 'Third-party widget' },
      ],
    });
    questions.push({
      id: `${brief.id}-q-restaurant-menu-admin`,
      projectId: brief.id,
      category: 'Core Features',
      title: 'Will restaurant staff need an admin panel to update menu items, prices, and specials?',
      whyItMatters:
        'Determines whether a CMS/admin dashboard is required vs. static menu pages.',
      priority: 'Medium',
      required: false,
      answerType: 'yes_no',
      allowCustomAnswer: true,
      sourceTag: 'Domain Scope: Menu Management',
    });
  }

  // Domain-specific: College / Student Portal
  if (/\b(college|student|attendance|results|grades|notices)\b/i.test(combinedText)) {
    questions.push({
      id: `${brief.id}-q-college-data-source`,
      projectId: brief.id,
      category: 'Integrations',
      title: 'Where do attendance, exam results, and notices currently live (existing college ERP/API or manual upload)?',
      whyItMatters:
        'Syncing with an existing campus database requires API integration, whereas standalone usage needs faculty upload tools.',
      priority: 'High',
      required: true,
      answerType: 'multiple_choice',
      allowCustomAnswer: true,
      sourceTag: 'Domain Scope: Academic Data',
      options: [
        { id: 'edu-erp', label: 'Integrate with existing College ERP / REST API', value: 'Existing ERP API' },
        { id: 'edu-csv', label: 'Faculty upload CSV / Excel sheets in admin portal', value: 'CSV/Admin Upload' },
        { id: 'edu-new', label: 'Build full faculty data-entry dashboard from scratch', value: 'Full Faculty Dashboard' },
      ],
    });
    questions.push({
      id: `${brief.id}-q-college-platforms`,
      projectId: brief.id,
      category: 'Performance & Deployment',
      title: 'Should the mobile app launch on both iOS and Android, and does it need offline access for notices?',
      whyItMatters:
        'Determines cross-platform mobile framework, store accounts, and local caching.',
      priority: 'Medium',
      required: true,
      answerType: 'multiple_select',
      allowCustomAnswer: true,
      sourceTag: 'Domain Scope: Mobile App',
      options: [
        { id: 'mob-android', label: 'Android (Google Play Store)', value: 'Android' },
        { id: 'mob-ios', label: 'iOS (Apple App Store)', value: 'iOS' },
        { id: 'mob-offline', label: 'Offline cache for saved notices & timetable', value: 'Offline Cache' },
      ],
    });
  }

  // Domain-specific: E-commerce Account & Inventory
  if (brief.category === 'E-commerce' || /\b(e-?commerce|cart|clothing|product listings)\b/i.test(combinedText)) {
    questions.push({
      id: `${brief.id}-q-ecom-accounts`,
      projectId: brief.id,
      category: 'Authentication & Security',
      title: 'Should customers create accounts before purchasing, or allow guest checkout?',
      whyItMatters:
        'Guest checkout lowers cart abandonment, while customer accounts enable saved addresses and order history.',
      priority: 'High',
      required: true,
      answerType: 'multiple_choice',
      allowCustomAnswer: true,
      sourceTag: 'Domain Scope: Checkout Flow',
      options: [
        { id: 'chk-both', label: 'Guest checkout + optional customer accounts', value: 'Guest + Optional Account' },
        { id: 'chk-req', label: 'Account registration required before checkout', value: 'Account Required' },
        { id: 'chk-guest', label: 'Guest checkout only', value: 'Guest Checkout Only' },
      ],
    });
    questions.push({
      id: `${brief.id}-q-ecom-inventory`,
      projectId: brief.id,
      category: 'Core Features',
      title: 'Do you need real-time inventory management (stock counts, sizes/variants, low-stock alerts)?',
      whyItMatters:
        'Variant/size SKUs and stock locking during checkout significantly impact product data modeling.',
      priority: 'High',
      required: true,
      answerType: 'yes_no',
      allowCustomAnswer: true,
      sourceTag: 'Domain Scope: Inventory',
    });
  }

  // 1. User Roles (User & Audience)
  if (missingIds.has('missing-roles')) {
    questions.push({
      id: `${brief.id}-q-roles`,
      projectId: brief.id,
      category: 'User & Audience',
      title: 'Which user roles and permission levels should the system support?',
      whyItMatters:
        'Defining user roles early prevents authorization rewrites across database tables and UI views.',
      priority: 'High',
      required: true,
      answerType: 'multiple_select',
      allowCustomAnswer: true,
      sourceTag: 'Missing: User Roles',
      options: [
        { id: 'role-enduser', label: 'Standard End User / Customer', value: 'Standard End User' },
        { id: 'role-admin', label: 'Administrator (Full Management)', value: 'Administrator' },
        { id: 'role-staff', label: 'Staff / Moderator (Limited Ops)', value: 'Staff / Moderator' },
        { id: 'role-guest', label: 'Public / Guest Visitor', value: 'Guest Visitor' },
      ],
    });
  } else if (/\b(admin|staff|manager|organizer|faculty)\b/i.test(combinedText)) {
    questions.push({
      id: `${brief.id}-q-admin-tiers`,
      projectId: brief.id,
      category: 'User & Audience',
      title: 'Should administrators have different permission levels (e.g. Super Admin vs. Editor)?',
      whyItMatters:
        'Separating operational staff from billing/security admins protects sensitive actions.',
      priority: 'Medium',
      required: false,
      answerType: 'yes_no',
      allowCustomAnswer: true,
      sourceTag: 'Role Scope Clarification',
    });
  }

  // 2. Authentication (Authentication & Security)
  if (missingIds.has('missing-auth')) {
    questions.push({
      id: `${brief.id}-q-auth`,
      projectId: brief.id,
      category: 'Authentication & Security',
      title: 'What type of user authentication should the application support?',
      whyItMatters:
        'Authentication choices impact onboarding friction, session security, and third-party provider setup.',
      priority: 'High',
      required: true,
      answerType: 'multiple_choice',
      allowCustomAnswer: true,
      sourceTag: 'Missing: Authentication',
      options: [
        { id: 'auth-email', label: 'Email & Password + Verification', value: 'Email & Password' },
        { id: 'auth-oauth', label: 'Social OAuth (Google / GitHub / Apple)', value: 'Social OAuth' },
        { id: 'auth-sso', label: 'Enterprise / Campus SSO (SAML / OIDC)', value: 'Enterprise SSO' },
        { id: 'auth-magic', label: 'Passwordless Magic Links / OTP', value: 'Passwordless OTP' },
      ],
    });
  }

  // 3. Payments (Core Features - only when commerce/billing context applies)
  if (missingIds.has('missing-payments')) {
    questions.push({
      id: `${brief.id}-q-payments`,
      projectId: brief.id,
      category: 'Core Features',
      title: 'Which payment methods should customers be able to use?',
      whyItMatters:
        'Payment gateways, currencies, and refund workflows must be accounted for in API and compliance planning.',
      priority: 'High',
      required: true,
      answerType: 'multiple_select',
      allowCustomAnswer: true,
      sourceTag: 'Missing: Payments',
      options: [
        { id: 'pay-cards', label: 'Credit & Debit Cards (Stripe)', value: 'Credit/Debit Cards' },
        { id: 'pay-wallets', label: 'Apple Pay / Google Pay', value: 'Digital Wallets' },
        { id: 'pay-upi', label: 'UPI / Local Bank Transfers', value: 'UPI / Bank Transfer' },
        { id: 'pay-subs', label: 'Recurring Subscriptions', value: 'Subscriptions' },
      ],
    });
  }

  // 4. Contextual Order / Delivery Tracking (Core Features - only if ecommerce/delivery/orders mentioned)
  if (
    brief.category === 'E-commerce' ||
    /\b(order|delivery|shipping|checkout|track)\b/i.test(combinedText)
  ) {
    questions.push({
      id: `${brief.id}-q-order-tracking`,
      projectId: brief.id,
      category: 'Core Features',
      title: 'How should customers track their orders or service status?',
      whyItMatters:
        'Clarifies whether simple milestone updates suffice or real-time status streaming is required.',
      priority: 'Medium',
      required: false,
      answerType: 'multiple_choice',
      allowCustomAnswer: true,
      sourceTag: 'Domain Scope: Orders',
      options: [
        { id: 'track-timeline', label: 'In-app step-by-step status timeline', value: 'In-app status timeline' },
        { id: 'track-email', label: 'Email / SMS milestone notifications', value: 'Email/SMS milestones' },
        { id: 'track-gps', label: 'Real-time live map / courier tracking', value: 'Live GPS tracking' },
        { id: 'track-none', label: 'Not needed for initial launch', value: 'Not needed for MVP' },
      ],
    });
  }

  // 5. Core feature depth or AI automation detail
  if (missingIds.has('missing-core-depth')) {
    questions.push({
      id: `${brief.id}-q-core-flows`,
      projectId: brief.id,
      category: 'Core Features',
      title: 'What are the top 2–3 step-by-step user flows required for MVP launch?',
      whyItMatters:
        'Only minimal features were provided; concrete user journeys prevent hidden scope gaps.',
      priority: 'High',
      required: true,
      answerType: 'text',
      placeholder: 'e.g. 1) User signs up and creates a profile, 2) Submits a request, 3) Admin approves and sends invoice...',
      sourceTag: 'Missing: Core Functionality',
    });
  }

  if (unclearIds.has('vague-ai')) {
    questions.push({
      id: `${brief.id}-q-automation-behavior`,
      projectId: brief.id,
      category: 'Core Features',
      title: 'What exact behavior should the automated or AI-powered features perform?',
      whyItMatters:
        'Defines inputs, expected outputs, and human review fallbacks when automation is uncertain.',
      priority: 'High',
      required: true,
      answerType: 'text',
      placeholder: 'Specify what triggers automation, what output is generated, and how users edit or approve it...',
      sourceTag: 'Unclear: Smart / Automated',
    });
  }

  // 6. Security Measures (Authentication & Security)
  if (missingIds.has('missing-security')) {
    questions.push({
      id: `${brief.id}-q-security`,
      projectId: brief.id,
      category: 'Authentication & Security',
      title: 'What security and compliance measures should be implemented?',
      whyItMatters:
        'Protecting user records and preventing abuse requires upfront middleware and storage controls.',
      priority: 'High',
      required: true,
      answerType: 'multiple_select',
      allowCustomAnswer: true,
      sourceTag: 'Missing: Security',
      options: [
        { id: 'sec-2fa', label: 'Two-Factor Authentication (2FA)', value: '2FA' },
        { id: 'sec-rbac', label: 'Role-Based Access Control (RBAC)', value: 'RBAC' },
        { id: 'sec-gdpr', label: 'GDPR Data Export & Deletion Controls', value: 'GDPR Compliance' },
        { id: 'sec-audit', label: 'Admin Action Audit Logs', value: 'Audit Logs' },
      ],
    });
  }

  // 7. Integrations & Notifications (Integrations)
  if (
    missingIds.has('missing-integrations') ||
    /\b(notification|alert|remind|email|sms)\b/i.test(combinedText)
  ) {
    questions.push({
      id: `${brief.id}-q-notifications-integrations`,
      projectId: brief.id,
      category: 'Integrations',
      title: 'Should the application integrate with external notification or third-party services?',
      whyItMatters:
        'External APIs require credentials, webhook handling, and fallback queues.',
      priority: 'Medium',
      required: false,
      answerType: 'multiple_select',
      allowCustomAnswer: true,
      sourceTag: 'Missing: Integrations',
      options: [
        { id: 'int-email', label: 'Transactional Email (Resend / SendGrid)', value: 'Transactional Email' },
        { id: 'int-sms', label: 'SMS / WhatsApp Alerts (Twilio)', value: 'SMS Alerts' },
        { id: 'int-push', label: 'Web / Mobile Push Notifications', value: 'Push Notifications' },
        { id: 'int-analytics', label: 'Product Analytics & Error Monitoring', value: 'Analytics & Monitoring' },
      ],
    });
  }

  // 8. Design & Experience (only if UX/UI vague terms flagged)
  if (unclearIds.has('vague-easy') || unclearIds.has('vague-user-friendly')) {
    questions.push({
      id: `${brief.id}-q-ux-priority`,
      projectId: brief.id,
      category: 'Design & Experience',
      title: 'What UX priority matters most to make the interface intuitive for your users?',
      whyItMatters:
        'Turns subjective "easy to use" feedback into concrete interface and onboarding decisions.',
      priority: 'Medium',
      required: false,
      answerType: 'multiple_choice',
      allowCustomAnswer: true,
      sourceTag: 'Unclear: Easy to use / User-friendly',
      options: [
        { id: 'ux-mobile', label: 'Mobile-first responsive layout', value: 'Mobile-first UX' },
        { id: 'ux-onboarding', label: 'Guided first-time onboarding & templates', value: 'Guided onboarding' },
        { id: 'ux-a11y', label: 'WCAG AA accessibility & keyboard support', value: 'Accessibility compliance' },
        { id: 'ux-dense', label: 'Fast keyboard-driven dashboard for power users', value: 'Power-user workflow' },
      ],
    });
  }

  if (unclearIds.has('vague-modern')) {
    questions.push({
      id: `${brief.id}-q-brand-design`,
      projectId: brief.id,
      category: 'Design & Experience',
      title: 'Do you have existing brand guidelines, theme preferences, or reference products?',
      whyItMatters:
        'Prevents visual redesign loops by aligning on typography, color palette, and UI density upfront.',
      priority: 'Low',
      required: false,
      answerType: 'text',
      placeholder: 'e.g. Clean light SaaS dashboard similar to Linear/Stripe, indigo accent color, no dark mode needed for MVP...',
      sourceTag: 'Unclear: Modern design',
    });
  }

  // 9. Performance & Deployment
  if (missingIds.has('missing-storage')) {
    questions.push({
      id: `${brief.id}-q-storage`,
      projectId: brief.id,
      category: 'Performance & Deployment',
      title: 'What data storage and file upload needs does the project have?',
      whyItMatters:
        'Clarifies relational vs. document database choice and media object storage needs.',
      priority: 'Medium',
      required: false,
      answerType: 'single_select',
      allowCustomAnswer: true,
      sourceTag: 'Missing: Data Storage',
      options: [
        { id: 'db-sql', label: 'Structured relational data (PostgreSQL)', value: 'PostgreSQL' },
        { id: 'db-mongo', label: 'Flexible document storage (MongoDB)', value: 'MongoDB' },
        { id: 'db-media', label: 'Database + Cloud File/Image Storage (S3)', value: 'Database + Object Storage' },
        { id: 'db-unsure', label: 'Not decided — recommend best fit', value: 'Recommend best fit' },
      ],
    });
  }

  if (missingIds.has('missing-performance') || unclearIds.has('vague-fast')) {
    questions.push({
      id: `${brief.id}-q-realtime-perf`,
      projectId: brief.id,
      category: 'Performance & Deployment',
      title: 'Do users need real-time live updates without refreshing the page?',
      whyItMatters:
        'Real-time updates require WebSockets or SSE infrastructure compared to standard request/response.',
      priority: 'Medium',
      required: false,
      answerType: 'yes_no',
      allowCustomAnswer: true,
      sourceTag: unclearIds.has('vague-fast')
        ? 'Unclear: Fast performance'
        : 'Missing: Performance Targets',
    });
  }

  if (unclearIds.has('vague-scalable')) {
    questions.push({
      id: `${brief.id}-q-scale`,
      projectId: brief.id,
      category: 'Performance & Deployment',
      title: 'What initial user scale do you expect in the first 6–12 months?',
      whyItMatters:
        'Avoids over-engineering infrastructure when a lean, reliable architecture is sufficient for launch.',
      priority: 'Medium',
      required: false,
      answerType: 'single_select',
      allowCustomAnswer: true,
      sourceTag: 'Unclear: Scalable application',
      options: [
        { id: 'scale-1k', label: 'Under 1,000 monthly active users (MVP)', value: 'Under 1,000 MAU' },
        { id: 'scale-25k', label: '1,000 – 25,000 monthly active users', value: '1,000 – 25,000 MAU' },
        { id: 'scale-250k', label: '25,000 – 250,000 monthly active users', value: '25,000 – 250,000 MAU' },
        { id: 'scale-ent', label: '250,000+ users or high concurrency', value: '250,000+ MAU' },
      ],
    });
  }

  if (missingIds.has('missing-deployment')) {
    questions.push({
      id: `${brief.id}-q-deployment`,
      projectId: brief.id,
      category: 'Performance & Deployment',
      title: 'Where do you plan to host or distribute the finished application?',
      whyItMatters:
        'Hosting targets and mobile store approvals directly affect release checklists and timelines.',
      priority: 'Low',
      required: false,
      answerType: 'multiple_choice',
      allowCustomAnswer: true,
      sourceTag: 'Missing: Deployment',
      options: [
        { id: 'dep-managed', label: 'Managed Cloud (Vercel / Render / Railway)', value: 'Managed Cloud' },
        { id: 'dep-containers', label: 'AWS / GCP / Azure Containers', value: 'Cloud Containers' },
        { id: 'dep-stores', label: 'Apple App Store & Google Play Store', value: 'Mobile App Stores' },
        { id: 'dep-undecided', label: 'Recommend deployment setup', value: 'Recommend setup' },
      ],
    });
  }

  // Fallback safeguard if a brief was super detailed and triggered almost no gaps
  if (questions.length === 0) {
    questions.push({
      id: `${brief.id}-q-mvp-scope`,
      projectId: brief.id,
      category: 'Core Features',
      title: 'Are there any out-of-scope features we should explicitly exclude from v1?',
      whyItMatters:
        'Documenting explicit exclusions protects the timeline and prevents scope creep.',
      priority: 'Low',
      required: false,
      answerType: 'text',
      placeholder: 'List any Phase 2 features or non-goals for the initial release...',
      sourceTag: 'Scope Boundary Check',
    });
  }

  return questions;
}

export function createClarificationSession(
  record: AnalyzedProjectRecord,
): ClarificationSession {
  const now = new Date().toISOString();
  return {
    projectId: record.brief.id,
    engineLabel: 'Demo Rule-Based Engine',
    aiMode: 'fallback',
    generatedAt: now,
    updatedAt: now,
    questions: generateClarificationQuestions(
      record.brief,
      record.analysis,
      record.extraction,
    ),
    answers: {},
  };
}
