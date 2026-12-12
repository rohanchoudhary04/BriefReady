import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  ProjectBriefContext,
  type CompleteClarificationResult,
  type ProjectBriefContextValue,
} from './project-brief-context';
import {
  createSampleAnalyzedProjects,
  deriveProjectStatus,
} from '@/data/sampleProjects';
import { useAuth } from '@/hooks/useAuth';
import { getSupabaseConfig } from '@/lib/supabase';
import {
  analyzeRequirementsWithAi,
  extractClientMessageWithAi,
  generateBriefWithAi,
  generateQuestionsWithAi,
} from '@/services/aiService';
import { compileGeneratedProjectBrief } from '@/services/briefGeneratorService';
import { createClarificationSession } from '@/services/clarificationQuestionEngine';
import {
  buildBriefAndAnalysisFromExtraction,
  extractClientMessageRuleBased,
} from '@/services/messageExtractionEngine';
import { analyzeProjectBrief } from '@/services/requirementAnalysisEngine';
import {
  createUuid,
  isValidUuid,
  supabaseProjectRepository,
} from '@/services/supabaseProjectRepository';
import type {
  AnalyzedProjectRecord,
  ProjectBriefFormData,
  ProjectCategory,
  ProjectTimeline,
  SubmittedProjectBrief,
} from '@/types/brief';
import {
  isRequiredQuestionSatisfied,
  type ClarificationAnswer,
  type ClarificationSession,
} from '@/types/clarification';
import type { ClientMessageExtraction } from '@/types/extraction';
import type { GeneratedProjectBrief } from '@/types/generatedBrief';

const LEGACY_PROJECTS_STORAGE_KEY = 'briefready_analyzed_projects_v1';
const LEGACY_PROJECTS_SEEDED_KEY = 'briefready_projects_seeded_v1';

interface ScopedStorageConfig {
  mode: 'guest' | 'user' | 'none';
  persistLocal: boolean;
  useSupabase: boolean;
  seedDemo: boolean;
  projectsKey: string | null;
  activeIdKey: string | null;
  draftKey: string | null;
  seededKey: string | null;
}

function getScopedStorageConfig(
  scopeKey: string,
  supabaseConfigured: boolean,
): ScopedStorageConfig {
  if (scopeKey === 'guest') {
    return {
      mode: 'guest',
      persistLocal: true,
      useSupabase: false,
      seedDemo: true,
      projectsKey: 'briefready_guest_projects_v1',
      activeIdKey: 'briefready_guest_active_project_id_v1',
      draftKey: 'briefready_guest_project_draft_v1',
      seededKey: 'briefready_guest_projects_seeded_v1',
    };
  }

  if (scopeKey.startsWith('user:')) {
    const userId = scopeKey.slice('user:'.length);
    return {
      mode: 'user',
      persistLocal: true,
      useSupabase: supabaseConfigured,
      seedDemo: false,
      projectsKey: `briefready_user_${userId}_projects_v1`,
      activeIdKey: `briefready_user_${userId}_active_project_id_v1`,
      draftKey: `briefready_user_${userId}_project_draft_v1`,
      seededKey: null,
    };
  }

  return {
    mode: 'none',
    persistLocal: false,
    useSupabase: false,
    seedDemo: false,
    projectsKey: null,
    activeIdKey: null,
    draftKey: null,
    seededKey: null,
  };
}

interface StoredDraftPayload {
  data: ProjectBriefFormData;
  savedAt: string;
}

function readStoredDraft(
  storage: ScopedStorageConfig,
): StoredDraftPayload | null {
  if (!storage.persistLocal || !storage.draftKey) return null;
  try {
    const raw = window.localStorage.getItem(storage.draftKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredDraftPayload;
    if (!parsed || typeof parsed !== 'object' || !parsed.data) return null;
    return parsed;
  } catch {
    return null;
  }
}

function readInitialLocalProjects(
  storage: ScopedStorageConfig,
): AnalyzedProjectRecord[] {
  // Authenticated Supabase users load strictly from Supabase PostgreSQL, never from localStorage
  if (storage.useSupabase || !storage.persistLocal || !storage.projectsKey) {
    return [];
  }

  try {
    const raw = window.localStorage.getItem(storage.projectsKey);
    if (raw !== null) {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as AnalyzedProjectRecord[]) : [];
    }

    if (!storage.seedDemo) {
      return [];
    }

    // Guest Demo: preserve prior guest projects from legacy shared key if present once
    const legacyRaw = window.localStorage.getItem(LEGACY_PROJECTS_STORAGE_KEY);
    const legacySeeded =
      window.localStorage.getItem(LEGACY_PROJECTS_SEEDED_KEY) === 'true';

    if (legacyRaw !== null) {
      const legacyParsed = JSON.parse(legacyRaw);
      const legacyProjects = Array.isArray(legacyParsed)
        ? (legacyParsed as AnalyzedProjectRecord[])
        : [];
      window.localStorage.setItem(
        storage.projectsKey,
        JSON.stringify(legacyProjects),
      );
      if (storage.seededKey && legacySeeded) {
        window.localStorage.setItem(storage.seededKey, 'true');
      }
      return legacyProjects;
    }

    const seeded =
      storage.seededKey !== null &&
      window.localStorage.getItem(storage.seededKey) === 'true';
    if (!seeded) {
      const initialSamples = createSampleAnalyzedProjects();
      window.localStorage.setItem(
        storage.projectsKey,
        JSON.stringify(initialSamples),
      );
      if (storage.seededKey) {
        window.localStorage.setItem(storage.seededKey, 'true');
      }
      return initialSamples;
    }

    return [];
  } catch {
    return storage.seedDemo ? createSampleAnalyzedProjects() : [];
  }
}

