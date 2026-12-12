import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  toProjectSummaryItem,
  type SampleProjectItem,
} from '@/data/sampleProjects';
import { useProjectBrief } from '@/hooks/useProjectBrief';

export interface ProjectActionToast {
  id: number;
  message: string;
}

export function useProjectWorkspaceActions() {
  const navigate = useNavigate();
  const {
    projects,
    selectProject,
    startEditingProject,
    duplicateProject,
    deleteProject,
    restoreSampleProjects,
  } = useProjectBrief();

  const [selectedProject, setSelectedProject] =
    useState<SampleProjectItem | null>(null);
  const [projectToDelete, setProjectToDelete] =
    useState<SampleProjectItem | null>(null);
  const [toast, setToast] = useState<ProjectActionToast | null>(null);
  const timerRef = useRef<number | null>(null);

  const projectItems = useMemo(
    () => projects.map(toProjectSummaryItem),
    [projects],
  );

  const showToast = useCallback((message: string) => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    setToast({ id: Date.now(), message });
    timerRef.current = window.setTimeout(() => {
      setToast(null);
      timerRef.current = null;
    }, 4500);
  }, []);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const dismissToast = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setToast(null);
  }, []);

  const handleViewProject = useCallback(
    (project: SampleProjectItem) => {
      selectProject(project.id);
      setSelectedProject(project);
    },
    [selectProject],
  );

  const handleEditProject = useCallback(
    (project: SampleProjectItem) => {
      selectProject(project.id);
      startEditingProject(project.id);
      navigate('/app/new');
    },
    [selectProject, startEditingProject, navigate],
  );

  const handleDuplicateProject = useCallback(
    async (project: SampleProjectItem) => {
      const duplicated = await duplicateProject(project.id);
      if (duplicated) {
        showToast(
          `Duplicated "${project.name}" as "${duplicated.brief.projectName}".`,
        );
      }
    },
    [duplicateProject, showToast],
  );

  const handleRequestDelete = useCallback((project: SampleProjectItem) => {
    setProjectToDelete(project);
  }, []);

  const handleCancelDelete = useCallback(() => {
    setProjectToDelete(null);
  }, []);

  const handleConfirmDelete = useCallback(
    async (project: SampleProjectItem) => {
      const deleted = await deleteProject(project.id);
      setProjectToDelete(null);
      if (!deleted) {
        return;
      }
      if (selectedProject?.id === project.id) {
        setSelectedProject(null);
      }
      showToast(`Project "${project.name}" deleted successfully.`);
    },
    [deleteProject, selectedProject, showToast],
  );

  const handleRestoreDemoProjects = useCallback(() => {
    restoreSampleProjects();
    showToast('Sample Guest Demo projects restored.');
  }, [restoreSampleProjects, showToast]);

  return {
    projectItems,
    selectedProject,
    setSelectedProject,
    projectToDelete,
    toast,
    dismissToast,
    handleViewProject,
    handleEditProject,
    handleDuplicateProject,
    handleRequestDelete,
    handleCancelDelete,
    handleConfirmDelete,
    handleRestoreDemoProjects,
  };
}
