import { z } from 'zod';

export const PRIORITY_LEVELS = ['High', 'Medium', 'Low'] as const;

export const PROJECT_CATEGORIES = [
  'Web Application',
  'Mobile Application',
  'AI / Machine Learning',
  'E-commerce',
  'SaaS Platform',
  'Other',
] as const;

export const PROJECT_TIMELINES = [
  'Less than 1 month',
  '1–3 months',
  '3–6 months',
  'More than 6 months',
  'Not decided',
] as const;

export const QUESTION_CATEGORIES = [
  'User & Audience',
  'Core Features',
  'Authentication & Security',
  'Integrations',
  'Design & Experience',
  'Performance & Deployment',
] as const;

export const QUESTION_ANSWER_TYPES = [
  'multiple_choice',
  'single_select',
  'multiple_select',
  'text',
  'yes_no',
] as const;

export const NON_FUNCTIONAL_CATEGORIES = [
  'Performance',
  'Security',
  'Scalability',
  'Usability',
  'Reliability',
  'Compatibility',
] as const;

export const TECHNICAL_AREAS = [
  'Preferred Technology Stack',
  'Integrations',
  'Database Requirements',
  'Authentication',
  'Hosting & Deployment',
  'Third-Party Services',
] as const;

export const DELIVERABLE_PHASES = [
  'Discovery & Architecture',
  'Design & UX',
  'Core Engineering',
  'QA & Launch',
] as const;

// ---------------------------------------------------------------------------
// Request Schemas
// ---------------------------------------------------------------------------

export const submittedBriefSchema = z.object({
  id: z.string().trim().min(1).max(120).optional(),
  projectName: z.string().trim().min(2).max(200),
  category: z.enum(PROJECT_CATEGORIES),
  description: z.string().trim().min(20).max(8000),
  targetAudience: z.string().trim().min(2).max(1000),
  mainObjectives: z.string().trim().min(5).max(4000),
  expectedFeatures: z.array(z.string().trim().min(1).max(400)).max(40),
  timeline: z.enum(PROJECT_TIMELINES),
  additionalInfo: z.string().trim().max(4000).optional().default(''),
  submittedAt: z.string().optional(),
});

export const analyzeRequestSchema = submittedBriefSchema;

const optionalCleanString = z
  .string()
  .nullish()
  .transform((val) => (val && val.trim().length > 0 ? val : undefined));

export const analysisResultSchema = z.object({
  projectId: z.string().optional(),
  completenessScore: z.number().int().min(0).max(100),
  confirmedRequirements: z.array(
    z.object({
      id: z.string().trim().min(1),
      title: z.string().trim().min(1),
      description: z.string().trim().min(1),
      source: z.string().trim().min(1),
      sourceQuote: optionalCleanString,
    }),
  ),
  missingInformation: z.array(
    z.object({
      id: z.string().trim().min(1),
      area: z.string().trim().min(1),
      title: z.string().trim().min(1),
      whyItMatters: z.string().trim().min(1),
      priority: z.enum(PRIORITY_LEVELS),
    }),
  ),
  unclearRequirements: z.array(
    z.object({
      id: z.string().trim().min(1),
      vagueTerm: z.string().trim().min(1),
      originalStatement: z.string().trim().min(1),
      whyItIsUnclear: z.string().trim().min(1),
      suggestedClarification: z.string().trim().min(1),
      sourceQuote: optionalCleanString,
    }),
  ),
  potentialRisks: z.array(
    z.object({
      id: z.string().trim().min(1),
      title: z.string().trim().min(1),
      description: z.string().trim().min(1),
      level: z.enum(PRIORITY_LEVELS),
      relatedTo: z.string().trim().min(1),
    }),
  ),
  importantAssumptions: z.array(z.string().trim().min(1)).default([]),
  descriptionSuggestions: z.array(z.string().trim().min(1)).default([]),
});

export const questionsRequestSchema = z.object({
  brief: submittedBriefSchema,
  analysis: analysisResultSchema,
});

function normalizeTimeline(val: unknown): unknown {
  if (typeof val !== 'string') return val;
  const trimmed = val.trim();
  if (/^1\s*[-–]\s*3\s*months$/i.test(trimmed)) return '1–3 months';
  if (/^3\s*[-–]\s*6\s*months$/i.test(trimmed)) return '3–6 months';
  if (/^less than 1 month$/i.test(trimmed)) return 'Less than 1 month';
  if (/^more than 6 months$/i.test(trimmed)) return 'More than 6 months';
  if (/^not decided$/i.test(trimmed)) return 'Not decided';
  return trimmed;
}