function readActiveProjectId(
  storage: ScopedStorageConfig,
  projects: AnalyzedProjectRecord[],
): string | null {
  if (!storage.persistLocal || !storage.activeIdKey) {
    return projects[0]?.brief.id ?? null;
  }
  try {
    const storedId = window.localStorage.getItem(storage.activeIdKey);
    if (storedId && projects.some((p) => p.brief.id === storedId)) {
      return storedId;
    }
  } catch {
    // Ignore storage errors
  }
  return projects[0]?.brief.id ?? null;
}

function persistLocalBackupProjects(
  storage: ScopedStorageConfig,
  projects: AnalyzedProjectRecord[],
) {
  if (!storage.persistLocal || !storage.projectsKey) return;
  try {
    window.localStorage.setItem(storage.projectsKey, JSON.stringify(projects));
  } catch {
    // Ignore storage quota errors
  }
}

function persistActiveId(
  storage: ScopedStorageConfig,
  projectId: string | null,
) {
  if (!storage.persistLocal || !storage.activeIdKey) return;
  try {
    if (projectId) {
      window.localStorage.setItem(storage.activeIdKey, projectId);
    } else {
      window.localStorage.removeItem(storage.activeIdKey);
    }
  } catch {
    // Ignore storage errors
  }
}

function formatSyncError(err: unknown, fallback: string): string {
  if (err instanceof Error && err.message.trim().length > 0) {
    return err.message;
  }
  return fallback;
}

