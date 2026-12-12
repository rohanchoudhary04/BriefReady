import { AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import type { SampleProjectItem } from '@/data/sampleProjects';

interface DeleteProjectModalProps {
  project: SampleProjectItem | null;
  onCancel: () => void;
  onConfirm: (project: SampleProjectItem) => void;
}

export function DeleteProjectModal({
  project,
  onCancel,
  onConfirm,
}: DeleteProjectModalProps) {
  if (!project) return null;

  return (
    <Modal
      open={Boolean(project)}
      onOpenChange={(open) => {
        if (!open) onCancel();
      }}
      title="Delete this project?"
      description="Are you sure you want to delete this project? This action cannot be undone."
      size="sm"
      footer={
        <>
          <Button type="button" variant="outline" size="sm" onClick={onCancel}>
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            size="sm"
            onClick={() => onConfirm(project)}
          >
            Delete Project
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <div className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50/70 p-3.5">
          <AlertTriangle
            className="mt-0.5 h-4.5 w-4.5 shrink-0 text-[#DC2626]"
            aria-hidden="true"
          />
          <div className="min-w-0 text-xs leading-relaxed text-[#172033]">
            <p className="font-semibold text-[#172033]">{project.name}</p>
            <p className="mt-1 text-[#64748B]">
              All associated data — including the client message, extracted
              requirements, AI analysis, clarification answers, and generated
              project brief — will be permanently deleted.
            </p>
          </div>
        </div>
      </div>
    </Modal>
  );
}
