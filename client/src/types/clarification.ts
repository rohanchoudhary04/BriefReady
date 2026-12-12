import type { AiEngineLabel, AiExecutionMode, PriorityLevel } from './brief';

export const QUESTION_CATEGORIES = [
  'User & Audience',
  'Core Features',
  'Authentication & Security',
  'Integrations',
  'Design & Experience',
  'Performance & Deployment',
] as const;

export type QuestionCategory = (typeof QUESTION_CATEGORIES)[number];

export type QuestionAnswerType =
  | 'multiple_choice'
  | 'single_select'
  | 'multiple_select'
  | 'text'
  | 'yes_no';

export interface QuestionOption {
  id: string;
  label: string;
  value: string;
  description?: string;
}

export interface ClarificationQuestion {
  id: string;
  projectId: string;
  category: QuestionCategory;
  title: string;
  whyItMatters: string;
  priority: PriorityLevel;
  required: boolean;
  answerType: QuestionAnswerType;
  options?: QuestionOption[];
  allowCustomAnswer?: boolean;
  placeholder?: string;
  sourceTag: string;
}

export interface ClarificationAnswer {
  questionId: string;
  selectedValues: string[];
  customText: string;
  skipped: boolean;
  updatedAt: string;
}

export interface ClarificationSession {
  projectId: string;
  engineLabel: AiEngineLabel;
  aiMode?: AiExecutionMode;
  aiModel?: string;
  fallbackReason?: string;
  generatedAt: string;
  updatedAt: string;
  completedAt?: string;
  questions: ClarificationQuestion[];
  answers: Record<string, ClarificationAnswer>;
}

/**
 * Determines whether a question currently has a valid user response
 * (either selected values, non-empty custom text, or explicitly skipped if optional).
 */
export function isQuestionAnswered(
  question: ClarificationQuestion,
  answer: ClarificationAnswer | undefined,
): boolean {
  if (!answer) return false;
  if (answer.skipped && !question.required) return true;
  if (answer.selectedValues.length > 0) return true;
  if (answer.customText.trim().length > 0) return true;
  return false;
}

/**
 * Determines whether a required question has an actual non-skipped response.
 */
export function isRequiredQuestionSatisfied(
  question: ClarificationQuestion,
  answer: ClarificationAnswer | undefined,
): boolean {
  if (!question.required) return true;
  if (!answer) return false;
  return (
    answer.selectedValues.length > 0 || answer.customText.trim().length > 0
  );
}
