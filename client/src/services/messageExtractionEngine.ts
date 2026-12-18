import type {
  ProjectCategory,
  ProjectTimeline,
  RequirementAnalysisResult,
  SubmittedProjectBrief,
} from '@/types/brief';
import type {
  ClientMessageExtraction,
  ExtractedField,
  ExtractedRequirementItem,
} from '@/types/extraction';
import { verifyExactSourceQuote } from '@/lib/evidenceUtils';
import { calculateWeightedCompleteness } from './completenessScoringService';
import { analyzeProjectBrief } from './requirementAnalysisEngine';

function findQuote(text: string, regex: RegExp): string | undefined {
  const sentences = text
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const match = sentences.find((s) => regex.test(s));
  if (match) return verifyExactSourceQuote(text, match);
  const direct = text.match(regex);
  return direct ? verifyExactSourceQuote(text, direct[0]) : undefined;
}

function detectCategory(text: string, rawProjectName?: string): ExtractedField {
  const full = `${rawProjectName ?? ''} ${text}`;
  if (/\b(e-?commerce|online store|shop|cart|product listings|clothing business)\b/i.test(full)) {
    return {
      id: 'ext-category',
      label: 'Project Category',
      value: 'E-commerce',
      status: 'confirmed',
      confidence: 'High',
      sourceQuote: findQuote(text, /\b(e-?commerce|online store|shop|cart|product listings|clothing)\b/i),
    };
  }
  if (/\b(mobile app|ios|android|flutter|react native)\b/i.test(full)) {
    return {
      id: 'ext-category',
      label: 'Project Category',
      value: 'Mobile Application',
      status: 'confirmed',
      confidence: 'High',
      sourceQuote: findQuote(text, /\b(mobile app|ios|android|flutter|react native)\b/i),
    };
  }
  if (/\b(ai|machine learning|llm|gemini|chatbot|recommendation engine)\b/i.test(full)) {
    return {
      id: 'ext-category',
      label: 'Project Category',
      value: 'AI / Machine Learning',
      status: 'confirmed',
      confidence: 'High',
      sourceQuote: findQuote(text, /\b(ai|machine learning|llm|gemini|chatbot)\b/i),
    };
  }
  if (/\b(saas|subscription platform|multi-tenant)\b/i.test(full)) {
    return {
      id: 'ext-category',
      label: 'Project Category',
      value: 'SaaS Platform',
      status: 'confirmed',
      confidence: 'High',
      sourceQuote: findQuote(text, /\b(saas|subscription|multi-tenant)\b/i),
    };
  }
  if (/\b(website|web app|portal|dashboard|platform|site)\b/i.test(full)) {
    return {
      id: 'ext-category',
      label: 'Project Category',
      value: 'Web Application',
      status: /\b(website|web app|portal)\b/i.test(full) ? 'confirmed' : 'inferred',
      confidence: /\b(website|web app|portal)\b/i.test(full) ? 'High' : 'Medium',
      sourceQuote: findQuote(text, /\b(website|web app|portal|dashboard|platform|site)\b/i),
    };
  }
  return {
    id: 'ext-category',
    label: 'Project Category',
    value: 'Web Application',
    status: 'inferred',
    confidence: 'Low',
  };
}

