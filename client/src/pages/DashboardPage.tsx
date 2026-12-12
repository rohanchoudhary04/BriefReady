import {
  ProjectWorkspaceOverlays,
  QuickActionsSection,
  RecentProjectsTable,
  RequirementClarityCard,
  StatsGrid,
  WelcomeBanner,
} from '@/components/dashboard';
import { PageContainer } from '@/components/layout/PageContainer';
import { useProjectWorkspaceActions } from '@/hooks/useProjectWorkspaceActions';

export function DashboardPage() {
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
    <PageContainer>
      <WelcomeBanner />

      <StatsGrid />

      <RecentProjectsTable
        projects={projectItems}
        onViewProject={handleViewProject}
        onEditProject={handleEditProject}
        onDuplicateProject={handleDuplicateProject}
        onDeleteProject={handleRequestDelete}
        onRestoreDemoProjects={handleRestoreDemoProjects}
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <RequirementClarityCard />
        </div>
        <div className="lg:col-span-5">
          <QuickActionsSection />
        </div>
      </div>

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