function normalizeFunctionalStatus(val: unknown): unknown {
  if (typeof val !== 'string') return val;
  const lower = val.trim().toLowerCase();
  if (lower === 'confirmed') return 'Confirmed';
  if (lower === 'to be confirmed' || lower === 'tbc') return 'To be confirmed';
  if (lower === 'needs clarification' || lower === 'not specified') {
    return 'To be confirmed';
  }
  return val.trim();
}

function normalizeNfrStatus(val: unknown): unknown {
  if (typeof val !== 'string') return val;
  const lower = val.trim().toLowerCase();
  if (lower === 'confirmed') return 'Confirmed';
  if (lower === 'to be confirmed' || lower === 'tbc') return 'To be confirmed';
  if (lower === 'needs clarification') return 'Needs clarification';
  if (lower === 'not specified') return 'Not specified';
  return val.trim();
}

function normalizeBinaryStatus(val: unknown): unknown {
  if (typeof val !== 'string') return val;
  const lower = val.trim().toLowerCase();
  if (lower === 'confirmed') return 'Confirmed';
  if (lower === 'to be confirmed' || lower === 'tbc') return 'To be confirmed';
  if (lower === 'not specified' || lower === 'needs clarification') {
    return 'To be confirmed';
  }
  return val.trim();
}

export const clarificationQuestionSchema = z
  .object({
    id: z.string().trim().min(1),
    category: z.enum(QUESTION_CATEGORIES),
    title: z.string().trim().min(1),
    whyItMatters: z.string().trim().min(1),
    priority: z.enum(PRIORITY_LEVELS),
    required: z.boolean(),
    answerType: z.enum(QUESTION_ANSWER_TYPES),
    options: z
      .array(
        z.object({
          id: z.string().trim().min(1),
          label: z.string().trim().min(1),
          value: z.string().trim().min(1),
          description: optionalCleanString,
        }),
      )
      .nullish()
      .transform((val) => (val && val.length > 0 ? val : undefined)),
    allowCustomAnswer: z.boolean().nullish().transform((v) => v ?? undefined),
    placeholder: optionalCleanString,
    sourceTag: z.string().trim().min(1),
  })
  .superRefine((question, ctx) => {
    const requiresOptions =
      question.answerType === 'multiple_choice' ||
      question.answerType === 'single_select' ||
      question.answerType === 'multiple_select';

    if (requiresOptions && (!question.options || question.options.length < 2)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['options'],
        message: `Questions with answerType "${question.answerType}" must include at least 2 options.`,
      });
    }
  });

export const clarificationAnswerSchema = z.object({
  questionId: z.string().trim().min(1),
  selectedValues: z.array(z.string()),
  customText: z.string(),
  skipped: z.boolean(),
  updatedAt: z.string().optional(),
});

export const generateBriefRequestSchema = z.object({
  brief: submittedBriefSchema,
  analysis: analysisResultSchema,
  clarification: z
    .object({
      questions: z.array(clarificationQuestionSchema),
      answers: z.record(z.string(), clarificationAnswerSchema),
    })
    .optional(),
});

// ---------------------------------------------------------------------------
// Gemini Response Validation Schemas
// ---------------------------------------------------------------------------

export const geminiAnalysisOutputSchema = analysisResultSchema.omit({
  projectId: true,
});

export const geminiQuestionsOutputSchema = z.object({
  questions: z.array(clarificationQuestionSchema).min(1).max(16),
});

