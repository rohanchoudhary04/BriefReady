import { createContext } from 'react';
import type {
  AnalyzedProjectRecord,
  ProjectBriefFormData,
  SubmittedProjectBrief,
} from '@/types/brief';
import type {
  ClarificationAnswer,
  ClarificationSession,
} from '@/types/clarification';
import type { ClientMessageExtraction } from '@/types/extraction';
import type { GeneratedProjectBrief } from '@/types/generatedBrief';

export interface CompleteClarificationResult {
  ok: boolean;
  missingQuestionIds: string[];
  project: AnalyzedProjectRecord | null;
}

export interface ProjectBriefContextValue {
  draft: ProjectBriefFormData | null;
  draftSavedAt: string | null;
  editingProjectId: string | null;
  projects: AnalyzedProjectRecord[];
  activeProject: AnalyzedProjectRecord | null;
  submittedBrief: SubmittedProjectBrief | null;
  isProjectsLoading: boolean;
  projectSyncError: string | null;
  clearProjectSyncError: () => void;
  refreshProjects: () => Promise<void>;
  analyzingProjectIds: Record<string, boolean>;
  questionsLoadingIds: Record<string, boolean>;
  briefLoadingIds: Record<string, boolean>;
  saveDraft: (data: ProjectBriefFormData) => string;
  clearDraft: () => void;
  selectProject: (projectId: string) => void;
  startEditingProject: (projectId: string) => void;
  deleteProject: (projectId: string) => Promise<boolean>;
  duplicateProject: (
    projectId: string,
  ) => Promise<AnalyzedProjectRecord | null>;
  restoreSampleProjects: () => void;
  reanalyzeProject: (projectId: string) => Promise<AnalyzedProjectRecord | null>;
  submitRawClientMessage: (
    rawMessage: string,
    optionalProjectName?: string,
    projectId?: string | null,
  ) => AnalyzedProjectRecord;
  updateProjectExtraction: (
    projectId: string,
    extraction: ClientMessageExtraction,
  ) => void;
  submitBriefForAnalysis: (
    data: ProjectBriefFormData,
    projectId?: string | null,
  ) => AnalyzedProjectRecord;
  ensureClarificationSession: (projectId: string) => ClarificationSession | null;
  regenerateClarificationQuestions: (
    projectId: string,
  ) => Promise<ClarificationSession | null>;
  updateClarificationAnswer: (
    projectId: string,
    answer: ClarificationAnswer,
  ) => void;
  saveClarificationProgress: (projectId: string) => Promise<string | null>;
  completeClarificationSession: (
    projectId: string,
  ) => CompleteClarificationResult;
  ensureGeneratedBrief: (projectId: string) => GeneratedProjectBrief | null;
  regenerateGeneratedBrief: (
    projectId: string,
  ) => Promise<GeneratedProjectBrief | null>;
  updateGeneratedBrief: (
    projectId: string,
    updatedBrief: GeneratedProjectBrief,
  ) => void;
  toggleDeliverableStatus: (projectId: string, deliverableId: string) => void;
}

export const ProjectBriefContext = createContext<
  ProjectBriefContextValue | undefined
>(undefined);
