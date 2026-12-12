import { useMemo } from 'react';
import { BarChart3 } from 'lucide-react';
import {
  Bar,
  BarChart,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { useProjectBrief } from '@/hooks/useProjectBrief';

export function RequirementClarityCard() {
  const { projects } = useProjectBrief();

  const { totals, clarityBreakdown } = useMemo(() => {
    const sums = projects.reduce(
      (acc, project) => {
        const confirmed = project.analysis.confirmedRequirements.length;
        const missing = project.analysis.missingInformation.length;
        const unclear = project.analysis.unclearRequirements.length;
        return {
          confirmed: acc.confirmed + confirmed,
          missing: acc.missing + missing,
          unclear: acc.unclear + unclear,
          total: acc.total + confirmed + missing + unclear,
        };
      },
      { confirmed: 0, missing: 0, unclear: 0, total: 0 },
    );

    const safePct = (count: number) =>
      sums.total > 0 ? Math.round((count / sums.total) * 100) : 0;

    return {
      totals: sums,
      clarityBreakdown: [
        {
          name: 'Confirmed',
          label: 'Confirmed requirements',
          count: sums.confirmed,
          percent: safePct(sums.confirmed),
          color: '#16A34A',
        },
        {
          name: 'Missing',
          label: 'Missing information',
          count: sums.missing,
          percent: safePct(sums.missing),
          color: '#F59E0B',
        },
        {
          name: 'Unclear',
          label: 'Unclear requirements',
          count: sums.unclear,
          percent: safePct(sums.unclear),
          color: '#DC2626',
        },
      ],
    };
  }, [projects]);

  const hasDemoProjects = projects.some((project) => project.isSampleDemo);

  return (
    <Card className="h-full">
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle>Requirement Clarity Breakdown</CardTitle>
          <Badge variant="neutral">
            {hasDemoProjects ? 'Live + Demo' : 'Live Breakdown'}
          </Badge>
        </div>
        <CardDescription>
          {totals.total > 0
            ? `Distribution across ${totals.total} requirements in ${projects.length} active ${projects.length === 1 ? 'project' : 'projects'}.`
            : 'No project requirements to summarize yet.'}
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-6">
        {totals.total === 0 ? (
          <EmptyState
            icon={BarChart3}
            title="No requirement breakdown yet"
            description="Create a project brief to visualize confirmed, missing, and unclear requirements."
            className="py-8"
          />
        ) : (
          <>
            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={clarityBreakdown}
                  layout="vertical"
                  margin={{ top: 0, right: 16, left: 4, bottom: 0 }}
                >
                  <XAxis type="number" hide />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={76}
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: '#64748B', fontSize: 12 }}
                  />
                  <Tooltip
                    cursor={{ fill: '#F8FAFC' }}
                    contentStyle={{
                      borderRadius: '8px',
                      border: '1px solid #E2E8F0',
                      fontSize: '12px',
                      color: '#172033',
                    }}
                    formatter={(value: number) => [`${value} items`, 'Count']}
                  />
                  <Bar dataKey="count" radius={[0, 6, 6, 0]} barSize={20}>
                    {clarityBreakdown.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="space-y-3.5 border-t border-[#E2E8F0] pt-4">
              {clarityBreakdown.map((item) => (
                <div key={item.name} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#172033]">
                      {item.label}
                    </span>
                    <span className="text-[#64748B]">
                      <strong className="font-semibold text-[#172033]">
                        {item.count}
                      </strong>{' '}
                      ({item.percent}%)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${item.percent}%`,
                        backgroundColor: item.color,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
