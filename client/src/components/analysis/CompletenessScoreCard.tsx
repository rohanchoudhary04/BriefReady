import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import type {
  CompletenessCategoryScore,
  RequirementAnalysisResult,
} from '@/types/brief';

interface CompletenessScoreCardProps {
  analysis: RequirementAnalysisResult;
}

const categoryBadgeVariant: Record<
  CompletenessCategoryScore['status'],
  'success' | 'default' | 'danger'
> = {
  Complete: 'success',
  Partial: 'default',
  Missing: 'danger',
};

export function CompletenessScoreCard({ analysis }: CompletenessScoreCardProps) {
  const score = analysis.completenessScore;
  const breakdown = analysis.categoryBreakdown ?? [];

  const scoreStatus =
    score >= 80
      ? { label: 'Strong Clarity', variant: 'success' as const, bar: '#16A34A' }
      : score >= 55
        ? { label: 'Moderate Clarity', variant: 'default' as const, bar: '#635BFF' }
        : { label: 'Needs Clarification', variant: 'warning' as const, bar: '#F59E0B' };

  return (
    <Card>
      <CardHeader className="pb-4">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <CardTitle>Requirement Completeness Score</CardTitle>
              <Badge variant={scoreStatus.variant}>{scoreStatus.label}</Badge>
            </div>
            <CardDescription className="mt-1">
              Weighted across 7 requirement categories based on confirmation
              status and importance.
            </CardDescription>
          </div>

          <Badge variant="neutral" className="self-start sm:self-auto">
            {analysis.engineLabel}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex items-baseline gap-2">
            <span className="text-4xl font-semibold tracking-tight text-[#172033]">
              {score}%
            </span>
            <span className="text-xs font-medium text-[#64748B]">
              weighted completeness
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs text-[#64748B]">
            <span>
              Confirmed:{' '}
              <strong className="font-semibold text-[#16A34A]">
                {analysis.confirmedRequirements.length}
              </strong>
            </span>
            <span>
              Missing:{' '}
              <strong className="font-semibold text-[#F59E0B]">
                {analysis.missingInformation.length}
              </strong>
            </span>
            <span>
              Unclear:{' '}
              <strong className="font-semibold text-[#635BFF]">
                {analysis.unclearRequirements.length}
              </strong>
            </span>
          </div>
        </div>

        <div
          className="h-3 w-full overflow-hidden rounded-full bg-slate-100"
          role="progressbar"
          aria-valuenow={score}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Requirement completeness score"
        >
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{
              width: `${score}%`,
              backgroundColor: scoreStatus.bar,
            }}
          />
        </div>

        {breakdown.length > 0 && (
          <div className="space-y-2.5 border-t border-[#E2E8F0] pt-4">
            <p className="text-xs font-semibold tracking-wider text-[#64748B] uppercase">
              Explainable Category Breakdown (100% Total Weight)
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              {breakdown.map((cat) => {
                const pct =
                  cat.weight > 0
                    ? Math.round((cat.score / cat.weight) * 100)
                    : 0;
                const barColor =
                  cat.status === 'Complete'
                    ? '#16A34A'
                    : cat.status === 'Partial'
                      ? '#635BFF'
                      : '#DC2626';

                return (
                  <div
                    key={cat.id}
                    className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]/80 p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#172033]">
                        {cat.label}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-[11px] font-medium text-[#172033]">
                          {cat.score}/{cat.weight}%
                        </span>
                        <Badge variant={categoryBadgeVariant[cat.status]}>
                          {cat.status}
                        </Badge>
                      </div>
                    </div>

                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200/70">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: barColor,
                        }}
                      />
                    </div>

                    <p className="mt-1.5 text-[11px] leading-relaxed text-[#64748B]">
                      {cat.explanation}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
