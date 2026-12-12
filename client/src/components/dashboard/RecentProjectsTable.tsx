import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Eye,
  FilePlus2,
  FolderOpen,
  FolderSearch,
  RotateCcw,
  Search,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Input } from '@/components/ui/input';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import {
  type SampleProjectItem,
  type SampleProjectStatus,
} from '@/data/sampleProjects';
import { useAuth } from '@/hooks/useAuth';
import { useProjectBrief } from '@/hooks/useProjectBrief';
import { useWorkspaceSearch } from '@/hooks/useWorkspaceSearch';
import { cn } from '@/lib/utils';
import { ProjectActionMenu } from './ProjectActionMenu';

interface RecentProjectsTableProps {
  projects: SampleProjectItem[];
  title?: string;
  description?: string;
  onViewProject: (project: SampleProjectItem) => void;
  onEditProject: (project: SampleProjectItem) => void;
  onDuplicateProject: (project: SampleProjectItem) => void;
  onDeleteProject: (project: SampleProjectItem) => void;
  onRestoreDemoProjects?: () => void;
}

type StatusFilter = 'All' | SampleProjectStatus;

const statusFilters: StatusFilter[] = [
  'All',
  'Completed',
  'In Progress',
  'Needs Clarification',
];

const statusBadgeVariant: Record<
  SampleProjectStatus,
  'success' | 'default' | 'warning'
> = {
  Completed: 'success',
  'In Progress': 'default',
  'Needs Clarification': 'warning',
};

export function RecentProjectsTable({
  projects,
  title = 'Recent Projects',
  description = 'Click View to inspect requirement details, or use the menu to edit, duplicate, or delete a project.',
  onViewProject,
  onEditProject,
  onDuplicateProject,
  onDeleteProject,
  onRestoreDemoProjects,
}: RecentProjectsTableProps) {
  const { isGuest } = useAuth();
  const { isProjectsLoading } = useProjectBrief();
  const { searchQuery, setSearchQuery, clearSearch } = useWorkspaceSearch();
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All');

  const hasDemoProjects = projects.some((project) => project.isSampleDemo);

  const filteredProjects = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return projects.filter((project) => {
      const matchesStatus =
        statusFilter === 'All' || project.status === statusFilter;
      const matchesQuery =
        query.length === 0 ||
        project.name.toLowerCase().includes(query) ||
        project.category.toLowerCase().includes(query) ||
        project.status.toLowerCase().includes(query);

      return matchesStatus && matchesQuery;
    });
  }, [projects, searchQuery, statusFilter]);

  return (
    <Card>
      <CardHeader className="border-b border-[#E2E8F0] pb-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <CardTitle>{title}</CardTitle>
              <Badge variant="neutral">
                {projects.length}{' '}
                {projects.length === 1 ? 'Project' : 'Projects'}
              </Badge>
              {hasDemoProjects && (
                <Badge variant="neutral">Includes Sample Demo</Badge>
              )}
            </div>
            <CardDescription className="mt-1">{description}</CardDescription>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {statusFilters.map((filter) => (
              <button
                key={filter}
                type="button"
                onClick={() => setStatusFilter(filter)}
                className={cn(
                  'rounded-lg px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer',
                  statusFilter === filter
                    ? 'bg-[#635BFF] text-white'
                    : 'bg-[#F8FAFC] text-[#64748B] hover:bg-slate-100 hover:text-[#172033]',
                )}
              >
                {filter}
              </button>
            ))}
          </div>
        </div>

        {/* Mobile search input (desktop uses Header search bar) */}
        <div className="mt-3 md:hidden">
          <Input
            type="search"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Search projects..."
            aria-label="Filter recent projects"
            leftIcon={<Search className="h-4 w-4" />}
            className="h-9 bg-[#F8FAFC]"
          />
        </div>
      </CardHeader>

      <CardContent className="p-0">
        {isProjectsLoading && projects.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 px-6 py-12 text-center">
            <LoadingSpinner size="md" />
            <div className="space-y-1">
              <p className="text-sm font-medium text-[#172033]">
                Loading your projects...
              </p>
              <p className="text-xs text-[#64748B]">
                Fetching saved project briefs from your Supabase workspace.
              </p>
            </div>
          </div>
        ) : projects.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={FolderOpen}
              title="No projects yet"
              description="You don't have any projects yet. Create a new project brief from a client message to get started."
              action={
                <Button asChild size="sm">
                  <Link to="/app/new">
                    <FilePlus2 className="h-4 w-4" aria-hidden="true" />
                    Create New Brief
                  </Link>
                </Button>
              }
              secondaryAction={
                isGuest && onRestoreDemoProjects ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={onRestoreDemoProjects}
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    Restore Sample Projects
                  </Button>
                ) : undefined
              }
            />
          </div>
        ) : filteredProjects.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={FolderSearch}
              title="No matching projects"
              description="No projects match your current search or status filter."
              action={
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    clearSearch();
                    setStatusFilter('All');
                  }}
                >
                  Reset Filters
                </Button>
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-semibold tracking-wider text-[#64748B] uppercase">
                  <th className="px-5 py-3 sm:px-6">Project Name</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Requirements</th>
                  <th className="px-4 py-3">Last Updated</th>
                  <th className="px-5 py-3 text-right sm:px-6">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-sm">
                {filteredProjects.map((project) => {
                  const pct = Math.round(
                    (project.confirmedCount / project.totalRequirements) * 100,
                  );

                  return (
                    <tr
                      key={project.id}
                      className="transition-colors hover:bg-[#F8FAFC]/80"
                    >
                      <td className="px-5 py-4 sm:px-6">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-medium text-[#172033]">
                            {project.name}
                          </p>
                          {project.isSampleDemo && (
                            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-[#64748B]">
                              Demo
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-xs text-[#64748B]">
                          {project.category}
                        </p>
                      </td>

                      <td className="px-4 py-4">
                        <Badge variant={statusBadgeVariant[project.status]}>
                          {project.status}
                        </Badge>
                      </td>

                      <td className="px-4 py-4">
                        <div className="w-40 space-y-1.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-medium text-[#172033]">
                              {project.confirmedCount}/{project.totalRequirements}{' '}
                              confirmed
                            </span>
                            <span className="text-[#64748B]">{pct}%</span>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                            <div
                              className="h-full rounded-full bg-[#635BFF]"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-4 text-xs text-[#64748B]">
                        {project.lastUpdated}
                      </td>

                      <td className="px-5 py-4 text-right sm:px-6">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => onViewProject(project)}
                          >
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            View
                          </Button>
                          <ProjectActionMenu
                            project={project}
                            onEdit={onEditProject}
                            onDuplicate={onDuplicateProject}
                            onDelete={onDeleteProject}
                          />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