export const geminiBriefOutputSchema = z.object({
  inScope: z.array(
    z.object({
      id: z.string().trim().min(1),
      title: z.string().trim().min(1),
      detail: z.string().trim().min(1),
      source: z.string().trim().min(1),
    }),
  ),
  outOfScope: z.array(
    z.object({
      id: z.string().trim().min(1),
      title: z.string().trim().min(1),
      detail: z.string().trim().min(1),
      source: z.string().trim().min(1),
    }),
  ),
  functionalRequirements: z.array(
    z.object({
      id: z.string().trim().min(1),
      code: z.string().trim().min(1),
      name: z.string().trim().min(1),
      description: z.string().trim().min(1),
      priority: z.enum(PRIORITY_LEVELS),
      status: z.preprocess(
        normalizeFunctionalStatus,
        z.enum(['Confirmed', 'To be confirmed', 'Needs Clarification']),
      ),
    }),
  ),
  nonFunctionalRequirements: z.array(
    z.object({
      id: z.string().trim().min(1),
      category: z.enum(NON_FUNCTIONAL_CATEGORIES),
      specification: z.string().trim().min(1),
      status: z.preprocess(
        normalizeNfrStatus,
        z.enum([
          'Confirmed',
          'To be confirmed',
          'Needs clarification',
          'Not specified',
        ]),
      ),
    }),
  ),
  userRoles: z.object({
    targetAudience: z.string().trim().min(1),
    roles: z.array(
      z.object({
        id: z.string().trim().min(1),
        role: z.string().trim().min(1),
        responsibilities: z.string().trim().min(1),
        permissions: z.string().trim().min(1),
        status: z.preprocess(
          normalizeBinaryStatus,
          z.enum(['Confirmed', 'To be confirmed', 'Not specified']),
        ),
      }),
    ),
  }),
  features: z.array(
    z.object({
      id: z.string().trim().min(1),
      name: z.string().trim().min(1),
      description: z.string().trim().min(1),
      priority: z.enum(PRIORITY_LEVELS),
      completed: z.boolean().nullish().transform((v) => v ?? false),
    }),
  ),
  technicalRequirements: z.array(
    z.object({
      id: z.string().trim().min(1),
      area: z.enum(TECHNICAL_AREAS),
      value: z.string().trim().min(1),
      status: z.preprocess(
        normalizeBinaryStatus,
        z.enum(['Confirmed', 'To be confirmed', 'Not specified']),
      ),
    }),
  ),
  timelineSection: z.object({
    expectedDuration: z.preprocess(normalizeTimeline, z.enum(PROJECT_TIMELINES)),
    milestones: z.array(z.string().trim().min(1)).min(1),
    deadlines: z.string().trim().min(1),
  }),
  risksAndOpenQuestions: z.object({
    risks: z.array(
      z.object({
        id: z.string().trim().min(1),
        title: z.string().trim().min(1),
        description: z.string().trim().min(1),
        level: z.enum(PRIORITY_LEVELS),
        relatedTo: z.string().trim().min(1),
      }),
    ),
    unresolvedRequirements: z.array(z.string().trim().min(1)),
    remainingQuestions: z.array(z.string().trim().min(1)),
    assumptions: z.array(z.string().trim().min(1)),
  }),
  deliverables: z.array(
    z.object({
      id: z.string().trim().min(1),
      title: z.string().trim().min(1),
      phase: z.enum(DELIVERABLE_PHASES),
      priority: z.enum(PRIORITY_LEVELS),
      status: z.enum(['Completed', 'Pending']).default('Pending'),
      origin: z.enum(['Confirmed Requirement', 'Suggested Deliverable']),
    }),
  ),
});

export const EXTRACTION_STATUSES = [
  'confirmed',
  'inferred',
  'unclear',
  'missing',
] as const;

export const extractMessageRequestSchema = z.object({
  projectId: z.string().trim().min(1).max(120).optional(),
  optionalProjectName: z.string().trim().max(200).optional(),
  rawMessage: z.string().trim().min(10, 'Client message must be at least 10 characters.').max(12000),
});

export const extractedFieldSchema = z.object({
  id: z.string().trim().min(1),
  label: z.string().trim().min(1),
  value: z.string().trim().min(1),
  status: z.enum(EXTRACTION_STATUSES),
  confidence: z.enum(PRIORITY_LEVELS),
  sourceQuote: optionalCleanString,
});

export const geminiExtractMessageOutputSchema = z.object({
  overview: z.object({
    projectName: extractedFieldSchema,
    projectCategory: extractedFieldSchema,
    projectDescription: extractedFieldSchema,
  }),
  objectives: extractedFieldSchema,
  targetAudience: extractedFieldSchema,
  featuresAndRequirements: z
    .array(
      z.object({
        id: z.string().trim().min(1),
        title: z.string().trim().min(1),
        description: z.string().trim().min(1),
        status: z.enum(EXTRACTION_STATUSES),
        confidence: z.enum(PRIORITY_LEVELS),
        sourceQuote: optionalCleanString,
        kind: z.enum(['functional', 'feature']),
      }),
    )
    .min(1),
  timelineAndBudget: z.object({
    timeline: extractedFieldSchema,
    budget: extractedFieldSchema,
  }),
  technicalPreferences: z.object({
    technologies: extractedFieldSchema,
    integrations: extractedFieldSchema,
    userRoles: extractedFieldSchema,
    securityAndPerformance: extractedFieldSchema,
  }),
  designPreferences: extractedFieldSchema,
  constraints: extractedFieldSchema,
});

export type ExtractMessageRequestInput = z.infer<typeof extractMessageRequestSchema>;
export type AnalyzeRequestInput = z.infer<typeof analyzeRequestSchema>;
export type QuestionsRequestInput = z.infer<typeof questionsRequestSchema>;
export type GenerateBriefRequestInput = z.infer<typeof generateBriefRequestSchema>;