function detectProjectName(
  text: string,
  optionalName: string | undefined,
  categoryValue: string,
): ExtractedField {
  const cleanOptional = optionalName?.trim();
  if (cleanOptional) {
    return {
      id: 'ext-name',
      label: 'Project Name',
      value: cleanOptional,
      status: 'confirmed',
      confidence: 'High',
      sourceQuote: 'Provided in optional project name field',
    };
  }

  const namedMatch = text.match(/(?:called|named|for)\s+["']?([A-Z][A-Za-z0-9&\s]{2,32})["']?/);
  if (namedMatch?.[1]) {
    return {
      id: 'ext-name',
      label: 'Project Name',
      value: namedMatch[1].trim(),
      status: 'confirmed',
      confidence: 'Medium',
      sourceQuote: namedMatch[0],
    };
  }

  if (/\brestaurant\b/i.test(text)) {
    return {
      id: 'ext-name',
      label: 'Project Name',
      value: 'Restaurant Menu & Table Booking Website',
      status: 'inferred',
      confidence: 'Medium',
      sourceQuote: findQuote(text, /\brestaurant\b/i),
    };
  }
  if (/\bcollege|student\b/i.test(text)) {
    return {
      id: 'ext-name',
      label: 'Project Name',
      value: 'College Student Portal App',
      status: 'inferred',
      confidence: 'Medium',
      sourceQuote: findQuote(text, /\b(college|student)\b/i),
    };
  }
  if (/\bclothing|e-?commerce\b/i.test(text)) {
    return {
      id: 'ext-name',
      label: 'Project Name',
      value: 'Online Storefront & Checkout Platform',
      status: 'inferred',
      confidence: 'Medium',
      sourceQuote: findQuote(text, /\b(clothing|e-?commerce)\b/i),
    };
  }
  if (/\bbusiness website\b/i.test(text)) {
    return {
      id: 'ext-name',
      label: 'Project Name',
      value: 'Business Website',
      status: 'inferred',
      confidence: 'Medium',
      sourceQuote: findQuote(text, /\bbusiness website\b/i),
    };
  }

  return {
    id: 'ext-name',
    label: 'Project Name',
    value: `Untitled ${categoryValue}`,
    status: 'inferred',
    confidence: 'Low',
  };
}

function detectTargetAudience(text: string): ExtractedField {
  const explicitMatch = text.match(
    /\b(customers|shoppers|college students|students|users|patients|clients|visitors|employees|restaurants|faculty|admins)\b/i,
  );
  if (explicitMatch) {
    const quote = findQuote(text, new RegExp(explicitMatch[0], 'i'));
    const multi: string[] = [];
    if (/\bcollege students|students\b/i.test(text)) multi.push('College students');
    if (/\bcustomers|shoppers\b/i.test(text)) multi.push('Customers / shoppers');
    if (/\badmins|staff|managers\b/i.test(text)) multi.push('Staff / administrators');
    const value =
      multi.length > 0
        ? multi.join(', ')
        : explicitMatch[0].charAt(0).toUpperCase() + explicitMatch[0].slice(1);

    return {
      id: 'ext-audience',
      label: 'Target Audience',
      value,
      status: 'confirmed',
      confidence: 'High',
      sourceQuote: quote,
    };
  }

  if (/\bbusiness\b/i.test(text)) {
    return {
      id: 'ext-audience',
      label: 'Target Audience',
      value: 'Prospective business clients and website visitors (implied)',
      status: 'inferred',
      confidence: 'Low',
      sourceQuote: findQuote(text, /\bbusiness\b/i),
    };
  }

  if (/\be-?commerce\b/i.test(text)) {
    return {
      id: 'ext-audience',
      label: 'Target Audience',
      value: 'Online shoppers & store administrators (implied)',
      status: 'inferred',
      confidence: 'Medium',
      sourceQuote: findQuote(text, /\be-?commerce\b/i),
    };
  }

  return {
    id: 'ext-audience',
    label: 'Target Audience',
    value: 'Not specified',
    status: 'missing',
    confidence: 'Low',
  };
}

function detectTimeline(text: string): ExtractedField {
  const quote = findQuote(
    text,
    /\b(\d+|one|two|three|four|six)\s+(week|weeks|month|months|day|days)\b|\bnext month\b|\bdeadline\b|\bby\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|q[1-4])\b/i,
  );
  if (quote) {
    return {
      id: 'ext-timeline',
      label: 'Timeline & Deadlines',
      value: quote,
      status: 'confirmed',
      confidence: 'High',
      sourceQuote: quote,
    };
  }
  return {
    id: 'ext-timeline',
    label: 'Timeline & Deadlines',
    value: 'Not specified',
    status: 'missing',
    confidence: 'Low',
  };
}

function detectBudget(text: string): ExtractedField {
  const match = text.match(
    /(\$[\d,]+(?:\s*[-–]\s*\$?[\d,]+)?k?|\b\d+k\b|\bbudget\s+(?:is|of|around)\s+[^.!?\n]+)/i,
  );
  if (match) {
    return {
      id: 'ext-budget',
      label: 'Budget',
      value: match[0].trim(),
      status: 'confirmed',
      confidence: 'High',
      sourceQuote: findQuote(text, /\$|\bbudget\b/i),
    };
  }
  return {
    id: 'ext-budget',
    label: 'Budget',
    value: 'Not specified',
    status: 'missing',
    confidence: 'Low',
  };
}

function extractFeaturesAndRequirements(
  text: string,
): ExtractedRequirementItem[] {
  const items: ExtractedRequirementItem[] = [];
  const seen = new Set<string>();

  const addItem = (
    title: string,
    description: string,
    status: ExtractedRequirementItem['status'],
    confidence: ExtractedRequirementItem['confidence'],
    kind: ExtractedRequirementItem['kind'],
    sourceRegex: RegExp,
  ) => {
    const key = title.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    items.push({
      id: `ext-req-${items.length + 1}`,
      title,
      description,
      status,
      confidence,
      kind,
      sourceQuote: findQuote(text, sourceRegex),
    });
  };

  const domainPatterns: Array<{
    regex: RegExp;
    title: string;
    description: string;
    kind: 'functional' | 'feature';
  }> = [
    {
      regex: /\b(see the menu|view menu|menu|menus)\b/i,
      title: 'Digital Menu Display',
      description: 'Allow visitors to browse restaurant menu items and details.',
      kind: 'feature',
    },
    {
      regex: /\b(book tables|table booking|reserve|reservation)\b/i,
      title: 'Table Reservation System',
      description: 'Enable customers to book restaurant tables online.',
      kind: 'functional',
    },
    {
      regex: /\b(view attendance|attendance)\b/i,
      title: 'Student Attendance Tracking View',
      description: 'Allow students to check their course attendance records.',
      kind: 'feature',
    },
    {
      regex: /\b(results|grades|marks)\b/i,
      title: 'Academic Results / Grades View',
      description: 'Display exam results and grade summaries to students.',
      kind: 'feature',
    },
    {
      regex: /\b(notices|announcements)\b/i,
      title: 'Campus Notices Feed',
      description: 'Publish and display official notices and updates.',
      kind: 'feature',
    },
    {
      regex: /\b(product listings|catalog|products)\b/i,
      title: 'Product Listings & Catalog',
      description: 'Browse and view products available for purchase.',
      kind: 'feature',
    },
    {
      regex: /\b(shopping cart|cart)\b/i,
      title: 'Shopping Cart',
      description: 'Allow shoppers to add, review, and update selected items.',
      kind: 'functional',
    },
    {
      regex: /\b(online payments?|payments?|checkout|stripe|pay)\b/i,
      title: 'Online Payment Processing',
      description: 'Accept online payments during checkout.',
      kind: 'functional',
    },
    {
      regex: /\b(order tracking|track orders?)\b/i,
      title: 'Order Tracking',
      description: 'Allow customers to follow order status after purchase.',
      kind: 'feature',
    },
    {
      regex: /\b(notifications?|alerts?|reminders?)\b/i,
      title: 'Notifications & Alerts',
      description: 'Send timely notifications or reminders to users.',
      kind: 'functional',
    },
    {
      regex: /\b(upload|files?|documents?)\b/i,
      title: 'File / Document Uploads',
      description: 'Support user file uploads and management.',
      kind: 'functional',
    },
  ];

  for (const rule of domainPatterns) {
    if (rule.regex.test(text)) {
      addItem(
        rule.title,
        rule.description,
        'confirmed',
        'High',
        rule.kind,
        rule.regex,
      );
    }
  }

  // Flag vague/unclear quality statements as unclear requirements
  if (/\bmodern\b/i.test(text)) {
    addItem(
      'Modern Design Style',
      'Client requested a "modern" interface without specific visual guidelines.',
      'unclear',
      'Medium',
      'feature',
      /\bmodern\b/i,
    );
  }
  if (/\bfast\b/i.test(text)) {
    addItem(
      'Fast Performance',
      'Client asked for "fast" performance without defining latency or load targets.',
      'unclear',
      'Medium',
      'functional',
      /\bfast\b/i,
    );
  }
  if (/\buser[- ]friendly\b|\beasy to use\b/i.test(text)) {
    addItem(
      'User-Friendly Experience',
      'Subjective usability goal requiring clear onboarding or accessibility criteria.',
      'unclear',
      'Medium',
      'feature',
      /\buser[- ]friendly\b|\beasy to use\b/i,
    );
  }

  // Fallback sentence extraction if none of the known phrases matched
  if (items.length === 0) {
    items.push({
      id: 'ext-req-fallback',
      title: 'Core Website / Application Scope',
      description: text.trim().slice(0, 180),
      status: 'unclear',
      confidence: 'Low',
      kind: 'feature',
      sourceQuote: text.trim().slice(0, 140),
    });
  }

  return items;
}

function detectFieldByKeywords(
  id: string,
  label: string,
  text: string,
  regex: RegExp,
  missingText = 'Not specified',
): ExtractedField {
  const quote = findQuote(text, regex);
  if (quote) {
    return {
      id,
      label,
      value: quote,
      status: 'confirmed',
      confidence: 'High',
      sourceQuote: quote,
    };
  }
  return {
    id,
    label,
    value: missingText,
    status: 'missing',
    confidence: 'Low',
  };
}

/**
 * Deterministic rule-based extractor converting any raw client message
 * (email, chat note, or detailed prompt) into structured ClientMessageExtraction.
 */
export function extractClientMessageRuleBased(
  rawMessage: string,
  optionalProjectName?: string,
  existingProjectId?: string,
): ClientMessageExtraction {
  const projectId = existingProjectId ?? `brief-${Date.now()}`;
  const cleanMessage = rawMessage.trim();
  const categoryField = detectCategory(cleanMessage, optionalProjectName);
  const nameField = detectProjectName(
    cleanMessage,
    optionalProjectName,
    categoryField.value,
  );
  const audienceField = detectTargetAudience(cleanMessage);
  const timelineField = detectTimeline(cleanMessage);
  const budgetField = detectBudget(cleanMessage);
  const features = extractFeaturesAndRequirements(cleanMessage);

  const objectiveQuote = findQuote(
    cleanMessage,
    /\b(need|want|build|goal|objective|allow|help|so that)\b/i,
  );

  const rolesField = detectFieldByKeywords(
    'ext-roles',
    'User Roles',
    cleanMessage,
    /\b(admin|staff|manager|organizer|teacher|faculty|courier|vendor|role)\b/i,
  );
  if (rolesField.status === 'missing' && /\b(students|customers|shoppers)\b/i.test(cleanMessage)) {
    rolesField.value =
      'Primary end-user role implied; admin/management roles not specified';
    rolesField.status = 'inferred';
    rolesField.confidence = 'Low';
  }

  const securityPerfQuote = findQuote(
    cleanMessage,
    /\b(fast|secure|ssl|https|gdpr|hipaa|2fa|auth|login|scalable)\b/i,
  );
  const securityField: ExtractedField = securityPerfQuote
    ? {
        id: 'ext-sec-perf',
        label: 'Security & Performance',
        value: securityPerfQuote,
        status: /\b(fast|secure|scalable)\b/i.test(securityPerfQuote)
          ? 'unclear'
          : 'confirmed',
        confidence: /\b(fast|secure|scalable)\b/i.test(securityPerfQuote)
          ? 'Medium'
          : 'High',
        sourceQuote: securityPerfQuote,
      }
    : {
        id: 'ext-sec-perf',
        label: 'Security & Performance',
        value: 'Not specified',
        status: 'missing',
        confidence: 'Low',
      };

  const designQuote = findQuote(
    cleanMessage,
    /\b(modern|clean|minimal|brand|dark mode|light mode|user[- ]friendly|design|responsive)\b/i,
  );
  const designField: ExtractedField = designQuote
    ? {
        id: 'ext-design',
        label: 'Design Preferences',
        value: designQuote,
        status: /\b(modern|user[- ]friendly|clean)\b/i.test(designQuote)
          ? 'unclear'
          : 'confirmed',
        confidence: 'Medium',
        sourceQuote: designQuote,
      }
    : {
        id: 'ext-design',
        label: 'Design Preferences',
        value: 'Not specified',
        status: 'missing',
        confidence: 'Low',
      };

  return {
    projectId,
    rawMessage: cleanMessage,
    optionalProjectName: optionalProjectName?.trim() || undefined,
    engineLabel: 'Demo Rule-Based Engine',
    aiMode: 'fallback',
    extractedAt: new Date().toISOString(),
    overview: {
      projectName: nameField,
      projectCategory: categoryField,
      projectDescription: {
        id: 'ext-desc',
        label: 'Project Description',
        value: cleanMessage,
        status: cleanMessage.length >= 25 ? 'confirmed' : 'unclear',
        confidence: cleanMessage.length >= 25 ? 'High' : 'Low',
        sourceQuote: cleanMessage.slice(0, 140),
      },
    },
    objectives: objectiveQuote
      ? {
          id: 'ext-objectives',
          label: "Client's Main Objectives",
          value: objectiveQuote,
          status: 'inferred',
          confidence: 'Medium',
          sourceQuote: objectiveQuote,
        }
      : {
          id: 'ext-objectives',
          label: "Client's Main Objectives",
          value: 'Not explicitly stated — inferred from message context',
          status: 'missing',
          confidence: 'Low',
        },
    targetAudience: audienceField,
    featuresAndRequirements: features,
    timelineAndBudget: {
      timeline: timelineField,
      budget: budgetField,
    },
    technicalPreferences: {
      technologies: detectFieldByKeywords(
        'ext-tech',
        'Preferred Technologies',
        cleanMessage,
        /\b(react|next|node|express|python|django|flutter|vue|postgres|mongo|firebase|supabase|wordpress|shopify)\b/i,
      ),
      integrations: detectFieldByKeywords(
        'ext-integrations',
        'Integrations',
        cleanMessage,
        /\b(stripe|paypal|razorpay|twilio|sendgrid|google maps|sso|oauth|api|erp|lms)\b/i,
      ),
      userRoles: rolesField,
      securityAndPerformance: securityField,
    },
    designPreferences: designField,
    constraints: detectFieldByKeywords(
      'ext-constraints',
      'Constraints & Special Instructions',
      cleanMessage,
      /\b(must|constraint|compliance|gdpr|hipaa|budget|only|cannot|no\s+\w+|offline)\b/i,
    ),
  };
}

function mapCategory(value: string): ProjectCategory {
  const valid: ProjectCategory[] = [
    'Web Application',
    'Mobile Application',
    'AI / Machine Learning',
    'E-commerce',
    'SaaS Platform',
    'Other',
  ];
  const found = valid.find(
    (c) => c.toLowerCase() === value.trim().toLowerCase(),
  );
  return found ?? 'Web Application';
}

function mapTimeline(field: ExtractedField): ProjectTimeline {
  if (field.status === 'missing') return 'Not decided';
  const v = field.value.toLowerCase();
  if (/\b(1|2|3|4)\s*week|less than 1 month\b/i.test(v)) {
    return 'Less than 1 month';
  }
  if (/\b(1|2|3|one|two|three)\s*month/i.test(v)) {
    return '1–3 months';
  }
  if (/\b(4|5|6|four|five|six)\s*month/i.test(v)) {
    return '3–6 months';
  }
  if (/\bmore than 6|year\b/i.test(v)) {
    return 'More than 6 months';
  }
  return 'Not decided';
}

/**
 * Converts a (possibly user-edited) ClientMessageExtraction into SubmittedProjectBrief
 * and RequirementAnalysisResult WITHOUT ever presenting AI inferences as confirmed facts.
 */
export function buildBriefAndAnalysisFromExtraction(
  extraction: ClientMessageExtraction,
): {
  brief: SubmittedProjectBrief;
  analysis: RequirementAnalysisResult;
} {
  const confirmedFeatures = extraction.featuresAndRequirements
    .filter((item) => item.status === 'confirmed')
    .map((item) => item.title);

  // Never silently promote inferred or unclear features into confirmed expectedFeatures
  const strictExpectedFeatures = confirmedFeatures;

  const additionalParts: string[] = [];
  if (extraction.timelineAndBudget.budget.status === 'confirmed') {
    additionalParts.push(`Budget: ${extraction.timelineAndBudget.budget.value}`);
  }
  if (extraction.technicalPreferences.technologies.status === 'confirmed') {
    additionalParts.push(
      `Tech Stack: ${extraction.technicalPreferences.technologies.value}`,
    );
  }
  if (extraction.technicalPreferences.integrations.status === 'confirmed') {
    additionalParts.push(
      `Integrations: ${extraction.technicalPreferences.integrations.value}`,
    );
  }
  if (extraction.constraints.status === 'confirmed') {
    additionalParts.push(`Constraints: ${extraction.constraints.value}`);
  }

  const brief: SubmittedProjectBrief = {
    id: extraction.projectId,
    projectName: extraction.overview.projectName.value || 'Untitled Project',
    category: mapCategory(extraction.overview.projectCategory.value),
    description:
      extraction.overview.projectDescription.value || extraction.rawMessage,
    targetAudience:
      extraction.targetAudience.status === 'confirmed'
        ? extraction.targetAudience.value
        : extraction.targetAudience.status === 'inferred'
          ? `${extraction.targetAudience.value} (AI-inferred — needs confirmation)`
          : 'Not specified by client',
    mainObjectives:
      extraction.objectives.status === 'missing'
        ? 'Not explicitly specified in client message'
        : extraction.objectives.value,
    expectedFeatures: strictExpectedFeatures,
    timeline: mapTimeline(extraction.timelineAndBudget.timeline),
    additionalInfo: additionalParts.join(' · '),
    submittedAt: extraction.extractedAt,
  };

  // Run base analysis then enforce strict Confirmed vs Inferred separation
  const baseAnalysis = analyzeProjectBrief(brief);

  // Build confirmed requirements strictly from status === 'confirmed' items
  // with verbatim sourceQuote verification against rawMessage!
  const strictConfirmed = [
    ...(extraction.overview.projectName.status === 'confirmed'
      ? [
          {
            id: 'conf-msg-name',
            title: `Project: ${extraction.overview.projectName.value}`,
            description: `Directly provided project title (${extraction.overview.projectCategory.value}).`,
            source: 'Client Message',
            sourceQuote: verifyExactSourceQuote(
              extraction.rawMessage,
              extraction.overview.projectName.sourceQuote,
            ),
          },
        ]
      : []),
    ...(extraction.targetAudience.status === 'confirmed'
      ? [
          {
            id: 'conf-msg-audience',
            title: 'Confirmed Target Audience',
            description: extraction.targetAudience.value,
            source: 'Client Message',
            sourceQuote: verifyExactSourceQuote(
              extraction.rawMessage,
              extraction.targetAudience.sourceQuote,
            ),
          },
        ]
      : []),
    ...(extraction.timelineAndBudget.timeline.status === 'confirmed'
      ? [
          {
            id: 'conf-msg-timeline',
            title: `Confirmed Timeline: ${extraction.timelineAndBudget.timeline.value}`,
            description: 'Delivery timeframe explicitly stated in client message.',
            source: 'Client Message',
            sourceQuote: verifyExactSourceQuote(
              extraction.rawMessage,
              extraction.timelineAndBudget.timeline.sourceQuote,
            ),
          },
        ]
      : []),
    ...(extraction.timelineAndBudget.budget.status === 'confirmed'
      ? [
          {
            id: 'conf-msg-budget',
            title: `Confirmed Budget: ${extraction.timelineAndBudget.budget.value}`,
            description: 'Budget constraint stated in client message.',
            source: 'Client Message',
            sourceQuote: verifyExactSourceQuote(
              extraction.rawMessage,
              extraction.timelineAndBudget.budget.sourceQuote,
            ),
          },
        ]
      : []),
    ...extraction.featuresAndRequirements
      .filter((item) => item.status === 'confirmed')
      .map((item) => {
        const verifiedQuote = verifyExactSourceQuote(
          extraction.rawMessage,
          item.sourceQuote,
        );
        return {
          id: `conf-ext-${item.id}`,
          title: item.title,
          description: item.description,
          source: 'Client Message',
          sourceQuote: verifiedQuote,
        };
      }),
  ];

  // Collect inferred fields explicitly into importantAssumptions (never confirmed!)
  const inferredNotes: string[] = [];
  const maybeFields: ExtractedField[] = [
    extraction.overview.projectName,
    extraction.overview.projectCategory,
    extraction.objectives,
    extraction.targetAudience,
    extraction.technicalPreferences.userRoles,
  ];
  for (const f of maybeFields) {
    if (f.status === 'inferred') {
      inferredNotes.push(
        `AI-Inferred ${f.label}: "${f.value}" — requires client confirmation.`,
      );
    }
  }
  for (const item of extraction.featuresAndRequirements) {
    if (item.status === 'inferred') {
      inferredNotes.push(
        `AI-Inferred Requirement: "${item.title}" — confirm with client before scoping.`,
      );
    }
  }

  // Merge unclear items from extraction
  const unclearFromExtraction = extraction.featuresAndRequirements
    .filter((item) => item.status === 'unclear')
    .map((item) => {
      const verifiedQuote = verifyExactSourceQuote(
        extraction.rawMessage,
        item.sourceQuote ?? item.description,
      );
      return {
        id: `unclear-ext-${item.id}`,
        vagueTerm: item.title,
        originalStatement: verifiedQuote ?? item.description,
        whyItIsUnclear: item.description,
        suggestedClarification:
          'Convert into measurable acceptance criteria with the client.',
        sourceQuote: verifiedQuote,
      };
    });

  const mergedUnclear = [...unclearFromExtraction];
  for (const u of baseAnalysis.unclearRequirements) {
    if (
      !mergedUnclear.some((existing) =>
        existing.vagueTerm.toLowerCase().includes(u.vagueTerm.split(' ')[0].toLowerCase()),
      )
    ) {
      mergedUnclear.push({
        ...u,
        sourceQuote: verifyExactSourceQuote(
          extraction.rawMessage,
          u.sourceQuote ?? u.originalStatement,
        ),
      });
    }
  }

  // Ensure missing budget & missing timeline surface clearly (no duplicate missing-timeline)
  const missingInfo = [...baseAnalysis.missingInformation];
  if (
    extraction.timelineAndBudget.budget.status === 'missing' &&
    !missingInfo.some((m) => m.id === 'missing-budget')
  ) {
    missingInfo.push({
      id: 'missing-budget',
      area: 'Budget',
      title: 'Approximate Project Budget',
      whyItMatters:
        'Knowing budget range helps recommend realistic build vs. buy options and MVP scope.',
      priority: 'Low',
    });
  }
  if (
    extraction.targetAudience.status !== 'confirmed' &&
    !missingInfo.some((m) => m.id === 'missing-audience')
  ) {
    missingInfo.push({
      id: 'missing-audience',
      area: 'Target Audience',
      title: 'Confirmed Target Audience & User Personas',
      whyItMatters:
        extraction.targetAudience.status === 'inferred'
          ? 'Target audience was only implied and needs client confirmation.'
          : 'No target users were specified in the client message.',
      priority: 'High',
    });
  }

  const { totalScore: completenessScore, breakdown: categoryBreakdown } =
    calculateWeightedCompleteness({
      brief,
      confirmed: strictConfirmed,
      missing: missingInfo,
      unclear: mergedUnclear,
      extraction,
    });

  return {
    brief,
    analysis: {
      ...baseAnalysis,
      projectId: extraction.projectId,
      engineLabel: extraction.engineLabel,
      aiMode: extraction.aiMode,
      aiModel: extraction.aiModel,
      fallbackReason: extraction.fallbackReason,
      analyzedAt: extraction.extractedAt,
      completenessScore,
      categoryBreakdown,
      confirmedRequirements: strictConfirmed,
      missingInformation: missingInfo,
      unclearRequirements: mergedUnclear,
      importantAssumptions: [
        ...inferredNotes,
        ...(baseAnalysis.importantAssumptions ?? []),
      ],
    },
  };
}
