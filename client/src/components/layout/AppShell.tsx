import { Outlet, useLocation } from 'react-router-dom';
import { AlertCircle, RefreshCw, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import { useProjectBrief } from '@/hooks/useProjectBrief';
import { useSidebar } from '@/hooks/useSidebar';
import { Header } from './Header';
import { Sidebar } from './Sidebar';

const routeMeta: Record<string, { title: string; subtitle?: string }> = {
  '/app/dashboard': {
    title: 'Dashboard',
    subtitle: "Welcome back! Here's your project overview.",
  },
  '/app/projects': {
    title: 'My Projects',
    subtitle: 'Browse and inspect all sample and active project briefs.',
  },
  '/app/new': {
    title: 'Create New Brief',
    subtitle: 'Enter project ideas or raw client requirements.',
  },
  '/app/analysis': {
    title: 'AI Analysis',
    subtitle: 'Inspect confirmed requirements, gaps, and risky assumptions.',
  },
  '/app/questions': {
    title: 'Clarification Questions',
    subtitle: 'Resolve missing requirement details.',
  },
  '/app/brief': {
    title: 'Generated Project Brief',
    subtitle: 'Structured specification ready for engineering.',
  },
  '/app/deliverables': {
    title: 'Deliverables Checklist',
    subtitle: 'Track project milestones and completion.',
  },
  '/app/settings': {
    title: 'Settings',
    subtitle: 'Workspace preferences and demo status.',
  },
  '/app/help': {
    title: 'Help & Support',
    subtitle: 'Quick guide to BriefReady workflows and guest demo features.',
  },
};

export function AppShell() {
  const { isOpen, open, close } = useSidebar();
  const { pathname } = useLocation();
  const {
    isProjectsLoading,
    projectSyncError,
    clearProjectSyncError,
    refreshProjects,
  } = useProjectBrief();
  const meta = routeMeta[pathname] ?? { title: 'BriefReady Workspace' };

  return (
    <div className="min-h-screen overflow-x-clip bg-[#F8FAFC] text-[#172033]">
      <Sidebar open={isOpen} onClose={close} />
      <div className="flex min-h-screen min-w-0 flex-col lg:pl-64 print:pl-0">
        <Header
          title={meta.title}
          subtitle={meta.subtitle}
          onMenuClick={open}
        />
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {projectSyncError && (
            <div
              role="alert"
              className="mx-auto mb-6 flex max-w-7xl flex-col gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900 shadow-xs sm:flex-row sm:items-center sm:justify-between print:hidden"
            >
              <div className="flex items-start gap-2.5">
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0 text-red-600"
                  aria-hidden="true"
                />
                <div className="space-y-0.5">
                  <p className="font-semibold text-red-950">
                    Cloud sync failed
                  </p>
                  <p className="text-xs leading-relaxed text-red-800">
                    {projectSyncError}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => void refreshProjects()}
                  disabled={isProjectsLoading}
                  className="h-8 border-red-200 bg-white text-red-800 hover:bg-red-100/60"
                >
                  {isProjectsLoading ? (
                    <LoadingSpinner size="sm" />
                  ) : (
                    <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  Retry
                </Button>
                <button
                  type="button"
                  onClick={clearProjectSyncError}
                  aria-label="Dismiss cloud sync error"
                  className="rounded-lg p-1 text-red-700 transition-colors hover:bg-red-100 hover:text-red-900"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}
          <Outlet />
        </main>
      </div>
    </div>
  );
}
