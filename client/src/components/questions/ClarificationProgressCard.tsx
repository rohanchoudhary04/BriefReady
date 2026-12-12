import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

interface ClarificationProgressCardProps {
  total: number;
  answered: number;
  engineLabel: string;
}

export function ClarificationProgressCard({
  total,
  answered,
  engineLabel,
}: ClarificationProgressCardProps) {
  const remaining = Math.max(0, total - answered);
  const percentage = total > 0 ? Math.round((answered / total) * 100) : 100;

  return (
    <Card>
      <CardHeader className="pb-4">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <CardTitle>Clarification Progress</CardTitle>
              <Badge variant={percentage === 100 ? 'success' : 'default'}>
                {percentage}% Complete
              </Badge>
            </div>
            <CardDescription className="mt-1">
              Answers update progress automatically and stay saved per project.
            </CardDescription>
          </div>
          <Badge variant="neutral" className="self-start sm:self-auto">
            {engineLabel}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
          <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3">
            <p className="text-[11px] font-medium text-[#64748B]">
              Total Questions
            </p>
            <p className="mt-0.5 text-xl font-semibold text-[#172033]">
              {total}
            </p>
          </div>

          <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3">
            <p className="text-[11px] font-medium text-[#16A34A]">Answered</p>
            <p className="mt-0.5 text-xl font-semibold text-[#172033]">
              {answered}
            </p>
          </div>

          <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3">
            <p className="text-[11px] font-medium text-[#F59E0B]">Remaining</p>
            <p className="mt-0.5 text-xl font-semibold text-[#172033]">
              {remaining}
            </p>
          </div>
        </div>

        <div
          className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100"
          role="progressbar"
          aria-valuenow={percentage}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Clarification questionnaire completion"
        >
          <div
            className="h-full rounded-full bg-[#635BFF] transition-all duration-300"
            style={{ width: `${percentage}%` }}
          />
        </div>
      </CardContent>
    </Card>
  );
}
