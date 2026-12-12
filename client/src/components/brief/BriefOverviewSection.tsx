import { Calendar, Clock, FileText, Target, Users } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import type { GeneratedBriefOverview } from '@/types/generatedBrief';

interface BriefOverviewSectionProps {
  overview: GeneratedBriefOverview;
}

export function BriefOverviewSection({ overview }: BriefOverviewSectionProps) {
  return (
    <Card className="print-section">
      <CardHeader className="border-b border-[#E2E8F0]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <FileText className="h-4.5 w-4.5 text-[#635BFF]" aria-hidden="true" />
            <CardTitle>Project Overview</CardTitle>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="default">{overview.category}</Badge>
            <Badge variant="neutral">
              <Calendar className="h-3 w-3" aria-hidden="true" />
              Generated {overview.generatedDate}
            </Badge>
          </div>
        </div>
        <CardDescription>
          Core project identity, purpose, target users, and delivery horizon.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-5 pt-5">
        <div>
          <p className="text-xs font-semibold tracking-wider text-[#64748B] uppercase">
            Project Name
          </p>
          <p className="mt-1 text-lg font-semibold text-[#172033]">
            {overview.projectName}
          </p>
        </div>

        <div>
          <p className="text-xs font-semibold tracking-wider text-[#64748B] uppercase">
            Project Description
          </p>
          <p className="mt-1.5 text-sm leading-relaxed text-[#172033]">
            {overview.description}
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
            <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B]">
              <Users className="h-3.5 w-3.5 text-[#635BFF]" aria-hidden="true" />
              Target Audience
            </p>
            <p className="mt-1.5 text-sm font-medium text-[#172033]">
              {overview.targetAudience}
            </p>
          </div>

          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
            <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B]">
              <Target className="h-3.5 w-3.5 text-[#635BFF]" aria-hidden="true" />
              Project Objectives
            </p>
            <p className="mt-1.5 text-sm text-[#172033]">
              {overview.mainObjectives}
            </p>
          </div>

          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
            <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B]">
              <Clock className="h-3.5 w-3.5 text-[#635BFF]" aria-hidden="true" />
              Project Timeline
            </p>
            <p className="mt-1.5 text-sm font-medium text-[#172033]">
              {overview.timeline}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
