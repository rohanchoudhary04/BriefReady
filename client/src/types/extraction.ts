import type { AiEngineLabel, AiExecutionMode } from './brief';

export type ExtractionStatus = 'confirmed' | 'inferred' | 'unclear' | 'missing';
export type ConfidenceLevel = 'High' | 'Medium' | 'Low';

export interface ExtractedField {
  id: string;
  label: string;
  value: string;
  status: ExtractionStatus;
  confidence: ConfidenceLevel;
  sourceQuote?: string;
  userEdited?: boolean;
}

export interface ExtractedRequirementItem {
  id: string;
  title: string;
  description: string;
  status: ExtractionStatus;
  confidence: ConfidenceLevel;
  sourceQuote?: string;
  kind: 'functional' | 'feature';
  userEdited?: boolean;
}

export interface ClientMessageExtraction {
  projectId: string;
  rawMessage: string;
  optionalProjectName?: string;
  engineLabel: AiEngineLabel;
  aiMode?: AiExecutionMode;
  aiModel?: string;
  fallbackReason?: string;
  extractedAt: string;
  overview: {
    projectName: ExtractedField;
    projectCategory: ExtractedField;
    projectDescription: ExtractedField;
  };
  objectives: ExtractedField;
  targetAudience: ExtractedField;
  featuresAndRequirements: ExtractedRequirementItem[];
  timelineAndBudget: {
    timeline: ExtractedField;
    budget: ExtractedField;
  };
  technicalPreferences: {
    technologies: ExtractedField;
    integrations: ExtractedField;
    userRoles: ExtractedField;
    securityAndPerformance: ExtractedField;
  };
  designPreferences: ExtractedField;
  constraints: ExtractedField;
}
