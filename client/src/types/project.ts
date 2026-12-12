export type ProjectStage =
  | 'draft'
  | 'analyzed'
  | 'clarifying'
  | 'brief_ready';

export type SeverityLevel = 'low' | 'medium' | 'high';

export interface ProjectSummary {
  id: string;
  title: string;
  clientName: string;
  stage: ProjectStage;
  clarityScore: number;
  updatedAt: string;
  isSample?: boolean;
}

export interface AuthSession {
  mode: 'authenticated' | 'guest';
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
  };
}
