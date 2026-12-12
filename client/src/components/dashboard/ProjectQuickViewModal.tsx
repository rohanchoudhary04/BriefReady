import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  HelpCircle,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { type SampleProjectItem } from '@/data/sampleProjects';
import { useProjectBrief } from '@/hooks/useProjectBrief';

interface ProjectQuickViewModalProps {
  project: SampleProjectItem | null;
  onClose: () => void;
}

const statusVariant = {
  Completed: 'success',
  'In Progress': 'default',
  'Needs Clarification': 'warning',
} as const;

export function ProjectQuickViewModal({
  project,
  onClose,
}: ProjectQuickViewModalProps) {
  const { selectProject } = useProjectBrief();

  if (!project) return null;

  const handleNavigate = () => {
    selectProject(project.id);
    onClose();
  };

  return (
    <Modal
      open={Boolean(project)}
      onOpenChange={(open) => !open && onClose()}
      title={project.name}
      description={`${project.category} · Updated ${project.lastUpdated}`}
      size="md"
      footer={
        <div className="flex w-full flex-wrap items-center justify-between gap-2">
          <Button variant="outline" size="sm" onClick={onClose}>
            Close
          </Button>
          <div className="flex flex-wrap items-center gap-2">
            <Button asChild variant="outline" size="sm">
              <Link to="/app/analysis" onClick={handleNavigate}>
                AI Analysis
              </Link>
            </Button>
            <Button asChild size="sm">
              <Link to={project.route} onClick={handleNavigate}>
                Open Project Stage
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge variant={statusVariant[project.status]}>{project.status}</Badge>
          <span className="text-xs font-medium text-[#64748B]">
            {project.isSampleDemo ? 'Sample Demo Project' : 'Saved Project'} ·
            Clarity {project.clarityScore}%
          </span>
        </div>

        <p className="text-sm leading-relaxed text-[#64748B]">
          {project.summary}
        </p>

        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3">
            <div className="flex items-center gap-1.5 text-xs font-medium text-[#16A34A]">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              Confirmed
            </div>
            <p className="mt-1 text-lg font-semibold text-[#172033]">
              {project.confirmedCount}
            </p>
          </div>

          <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3">
            <div className="flex items-center gap-1.5 text-xs font-medium text-[#F59E0B]">
              <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
              Missing
            </div>
            <p className="mt-1 text-lg font-semibold text-[#172033]">
              {project.missingCount}
            </p>
          </div>

          <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3">
            <div className="flex items-center gap-1.5 text-xs font-medium text-[#DC2626]">
              <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
              Unclear
            </div>
            <p className="mt-1 text-lg font-semibold text-[#172033]">
              {project.unclearCount}
            </p>
          </div>
        </div>
      </div>
    </Modal>
  );
}
