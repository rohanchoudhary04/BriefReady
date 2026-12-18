import type {
  AiEngineLabel,
  AiExecutionMode,
  PriorityLevel,
  ProjectCategory,
  ProjectRiskItem,
  ProjectTimeline,
} from './brief';

export interface ScopeItem {
  id: string;
  title: string;
  detail: string;
  source: string;
}

export interface FunctionalRequirementItem {
  id: string;
  code: string;
  name: string;
  description: string;
  priority: PriorityLevel;
  status: 'Confirmed' | 'To be confirmed' | 'Needs Clarification';
}

export type NonFunctionalCategory =
  | 'Performance'
  | 'Security'
  | 'Scalability'
  | 'Usability'
  | 'Reliability'
  | 'Compatibility';

export interface NonFunctionalRequirementItem {
  id: string;
  category: NonFunctionalCategory;
  specification: string;
  status: 'Confirmed' | 'To be confirmed' | 'Needs clarification' | 'Not specified';
}

export interface UserRoleEntry {
  id: string;
  role: string;
  responsibilities: string;
  permissions: string;
  status: 'Confirmed' | 'To be confirmed' | 'Not specified';
}

export interface ProjectFeatureChecklistItem {
  id: string;
  name: string;
  description: string;
  priority: PriorityLevel;
  completed: boolean;
}

export type TechnicalArea =
  | 'Preferred Technology Stack'
  | 'Integrations'
  | 'Database Requirements'
  | 'Authentication'
  | 'Hosting & Deployment'
  | 'Third-Party Services';

export interface TechnicalRequirementEntry {
  id: string;
  area: TechnicalArea;
  value: string;
  status: 'Confirmed' | 'To be confirmed' | 'Not specified';
}

export type DeliverablePhase =
  | 'Discovery & Architecture'
  | 'Design & UX'
  | 'Core Engineering'
  | 'QA & Launch';

export interface DeliverableChecklistItem {
  id: string;
  title: string;
  phase: DeliverablePhase;
  priority: PriorityLevel;
  status: 'Completed' | 'Pending';
  origin: 'Confirmed Requirement' | 'Suggested Deliverable';
}

export interface GeneratedBriefOverview {
  projectName: string;
  category: ProjectCategory;
  description: string;
  targetAudience: string;
  mainObjectives: string;
  timeline: ProjectTimeline;
  generatedDate: string;
}

export interface GeneratedProjectBrief {
  projectId: string;
  generatorLabel: AiEngineLabel;
  aiMode?: AiExecutionMode;
  aiModel?: string;
  fallbackReason?: string;
  generatedAt: string;
  updatedAt: string;
  overview: GeneratedBriefOverview;
  inScope: ScopeItem[];
  outOfScope: ScopeItem[];
  functionalRequirements: FunctionalRequirementItem[];
  nonFunctionalRequirements: NonFunctionalRequirementItem[];
  userRoles: {
    targetAudience: string;
    roles: UserRoleEntry[];
  };
  features: ProjectFeatureChecklistItem[];
  technicalRequirements: TechnicalRequirementEntry[];
  timelineSection: {
    expectedDuration: ProjectTimeline;
    milestones: string[];
    deadlines: string;
  };
  risksAndOpenQuestions: {
    risks: ProjectRiskItem[];
    unresolvedRequirements: string[];
    remainingQuestions: string[];
    assumptions: string[];
  };
  deliverables: DeliverableChecklistItem[];
}