function ScopedProjectBriefProvider({
  scopeKey,
  children,
}: {
  scopeKey: string;
  children: ReactNode;
}) {
  const supabaseConfigured = getSupabaseConfig().isConfigured;
  const storage = useMemo(
    () => getScopedStorageConfig(scopeKey, supabaseConfigured),
    [scopeKey, supabaseConfigured],
  );

  const activeScopeRef = useRef(true);
  const writeQueueRef = useRef<Record<string, Promise<unknown>>>({});

  useEffect(() => {
    activeScopeRef.current = true;
    const queueMap = writeQueueRef.current;
    return () => {
      activeScopeRef.current = false;
      Object.keys(queueMap).forEach((key) => {
        delete queueMap[key];
      });
    };
  }, []);

  const enqueueProjectWrite = useCallback(
    <T,>(projectId: string, operation: () => Promise<T>): Promise<T> => {
      const previous =
        writeQueueRef.current[projectId] ?? Promise.resolve();
      const next = previous
        .catch(() => undefined)
        .then(() => operation());
      writeQueueRef.current[projectId] = next;
      return next;
    },
    [],
  );

  const initialDraft = readStoredDraft(storage);
  const [draft, setDraft] = useState<ProjectBriefFormData | null>(
    initialDraft?.data ?? null,
  );
  const [draftSavedAt, setDraftSavedAt] = useState<string | null>(
    initialDraft?.savedAt ?? null,
  );
  const [editingProjectId, setEditingProjectId] = useState<string | null>(null);

  const [projects, setProjects] = useState<AnalyzedProjectRecord[]>(() =>
    readInitialLocalProjects(storage),
  );
  const [activeProjectId, setActiveProjectId] = useState<string | null>(() =>
    readActiveProjectId(storage, projects),
  );
  const [isProjectsLoading, setIsProjectsLoading] = useState<boolean>(
    storage.useSupabase,
  );
  const [projectSyncError, setProjectSyncError] = useState<string | null>(null);

  const [analyzingProjectIds, setAnalyzingProjectIds] = useState<
    Record<string, boolean>
  >({});
  const [questionsLoadingIds, setQuestionsLoadingIds] = useState<
    Record<string, boolean>
  >({});
  const [briefLoadingIds, setBriefLoadingIds] = useState<
    Record<string, boolean>
  >({});

  const projectsRef = useRef<AnalyzedProjectRecord[]>(projects);
  projectsRef.current = projects;

  const activeProject = useMemo(
    () =>
      projects.find((item) => item.brief.id === activeProjectId) ??
      projects[0] ??
      null,
    [projects, activeProjectId],
  );

  const clearProjectSyncError = useCallback(() => {
    setProjectSyncError(null);
  }, []);

  const loadSupabaseProjects = useCallback(async () => {
    if (!storage.useSupabase) {
      return;
    }

    setIsProjectsLoading(true);
    setProjectSyncError(null);

    try {
      await supabaseProjectRepository.ensureProfile();
      const remoteProjects =
        await supabaseProjectRepository.fetchAllUserProjects();

      if (!activeScopeRef.current) return;

      setProjects(remoteProjects);
      setActiveProjectId((prevActive) => {
        if (
          prevActive &&
          remoteProjects.some((item) => item.brief.id === prevActive)
        ) {
          return prevActive;
        }
        return readActiveProjectId(storage, remoteProjects);
      });

      // Keep user-scoped localStorage as a backup only when Supabase returns data
      // (never overwrite previous backup with empty state unexpectedly)
      if (remoteProjects.length > 0) {
        persistLocalBackupProjects(storage, remoteProjects);
      }
    } catch (err) {
      if (!activeScopeRef.current) return;
      setProjectSyncError(
        formatSyncError(
          err,
          'Unable to load your projects from Supabase. Please check your connection and try again.',
        ),
      );
    } finally {
      if (activeScopeRef.current) {
        setIsProjectsLoading(false);
      }
    }
  }, [storage]);

  useEffect(() => {
    if (storage.useSupabase) {
      void loadSupabaseProjects();
    }
  }, [storage.useSupabase, loadSupabaseProjects]);

  const saveDraft = useCallback(
    (data: ProjectBriefFormData) => {
      const savedAt = new Date().toISOString();
      const payload: StoredDraftPayload = { data, savedAt };
      setDraft(data);
      setDraftSavedAt(savedAt);
      if (storage.persistLocal && storage.draftKey) {
        try {
          window.localStorage.setItem(storage.draftKey, JSON.stringify(payload));
        } catch {
          // Ignore storage quota errors
        }
      }
      return savedAt;
    },
    [storage],
  );

  const clearDraft = useCallback(() => {
    setDraft(null);
    setDraftSavedAt(null);
    setEditingProjectId(null);
    if (storage.persistLocal && storage.draftKey) {
      try {
        window.localStorage.removeItem(storage.draftKey);
      } catch {
        // Ignore storage errors
      }
    }
  }, [storage]);

  const selectProject = useCallback(
    (projectId: string) => {
      setActiveProjectId(projectId);
      persistActiveId(storage, projectId);
    },
    [storage],
  );

  const startEditingProject = useCallback(
    (projectId: string) => {
      const target = projectsRef.current.find((p) => p.brief.id === projectId);
      if (!target) return;
      setEditingProjectId(projectId);
      saveDraft({
        projectName: target.brief.projectName,
        category: target.brief.category,
        description: target.rawClientMessage ?? target.brief.description,
        targetAudience: target.brief.targetAudience,
        mainObjectives: target.brief.mainObjectives,
        expectedFeatures: [...target.brief.expectedFeatures],
        timeline: target.brief.timeline,
        additionalInfo: target.brief.additionalInfo,
      });
    },
    [saveDraft],
  );

  const deleteProject = useCallback(
    async (projectId: string): Promise<boolean> => {
      const current = projectsRef.current;
      const targetIndex = current.findIndex((p) => p.brief.id === projectId);
      if (targetIndex === -1) return false;

      if (storage.useSupabase) {
        setProjectSyncError(null);
        try {
          await enqueueProjectWrite(projectId, () =>
            supabaseProjectRepository.deleteProjectById(projectId),
          );
        } catch (err) {
          if (activeScopeRef.current) {
            setProjectSyncError(
              formatSyncError(
                err,
                'Failed to delete project from Supabase. No data was removed.',
              ),
            );
          }
          return false;
        }
        if (!activeScopeRef.current) return false;
      }

      const nextProjects = projectsRef.current.filter(
        (p) => p.brief.id !== projectId,
      );
      persistLocalBackupProjects(storage, nextProjects);
      setProjects(nextProjects);

      if (storage.persistLocal) {
        try {
          const scopePrefix = scopeKey.startsWith('user:')
            ? `briefready_user_${scopeKey.slice('user:'.length)}_`
            : 'briefready_guest_';
          const reservedKeys = new Set(
            [
              storage.projectsKey,
              storage.activeIdKey,
              storage.draftKey,
              storage.seededKey,
            ].filter((k): k is string => Boolean(k)),
          );
          for (const key of Object.keys(window.localStorage)) {
            if (
              key.startsWith(scopePrefix) &&
              !reservedKeys.has(key) &&
              key.includes(projectId)
            ) {
              window.localStorage.removeItem(key);
            }
          }
        } catch {
          // Ignore storage errors
        }
      }

      if (activeProjectId === projectId) {
        const fallback =
          nextProjects[Math.min(targetIndex, nextProjects.length - 1)] ??
          nextProjects[0] ??
          null;
        const nextActiveId = fallback?.brief.id ?? null;
        setActiveProjectId(nextActiveId);
        persistActiveId(storage, nextActiveId);
      }

      if (editingProjectId === projectId) {
        clearDraft();
      }

      setAnalyzingProjectIds((prev) => {
        if (!prev[projectId]) return prev;
        const next = { ...prev };
        delete next[projectId];
        return next;
      });
      setQuestionsLoadingIds((prev) => {
        if (!prev[projectId]) return prev;
        const next = { ...prev };
        delete next[projectId];
        return next;
      });
      setBriefLoadingIds((prev) => {
        if (!prev[projectId]) return prev;
        const next = { ...prev };
        delete next[projectId];
        return next;
      });

      return true;
    },
    [
      storage,
      scopeKey,
      activeProjectId,
      editingProjectId,
      clearDraft,
      enqueueProjectWrite,
    ],
  );

  const duplicateProject = useCallback(
    async (projectId: string): Promise<AnalyzedProjectRecord | null> => {
      const source = projectsRef.current.find((p) => p.brief.id === projectId);
      if (!source) return null;

      const now = new Date().toISOString();
      const newId = storage.useSupabase
        ? createUuid()
        : `brief-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const baseName = source.brief.projectName || 'Untitled Project';
      const copyName = `${baseName} (Copy)`;

      const cloned = JSON.parse(JSON.stringify(source)) as AnalyzedProjectRecord;
      cloned.isSampleDemo = false;
      cloned.brief.id = newId;
      cloned.brief.projectName = copyName;
      cloned.brief.submittedAt = now;
      cloned.analysis.projectId = newId;
      cloned.analysis.analyzedAt = now;

      if (cloned.extraction) {
        cloned.extraction.projectId = newId;
        cloned.extraction.extractedAt = now;
        cloned.extraction.optionalProjectName = copyName;
        cloned.extraction.overview.projectName.value = copyName;
      }

      if (cloned.clarification) {
        cloned.clarification.projectId = newId;
        cloned.clarification.updatedAt = now;
        const nextAnswers: Record<string, ClarificationAnswer> = {};
        cloned.clarification.questions = cloned.clarification.questions.map(
          (q) => {
            const nextQuestionId = storage.useSupabase
              ? createUuid()
              : `${newId}-${q.id}`;
            const oldAnswer = cloned.clarification?.answers[q.id];
            if (oldAnswer) {
              nextAnswers[nextQuestionId] = {
                ...oldAnswer,
                questionId: nextQuestionId,
              };
            }
            return { ...q, id: nextQuestionId, projectId: newId };
          },
        );
        cloned.clarification.answers = nextAnswers;
      }

      if (cloned.generatedBrief) {
        cloned.generatedBrief.projectId = newId;
        cloned.generatedBrief.updatedAt = now;
        cloned.generatedBrief.overview.projectName = copyName;
      }

      if (storage.useSupabase) {
        setProjectSyncError(null);
        try {
          await enqueueProjectWrite(newId, () =>
            supabaseProjectRepository.duplicateFullProject(cloned),
          );
        } catch (err) {
          if (activeScopeRef.current) {
            setProjectSyncError(
              formatSyncError(err, 'Failed to duplicate project in Supabase.'),
            );
          }
          return null;
        }
        if (!activeScopeRef.current) return null;
      }

      setProjects((prev) => {
        const next = [cloned, ...prev];
        persistLocalBackupProjects(storage, next);
        return next;
      });
      setActiveProjectId(newId);
      persistActiveId(storage, newId);

      return cloned;
    },
    [storage, enqueueProjectWrite],
  );

  const restoreSampleProjects = useCallback(() => {
    if (!storage.seedDemo || !storage.projectsKey) {
      return;
    }
    const samples = createSampleAnalyzedProjects();
    setProjects((prev) => {
      const existingIds = new Set(prev.map((p) => p.brief.id));
      const toRestore = samples.filter((s) => !existingIds.has(s.brief.id));
      const next = [...prev, ...toRestore];
      persistLocalBackupProjects(storage, next);
      if (storage.seededKey) {
        try {
          window.localStorage.setItem(storage.seededKey, 'true');
        } catch {
          // Ignore storage errors
        }
      }
      if (!activeProjectId && next[0]) {
        setActiveProjectId(next[0].brief.id);
        persistActiveId(storage, next[0].brief.id);
      }
      return next;
    });
  }, [storage, activeProjectId]);

  const runAsyncMessageExtraction = useCallback(
    async (
      projectId: string,
      rawMessage: string,
      optionalProjectName?: string,
    ): Promise<AnalyzedProjectRecord | null> => {
      setAnalyzingProjectIds((prev) => ({ ...prev, [projectId]: true }));
      try {
        const outcome = await extractClientMessageWithAi(
          rawMessage,
          optionalProjectName,
          projectId,
        );
        if (!activeScopeRef.current) return null;

        const derived = buildBriefAndAnalysisFromExtraction(outcome.data);
        let updatedTarget: AnalyzedProjectRecord | null = null;

        setProjects((prev) => {
          const next = prev.map((item) => {
            if (item.brief.id !== projectId) return item;
            updatedTarget = {
              ...item,
              rawClientMessage: rawMessage,
              extraction: outcome.data,
              brief: derived.brief,
              analysis: derived.analysis,
            };
            return updatedTarget;
          });
          persistLocalBackupProjects(storage, next);
          return next;
        });

        if (storage.useSupabase && updatedTarget) {
          const toPersist = updatedTarget;
          enqueueProjectWrite(projectId, () =>
            supabaseProjectRepository.saveProjectAndAnalysis(toPersist),
          ).catch((err) => {
            if (activeScopeRef.current) {
              setProjectSyncError(
                formatSyncError(
                  err,
                  'Gemini analysis completed, but failed to save to Supabase.',
                ),
              );
            }
          });
        }

        return updatedTarget;
      } finally {
        if (activeScopeRef.current) {
          setAnalyzingProjectIds((prev) => ({ ...prev, [projectId]: false }));
        }
      }
    },
    [storage, enqueueProjectWrite],
  );

  const runAsyncAnalysis = useCallback(
    async (brief: SubmittedProjectBrief): Promise<AnalyzedProjectRecord | null> => {
      setAnalyzingProjectIds((prev) => ({ ...prev, [brief.id]: true }));
      try {
        const outcome = await analyzeRequirementsWithAi(brief);
        if (!activeScopeRef.current) return null;

        let updatedTarget: AnalyzedProjectRecord | null = null;

        setProjects((prev) => {
          const next = prev.map((item) => {
            if (item.brief.id !== brief.id) return item;
            updatedTarget = {
              ...item,
              analysis: outcome.data,
            };
            return updatedTarget;
          });
          persistLocalBackupProjects(storage, next);
          return next;
        });

        if (storage.useSupabase && updatedTarget) {
          const toPersist = updatedTarget;
          enqueueProjectWrite(brief.id, () =>
            supabaseProjectRepository.saveProjectAndAnalysis(toPersist),
          ).catch((err) => {
            if (activeScopeRef.current) {
              setProjectSyncError(
                formatSyncError(
                  err,
                  'Requirement analysis completed, but failed to save to Supabase.',
                ),
              );
            }
          });
        }

        return updatedTarget;
      } finally {
        if (activeScopeRef.current) {
          setAnalyzingProjectIds((prev) => ({ ...prev, [brief.id]: false }));
        }
      }
    },
    [storage, enqueueProjectWrite],
  );

  const runAsyncQuestions = useCallback(
    async (projectId: string): Promise<ClarificationSession | null> => {
      const target = projectsRef.current.find((p) => p.brief.id === projectId);
      if (!target) return null;

      setQuestionsLoadingIds((prev) => ({ ...prev, [projectId]: true }));
      try {
        const outcome = await generateQuestionsWithAi(target);
        if (!activeScopeRef.current) return null;

        let syncedSession = outcome.data;

        if (storage.useSupabase) {
          try {
            const latestTarget =
              projectsRef.current.find((p) => p.brief.id === projectId) ??
              target;
            syncedSession = await enqueueProjectWrite(projectId, () =>
              supabaseProjectRepository.saveClarificationQuestions(
                projectId,
                {
                  ...outcome.data,
                  answers:
                    latestTarget.clarification?.answers ?? outcome.data.answers,
                },
                deriveProjectStatus(latestTarget),
              ),
            );
          } catch (err) {
            if (activeScopeRef.current) {
              setProjectSyncError(
                formatSyncError(
                  err,
                  'Questions generated, but failed to save to Supabase.',
                ),
              );
            }
          }
          if (!activeScopeRef.current) return null;
        }

        setProjects((prev) => {
          const next = prev.map((item) =>
            item.brief.id === projectId
              ? { ...item, clarification: syncedSession }
              : item,
          );
          persistLocalBackupProjects(storage, next);
          return next;
        });
        return syncedSession;
      } finally {
        if (activeScopeRef.current) {
          setQuestionsLoadingIds((prev) => ({ ...prev, [projectId]: false }));
        }
      }
    },
    [storage, enqueueProjectWrite],
  );

  const runAsyncBriefGeneration = useCallback(
    async (projectId: string): Promise<GeneratedProjectBrief | null> => {
      const target = projectsRef.current.find((p) => p.brief.id === projectId);
      if (!target) return null;

      setBriefLoadingIds((prev) => ({ ...prev, [projectId]: true }));
      try {
        const outcome = await generateBriefWithAi(target);
        if (!activeScopeRef.current) return null;

        setProjects((prev) => {
          const next = prev.map((item) =>
            item.brief.id === projectId
              ? { ...item, generatedBrief: outcome.data }
              : item,
          );
          persistLocalBackupProjects(storage, next);
          return next;
        });

        if (storage.useSupabase) {
          enqueueProjectWrite(projectId, () =>
            supabaseProjectRepository.saveProjectBrief(projectId, outcome.data),
          ).catch((err) => {
            if (activeScopeRef.current) {
              setProjectSyncError(
                formatSyncError(
                  err,
                  'Project brief generated, but failed to save to Supabase.',
                ),
              );
            }
          });
        }

        return outcome.data;
      } finally {
        if (activeScopeRef.current) {
          setBriefLoadingIds((prev) => ({ ...prev, [projectId]: false }));
        }
      }
    },
    [storage, enqueueProjectWrite],
  );

  const submitRawClientMessage = useCallback(
    (
      rawMessage: string,
      optionalProjectName?: string,
      targetProjectId?: string | null,
    ): AnalyzedProjectRecord => {
      setProjectSyncError(null);
      const currentProjects = projectsRef.current;
      const existingIndex = targetProjectId
        ? currentProjects.findIndex((p) => p.brief.id === targetProjectId)
        : -1;

      const id =
        existingIndex >= 0 && targetProjectId
          ? storage.useSupabase && !isValidUuid(targetProjectId)
            ? createUuid()
            : targetProjectId
          : storage.useSupabase
            ? createUuid()
            : `brief-${Date.now()}`;

      const baselineExtraction = extractClientMessageRuleBased(
        rawMessage,
        optionalProjectName,
        id,
      );
      const { brief, analysis } =
        buildBriefAndAnalysisFromExtraction(baselineExtraction);

      const existingClarification =
        existingIndex >= 0
          ? currentProjects[existingIndex].clarification
          : undefined;
      const existingBrief =
        existingIndex >= 0
          ? currentProjects[existingIndex].generatedBrief
          : undefined;

      const record: AnalyzedProjectRecord = {
        brief,
        analysis,
        rawClientMessage: rawMessage.trim(),
        extraction: baselineExtraction,
        clarification: existingClarification,
        generatedBrief: existingBrief,
      };

      const nextProjects =
        existingIndex >= 0
          ? currentProjects.map((item, idx) =>
              idx === existingIndex ? record : item,
            )
          : [record, ...currentProjects];

      setProjects(nextProjects);
      setActiveProjectId(id);
      setEditingProjectId(null);
      persistLocalBackupProjects(storage, nextProjects);
      persistActiveId(storage, id);

      if (storage.useSupabase) {
        enqueueProjectWrite(id, () =>
          supabaseProjectRepository.saveProjectAndAnalysis(record),
        ).catch((err) => {
          if (activeScopeRef.current) {
            setProjectSyncError(
              formatSyncError(
                err,
                'Failed to save project to Supabase. Changes are kept locally in this tab.',
              ),
            );
          }
        });
      }

      void runAsyncMessageExtraction(id, rawMessage.trim(), optionalProjectName);

      return record;
    },
    [storage, enqueueProjectWrite, runAsyncMessageExtraction],
  );

  const updateProjectExtraction = useCallback(
    (projectId: string, updatedExtraction: ClientMessageExtraction) => {
      setProjectSyncError(null);
      const { brief, analysis } =
        buildBriefAndAnalysisFromExtraction(updatedExtraction);

      let updatedRecord: AnalyzedProjectRecord | null = null;
      setProjects((prev) => {
        const next = prev.map((item) => {
          if (item.brief.id !== projectId) return item;
          const nextClarification = item.clarification
            ? {
                ...createClarificationSession({
                  ...item,
                  brief,
                  analysis,
                  extraction: updatedExtraction,
                }),
                answers: item.clarification.answers,
                completedAt: item.clarification.completedAt,
              }
            : undefined;

          updatedRecord = {
            ...item,
            extraction: updatedExtraction,
            brief,
            analysis,
            clarification: nextClarification,
          };
          return updatedRecord;
        });
        persistLocalBackupProjects(storage, next);
        return next;
      });

      if (storage.useSupabase && updatedRecord) {
        const recordToPersist: AnalyzedProjectRecord = updatedRecord;
        enqueueProjectWrite(projectId, async () => {
          await supabaseProjectRepository.saveProjectAndAnalysis(
            recordToPersist,
          );
          if (recordToPersist.clarification) {
            const synced =
              await supabaseProjectRepository.saveClarificationQuestions(
                projectId,
                recordToPersist.clarification,
                deriveProjectStatus(recordToPersist),
              );
            if (activeScopeRef.current) {
              setProjects((prev) =>
                prev.map((p) =>
                  p.brief.id === projectId
                    ? { ...p, clarification: synced }
                    : p,
                ),
              );
            }
          }
        }).catch((err) => {
          if (activeScopeRef.current) {
            setProjectSyncError(
              formatSyncError(
                err,
                'Failed to save edited requirements to Supabase.',
              ),
            );
          }
        });
      }
    },
    [storage, enqueueProjectWrite],
  );

  const submitBriefForAnalysis = useCallback(
    (
      data: ProjectBriefFormData,
      targetProjectId?: string | null,
    ): AnalyzedProjectRecord => {
      setProjectSyncError(null);
      const currentProjects = projectsRef.current;
      const existingIndex = targetProjectId
        ? currentProjects.findIndex((p) => p.brief.id === targetProjectId)
        : -1;

      const id =
        existingIndex >= 0 && targetProjectId
          ? targetProjectId
          : storage.useSupabase
            ? createUuid()
            : `brief-${Date.now()}`;

      const brief: SubmittedProjectBrief = {
        ...data,
        id,
        category: data.category as ProjectCategory,
        timeline: data.timeline as ProjectTimeline,
        submittedAt: new Date().toISOString(),
      };

      const baselineAnalysis = analyzeProjectBrief(brief);
      const existingClarification =
        existingIndex >= 0
          ? currentProjects[existingIndex].clarification
          : undefined;
      const existingBrief =
        existingIndex >= 0
          ? currentProjects[existingIndex].generatedBrief
          : undefined;

      const record: AnalyzedProjectRecord = {
        brief,
        analysis: baselineAnalysis,
        clarification: existingClarification,
        generatedBrief: existingBrief,
      };

      const nextProjects =
        existingIndex >= 0
          ? currentProjects.map((item, idx) =>
              idx === existingIndex ? record : item,
            )
          : [record, ...currentProjects];

      setProjects(nextProjects);
      setActiveProjectId(id);
      setEditingProjectId(null);
      persistLocalBackupProjects(storage, nextProjects);
      persistActiveId(storage, id);

      if (storage.useSupabase) {
        enqueueProjectWrite(id, () =>
          supabaseProjectRepository.saveProjectAndAnalysis(record),
        ).catch((err) => {
          if (activeScopeRef.current) {
            setProjectSyncError(
              formatSyncError(err, 'Failed to save project to Supabase.'),
            );
          }
        });
      }

      void runAsyncAnalysis(brief);

      return record;
    },
    [storage, enqueueProjectWrite, runAsyncAnalysis],
  );

  const reanalyzeProject = useCallback(
    async (projectId: string): Promise<AnalyzedProjectRecord | null> => {
      const target = projectsRef.current.find((p) => p.brief.id === projectId);
      if (!target) return null;
      if (target.rawClientMessage) {
        return runAsyncMessageExtraction(
          projectId,
          target.rawClientMessage,
          target.extraction?.optionalProjectName,
        );
      }
      return runAsyncAnalysis(target.brief);
    },
    [runAsyncAnalysis, runAsyncMessageExtraction],
  );

  const ensureClarificationSession = useCallback(
    (projectId: string): ClarificationSession | null => {
      const target = projectsRef.current.find((p) => p.brief.id === projectId);
      if (!target) return null;
      if (target.clarification && target.clarification.questions.length > 0) {
        return target.clarification;
      }

      const baselineSession = createClarificationSession(target);
      setProjects((prev) => {
        const next = prev.map((item) =>
          item.brief.id === projectId
            ? { ...item, clarification: baselineSession }
            : item,
        );
        persistLocalBackupProjects(storage, next);
        return next;
      });

      if (storage.useSupabase) {
        enqueueProjectWrite(projectId, async () => {
          const synced =
            await supabaseProjectRepository.saveClarificationQuestions(
              projectId,
              baselineSession,
              deriveProjectStatus(target),
            );
          if (activeScopeRef.current) {
            setProjects((prev) => {
              const next = prev.map((item) =>
                item.brief.id === projectId &&
                item.clarification?.generatedAt === baselineSession.generatedAt
                  ? { ...item, clarification: synced }
                  : item,
              );
              persistLocalBackupProjects(storage, next);
              return next;
            });
          }
        }).catch((err) => {
          if (activeScopeRef.current) {
            setProjectSyncError(
              formatSyncError(
                err,
                'Failed to save clarification questions to Supabase.',
              ),
            );
          }
        });
      }

      void runAsyncQuestions(projectId);
      return baselineSession;
    },
    [storage, enqueueProjectWrite, runAsyncQuestions],
  );

  const regenerateClarificationQuestions = useCallback(
    async (projectId: string): Promise<ClarificationSession | null> => {
      return runAsyncQuestions(projectId);
    },
    [runAsyncQuestions],
  );

  const updateClarificationAnswer = useCallback(
    (projectId: string, answer: ClarificationAnswer) => {
      let targetQuestion:
        | ClarificationSession['questions'][number]
        | undefined;
      let nextStatus: 'Completed' | 'In Progress' | 'Needs Clarification' =
        'In Progress';

      setProjects((prev) => {
        const nextProjects = prev.map((item) => {
          if (item.brief.id !== projectId) return item;
          const baseSession =
            item.clarification ?? createClarificationSession(item);
          targetQuestion = baseSession.questions.find(
            (q) => q.id === answer.questionId,
          );
          const nextSession: ClarificationSession = {
            ...baseSession,
            updatedAt: new Date().toISOString(),
            answers: {
              ...baseSession.answers,
              [answer.questionId]: answer,
            },
          };
          const updatedItem = { ...item, clarification: nextSession };
          nextStatus = deriveProjectStatus(updatedItem);
          return updatedItem;
        });
        persistLocalBackupProjects(storage, nextProjects);
        return nextProjects;
      });

      if (storage.useSupabase) {
        enqueueProjectWrite(projectId, () =>
          supabaseProjectRepository.saveClarificationAnswer(
            projectId,
            targetQuestion,
            answer,
            nextStatus,
          ),
        ).catch((err) => {
          if (activeScopeRef.current) {
            setProjectSyncError(
              formatSyncError(err, 'Failed to save answer to Supabase.'),
            );
          }
        });
      }
    },
    [storage, enqueueProjectWrite],
  );

  const saveClarificationProgress = useCallback(
    async (projectId: string): Promise<string | null> => {
      const target = projectsRef.current.find((p) => p.brief.id === projectId);
      if (!target) return null;

      const savedAt = new Date().toISOString();
      const baseSession =
        target.clarification ?? createClarificationSession(target);
      const nextSession: ClarificationSession = {
        ...baseSession,
        updatedAt: savedAt,
      };

      let updatedItem: AnalyzedProjectRecord = {
        ...target,
        clarification: nextSession,
      };

      if (storage.useSupabase) {
        setProjectSyncError(null);
        try {
          const syncedSession = await enqueueProjectWrite(projectId, () =>
            supabaseProjectRepository.saveClarificationQuestions(
              projectId,
              nextSession,
              deriveProjectStatus(updatedItem),
            ),
          );
          if (!activeScopeRef.current) return null;
          updatedItem = { ...target, clarification: syncedSession };
        } catch (err) {
          if (activeScopeRef.current) {
            setProjectSyncError(
              formatSyncError(
                err,
                'Failed to save clarification progress to Supabase.',
              ),
            );
          }
          return null;
        }
      }

      setProjects((prev) => {
        const next = prev.map((item) =>
          item.brief.id === projectId ? updatedItem : item,
        );
        persistLocalBackupProjects(storage, next);
        return next;
      });
      return savedAt;
    },
    [storage, enqueueProjectWrite],
  );

  const completeClarificationSession = useCallback(
    (projectId: string): CompleteClarificationResult => {
      const target = projectsRef.current.find((p) => p.brief.id === projectId);
      if (!target) {
        return { ok: false, missingQuestionIds: [], project: null };
      }

      const session = target.clarification ?? createClarificationSession(target);
      const missingQuestionIds = session.questions
        .filter(
          (question) =>
            !isRequiredQuestionSatisfied(
              question,
              session.answers[question.id],
            ),
        )
        .map((q) => q.id);

      if (missingQuestionIds.length > 0) {
        return { ok: false, missingQuestionIds, project: target };
      }

      const now = new Date().toISOString();
      const completedSession: ClarificationSession = {
        ...session,
        updatedAt: now,
        completedAt: now,
      };

      const baselineBrief = compileGeneratedProjectBrief({
        ...target,
        clarification: completedSession,
      });

      const updatedRecord: AnalyzedProjectRecord = {
        ...target,
        clarification: completedSession,
        generatedBrief: baselineBrief,
      };

      setProjects((prev) => {
        const next = prev.map((item) =>
          item.brief.id === projectId ? updatedRecord : item,
        );
        persistLocalBackupProjects(storage, next);
        return next;
      });

      if (storage.useSupabase) {
        enqueueProjectWrite(projectId, async () => {
          await supabaseProjectRepository.saveClarificationQuestions(
            projectId,
            completedSession,
            'Completed',
          );
          await supabaseProjectRepository.saveProjectBrief(
            projectId,
            baselineBrief,
          );
        }).catch((err) => {
          if (activeScopeRef.current) {
            setProjectSyncError(
              formatSyncError(
                err,
                'Failed to save clarification completion to Supabase.',
              ),
            );
          }
        });
      }

      void runAsyncBriefGeneration(projectId);

      return { ok: true, missingQuestionIds: [], project: updatedRecord };
    },
    [storage, enqueueProjectWrite, runAsyncBriefGeneration],
  );

  const ensureGeneratedBrief = useCallback(
    (projectId: string): GeneratedProjectBrief | null => {
      const target = projectsRef.current.find((p) => p.brief.id === projectId);
      if (!target) return null;
      if (target.generatedBrief) return target.generatedBrief;

      const compiled = compileGeneratedProjectBrief(target);
      setProjects((prev) => {
        const next = prev.map((item) =>
          item.brief.id === projectId
            ? { ...item, generatedBrief: compiled }
            : item,
        );
        persistLocalBackupProjects(storage, next);
        return next;
      });

      if (storage.useSupabase) {
        enqueueProjectWrite(projectId, () =>
          supabaseProjectRepository.saveProjectBrief(projectId, compiled),
        ).catch((err) => {
          if (activeScopeRef.current) {
            setProjectSyncError(
              formatSyncError(err, 'Failed to save generated brief to Supabase.'),
            );
          }
        });
      }

      void runAsyncBriefGeneration(projectId);
      return compiled;
    },
    [storage, enqueueProjectWrite, runAsyncBriefGeneration],
  );

  const regenerateGeneratedBrief = useCallback(
    async (projectId: string): Promise<GeneratedProjectBrief | null> => {
      return runAsyncBriefGeneration(projectId);
    },
    [runAsyncBriefGeneration],
  );

  const updateGeneratedBrief = useCallback(
    (projectId: string, updatedBrief: GeneratedProjectBrief) => {
      setProjectSyncError(null);
      const stamped: GeneratedProjectBrief = {
        ...updatedBrief,
        updatedAt: new Date().toISOString(),
      };
      let updatedProjectFields: SubmittedProjectBrief | undefined;

      setProjects((prev) => {
        const nextProjects = prev.map((item) => {
          if (item.brief.id !== projectId) return item;
          updatedProjectFields = {
            ...item.brief,
            projectName: stamped.overview.projectName,
            description: stamped.overview.description,
            targetAudience: stamped.overview.targetAudience,
            mainObjectives: stamped.overview.mainObjectives,
            timeline: stamped.overview.timeline,
            expectedFeatures: stamped.features.map((f) => f.name),
          };
          return {
            ...item,
            brief: updatedProjectFields,
            generatedBrief: stamped,
          };
        });
        persistLocalBackupProjects(storage, nextProjects);
        return nextProjects;
      });

      if (storage.useSupabase) {
        enqueueProjectWrite(projectId, () =>
          supabaseProjectRepository.saveProjectBrief(
            projectId,
            stamped,
            updatedProjectFields,
          ),
        ).catch((err) => {
          if (activeScopeRef.current) {
            setProjectSyncError(
              formatSyncError(
                err,
                'Failed to save brief updates to Supabase.',
              ),
            );
          }
        });
      }
    },
    [storage, enqueueProjectWrite],
  );

  const toggleDeliverableStatus = useCallback(
    (projectId: string, deliverableId: string) => {
      let nextBriefToSave: GeneratedProjectBrief | null = null;

      setProjects((prev) => {
        const nextProjects = prev.map((item) => {
          if (item.brief.id !== projectId || !item.generatedBrief) return item;
          const nextDeliverables = item.generatedBrief.deliverables.map((d) =>
            d.id === deliverableId
              ? {
                  ...d,
                  status: (d.status === 'Completed'
                    ? 'Pending'
                    : 'Completed') as 'Completed' | 'Pending',
                }
              : d,
          );
          nextBriefToSave = {
            ...item.generatedBrief,
            updatedAt: new Date().toISOString(),
            deliverables: nextDeliverables,
          };
          return {
            ...item,
            generatedBrief: nextBriefToSave,
          };
        });
        persistLocalBackupProjects(storage, nextProjects);
        return nextProjects;
      });

      if (storage.useSupabase && nextBriefToSave) {
        const payload = nextBriefToSave;
        enqueueProjectWrite(projectId, () =>
          supabaseProjectRepository.saveProjectBrief(projectId, payload),
        ).catch((err) => {
          if (activeScopeRef.current) {
            setProjectSyncError(
              formatSyncError(
                err,
                'Failed to save deliverable progress to Supabase.',
              ),
            );
          }
        });
      }
    },
    [storage, enqueueProjectWrite],
  );

  const value = useMemo<ProjectBriefContextValue>(
    () => ({
      draft,
      draftSavedAt,
      editingProjectId,
      projects,
      activeProject,
      submittedBrief: activeProject?.brief ?? null,
      isProjectsLoading,
      projectSyncError,
      clearProjectSyncError,
      refreshProjects: loadSupabaseProjects,
      analyzingProjectIds,
      questionsLoadingIds,
      briefLoadingIds,
      saveDraft,
      clearDraft,
      selectProject,
      startEditingProject,
      deleteProject,
      duplicateProject,
      restoreSampleProjects,
      reanalyzeProject,
      submitRawClientMessage,
      updateProjectExtraction,
      submitBriefForAnalysis,
      ensureClarificationSession,
      regenerateClarificationQuestions,
      updateClarificationAnswer,
      saveClarificationProgress,
      completeClarificationSession,
      ensureGeneratedBrief,
      regenerateGeneratedBrief,
      updateGeneratedBrief,
      toggleDeliverableStatus,
    }),
    [
      draft,
      draftSavedAt,
      editingProjectId,
      projects,
      activeProject,
      isProjectsLoading,
      projectSyncError,
      clearProjectSyncError,
      loadSupabaseProjects,
      analyzingProjectIds,
      questionsLoadingIds,
      briefLoadingIds,
      saveDraft,
      clearDraft,
      selectProject,
      startEditingProject,
      deleteProject,
      duplicateProject,
      restoreSampleProjects,
      reanalyzeProject,
      submitRawClientMessage,
      updateProjectExtraction,
      submitBriefForAnalysis,
      ensureClarificationSession,
      regenerateClarificationQuestions,
      updateClarificationAnswer,
      saveClarificationProgress,
      completeClarificationSession,
      ensureGeneratedBrief,
      regenerateGeneratedBrief,
      updateGeneratedBrief,
      toggleDeliverableStatus,
    ],
  );

  return (
    <ProjectBriefContext.Provider value={value}>
      {children}
    </ProjectBriefContext.Provider>
  );
}

/**
 * Isolates project state and persistence per session identity:
 * - Authenticated user -> Supabase PostgreSQL (via RLS) + per-user localStorage backup
 * - Guest Demo user    -> browser localStorage only (never reads/writes Supabase)
 * - Signed out/loading -> empty in-memory state
 */
export function ProjectBriefProvider({ children }: { children: ReactNode }) {
  const { mode, authUser, isLoading } = useAuth();

  const scopeKey = isLoading
    ? 'loading'
    : mode === 'authenticated' && authUser?.id
      ? `user:${authUser.id}`
      : mode === 'guest'
        ? 'guest'
        : 'none';

  return (
    <ScopedProjectBriefProvider key={scopeKey} scopeKey={scopeKey}>
      {children}
    </ScopedProjectBriefProvider>
  );
}
