import { CheckCircle2, X } from 'lucide-react';
import type { SampleProjectItem } from '@/data/sampleProjects';
import type { ProjectActionToast } from '@/hooks/useProjectWorkspaceActions';
import { DeleteProjectModal } from './DeleteProjectModal';
import { ProjectQuickViewModal } from './ProjectQuickViewModal';

interface ProjectWorkspaceOverlaysProps {
  selectedProject: SampleProjectItem | null;
  onCloseQuickView: () => void;
  projectToDelete: SampleProjectItem | null;
  onCancelDelete: () => void;
  onConfirmDelete: (project: SampleProjectItem) => void;
  toast: ProjectActionToast | null;
  onDismissToast: () => void;
}

export function ProjectWorkspaceOverlays({
  selectedProject,
  onCloseQuickView,
  projectToDelete,
  onCancelDelete,
  onConfirmDelete,
  toast,
  onDismissToast,
}: ProjectWorkspaceOverlaysProps) {
  return (
    <>
      <ProjectQuickViewModal
        project={selectedProject}
        onClose={onCloseQuickView}
      />

      <DeleteProjectModal
        project={projectToDelete}
        onCancel={onCancelDelete}
        onConfirm={onConfirmDelete}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed right-4 bottom-4 z-50 flex max-w-sm items-center gap-2.5 rounded-xl border border-emerald-200 bg-white px-4 py-3 text-xs font-medium text-[#172033] shadow-[var(--shadow-elevated)] sm:right-6 sm:bottom-6"
        >
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-[#16A34A]">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="flex-1 leading-relaxed">{toast.message}</span>
          <button
            type="button"
            onClick={onDismissToast}
            className="rounded-md p-1 text-[#64748B] transition-colors hover:bg-slate-100 hover:text-[#172033] cursor-pointer"
            aria-label="Dismiss notification"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}
    </>
  );
}
