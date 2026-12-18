import { z } from 'zod';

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

export type ProjectCategory = (typeof PROJECT_CATEGORIES)[number];
export type ProjectTimeline = (typeof PROJECT_TIMELINES)[number];
export type PriorityLevel = 'High' | 'Medium' | 'Low';

export interface ProjectBriefFormData {
  projectName: string;
  category: ProjectCategory | '';
  description: string;
  targetAudience: string;
  mainObjectives: string;
  expectedFeatures: string[];
  timeline: ProjectTimeline | '';
  additionalInfo: string;
}

export interface SubmittedProjectBrief extends ProjectBriefFormData {
  id: string;
  category: ProjectCategory;
  timeline: ProjectTimeline;
  submittedAt: string;
}

export interface ConfirmedRequirement {
  id: string;
  title: string;
  description: string;
  source: string;
  sourceQuote?: string;
}

export interface MissingInformationItem {
  id: string;
  area: string;
  title: string;
  whyItMatters: string;
  priority: PriorityLevel;
}

export interface UnclearRequirementItem {
  id: string;
  vagueTerm: string;
  originalStatement: string;
  whyItIsUnclear: string;
  suggestedClarification: string;
  sourceQuote?: string;
}

export interface ProjectRiskItem {
  id: string;
  title: string;
  description: string;
  level: PriorityLevel;
  relatedTo: string;
}

export type AiEngineLabel = 'Gemini AI' | 'Demo Rule-Based Engine';
export type AiExecutionMode = 'gemini' | 'fallback';

export interface CompletenessCategoryScore {
  id: string;
  label: string;
  weight: number;
  score: number;
  status: 'Complete' | 'Partial' | 'Missing';
  explanation: string;
}

export interface RequirementAnalysisResult {
  projectId: string;
  engineLabel: AiEngineLabel;
  aiMode?: AiExecutionMode;
  aiModel?: string;
  fallbackReason?: string;
  analyzedAt: string;
  completenessScore: number;
  categoryBreakdown?: CompletenessCategoryScore[];
  confirmedRequirements: ConfirmedRequirement[];
  missingInformation: MissingInformationItem[];
  unclearRequirements: UnclearRequirementItem[];
  potentialRisks: ProjectRiskItem[];
  importantAssumptions?: string[];
  descriptionSuggestions?: string[];
}

import type { ClarificationSession } from './clarification';
import type { ClientMessageExtraction } from './extraction';
import type { GeneratedProjectBrief } from './generatedBrief';

export interface AnalyzedProjectRecord {
  brief: SubmittedProjectBrief;
  analysis: RequirementAnalysisResult;
  rawClientMessage?: string;
  extraction?: ClientMessageExtraction;
  clarification?: ClarificationSession;
  generatedBrief?: GeneratedProjectBrief;
  isSampleDemo?: boolean;
}

export const EMPTY_PROJECT_BRIEF_FORM: ProjectBriefFormData = {
  projectName: '',
  category: '',
  description: '',
  targetAudience: '',
  mainObjectives: '',
  expectedFeatures: [],
  timeline: '',
  additionalInfo: '',
};

export const projectBriefSchema = z.object({
  projectName: z
    .string()
    .trim()
    .min(2, 'Please enter a project name (at least 2 characters).'),
  category: z.enum(PROJECT_CATEGORIES, {
    errorMap: () => ({ message: 'Please select a project category.' }),
  }),
  description: z
    .string()
    .trim()
    .min(30, 'Project description must be at least 30 characters.'),
  targetAudience: z
    .string()
    .trim()
    .min(3, 'Please describe who will use this product.'),
  mainObjectives: z
    .string()
    .trim()
    .min(10, 'Please describe the main objectives (at least 10 characters).'),
  expectedFeatures: z
    .array(z.string().trim().min(1))
    .min(1, 'Please add at least one expected feature.'),
  timeline: z.enum(PROJECT_TIMELINES, {
    errorMap: () => ({ message: 'Please select an estimated project timeline.' }),
  }),
  additionalInfo: z.string().trim().optional().default(''),
});
