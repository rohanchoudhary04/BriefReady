import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import {
  ProjectWorkspaceOverlays,
  RecentProjectsTable,
} from '@/components/dashboard';
import { PageContainer } from '@/components/layout/PageContainer';
import { Button } from '@/components/ui/button';
import { useProjectWorkspaceActions } from '@/hooks/useProjectWorkspaceActions';

export function ProjectsPage() {
  const {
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
  } = useProjectWorkspaceActions();

  return (
    <PageContainer
      title="My Projects"
      description="Inspect saved and demo projects, filter by clarification status, edit, duplicate, or delete."
      actions={
        <Button asChild size="sm">
          <Link to="/app/new">
            <Plus className="h-4 w-4" aria-hidden="true" />
            Create New Brief
          </Link>
        </Button>
      }
    >
      <RecentProjectsTable
        title="All Projects"
        description="Click View to inspect requirement details, or use the action menu to edit, duplicate, or delete."
        projects={projectItems}
        onViewProject={handleViewProject}
        onEditProject={handleEditProject}
        onDuplicateProject={handleDuplicateProject}
        onDeleteProject={handleRequestDelete}
        onRestoreDemoProjects={handleRestoreDemoProjects}
      />

      <ProjectWorkspaceOverlays
        selectedProject={selectedProject}
        onCloseQuickView={() => setSelectedProject(null)}
        projectToDelete={projectToDelete}
        onCancelDelete={handleCancelDelete}
        onConfirmDelete={handleConfirmDelete}
        toast={toast}
        onDismissToast={dismissToast}
      />
    </PageContainer>
  );
}
