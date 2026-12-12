import { useMemo } from 'react';
import {
  FileCheck2,
  FolderKanban,
  HelpCircle,
  Sparkles,
  type LucideIcon,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import {
  deriveProjectStatus,
  type DashboardStatMetric,
} from '@/data/sampleProjects';
import { useProjectBrief } from '@/hooks/useProjectBrief';
import { cn } from '@/lib/utils';

const statMeta: Record<
  string,
  { icon: LucideIcon; iconBg: string; iconColor: string }
> = {
  'total-projects': {
    icon: FolderKanban,
    iconBg: 'bg-[#635BFF]/10',
    iconColor: 'text-[#635BFF]',
  },
  'completed-briefs': {
    icon: FileCheck2,
    iconBg: 'bg-emerald-50',
    iconColor: 'text-[#16A34A]',
  },
  'pending-clarifications': {
    icon: HelpCircle,
    iconBg: 'bg-amber-50',
    iconColor: 'text-[#F59E0B]',
  },
  'avg-clarity': {
    icon: Sparkles,
    iconBg: 'bg-indigo-50',
    iconColor: 'text-[#635BFF]',
  },
};

export function StatsGrid() {
  const { projects } = useProjectBrief();

  const stats: DashboardStatMetric[] = useMemo(() => {
    const totalCount = projects.length;
    const completedCount = projects.filter(
      (project) => deriveProjectStatus(project) === 'Completed',
    ).length;
    const pendingCount = totalCount - completedCount;
    const avgClarity =
      totalCount > 0
        ? Math.round(
            projects.reduce(
              (sum, project) => sum + project.analysis.completenessScore,
              0,
            ) / totalCount,
          )
        : 0;

    return [
      {
        id: 'total-projects',
        label: 'Total Projects',
        value: String(totalCount),
        helper:
          totalCount === 0
            ? 'No projects in workspace'
            : 'Saved & demo workspace briefs',
      },
      {
        id: 'completed-briefs',
        label: 'Completed Briefs',
        value: String(completedCount),
        helper: 'Ready for handoff',
      },
      {
        id: 'pending-clarifications',
        label: 'Pending Clarifications',
        value: String(pendingCount),
        helper: 'In analysis or clarification',
      },
      {
        id: 'avg-clarity',
        label: 'Average Requirement Clarity',
        value: `${avgClarity}%`,
        helper:
          totalCount === 0
            ? 'Create a brief to calculate'
            : 'Across active projects',
      },
    ];
  }, [projects]);

  const hasDemoProjects = projects.some((project) => project.isSampleDemo);

  return (
    <section aria-label="Workspace statistics">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-[#172033]">
          Overview Metrics
        </h3>
        <span className="text-xs font-medium text-[#64748B]">
          {hasDemoProjects ? 'Live + Sample Demo Metrics' : 'Live Workspace Metrics'}
        </span>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => {
          const meta = statMeta[stat.id] ?? statMeta['total-projects'];
          const Icon = meta.icon;

          return (
            <Card key={stat.id} hoverable className="h-full">
              <CardContent className="flex h-full items-start justify-between gap-4 p-5 sm:p-6">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-[#64748B]">
                    {stat.label}
                  </p>
                  <p className="mt-2 text-2xl font-semibold tracking-tight text-[#172033]">
                    {stat.value}
                  </p>
                  <p className="mt-1 text-xs text-[#64748B]">{stat.helper}</p>
                </div>

                <div
                  className={cn(
                    'flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#E2E8F0]',
                    meta.iconBg,
                    meta.iconColor,
                  )}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </section>
  );
}
