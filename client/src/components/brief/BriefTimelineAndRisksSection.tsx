import { CalendarClock, ShieldAlert } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import type { GeneratedProjectBrief } from '@/types/generatedBrief';

interface BriefTimelineAndRisksSectionProps {
  timelineSection: GeneratedProjectBrief['timelineSection'];
  risksAndOpenQuestions: GeneratedProjectBrief['risksAndOpenQuestions'];
}

export function BriefTimelineAndRisksSection({
  timelineSection,
  risksAndOpenQuestions,
}: BriefTimelineAndRisksSectionProps) {
  const { risks, unresolvedRequirements, remainingQuestions, assumptions } =
    risksAndOpenQuestions;

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <Card className="print-section flex h-full flex-col lg:col-span-5">
        <CardHeader className="border-b border-[#E2E8F0]">
          <div className="flex items-center gap-2">
            <CalendarClock
              className="h-4.5 w-4.5 text-[#635BFF]"
              aria-hidden="true"
            />
            <CardTitle>Project Timeline</CardTitle>
          </div>
          <CardDescription>
            Expected duration and client-provided milestone notes.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4 pt-5">
          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
            <p className="text-xs font-medium text-[#64748B]">
              Expected Project Duration
            </p>
            <p className="mt-1 text-base font-semibold text-[#172033]">
              {timelineSection.expectedDuration}
            </p>
          </div>

          <div>
            <p className="text-xs font-semibold tracking-wider text-[#64748B] uppercase">
              Milestones
            </p>
            <ul className="mt-2 space-y-1.5 text-xs text-[#172033]">
              {timelineSection.milestones.map((item) => (
                <li key={item}>• {item}</li>
              ))}
            </ul>
          </div>

          <div>
            <p className="text-xs font-semibold tracking-wider text-[#64748B] uppercase">
              Important Deadlines
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
              {timelineSection.deadlines}
            </p>
          </div>
        </CardContent>
      </Card>

      <Card className="print-section flex h-full flex-col lg:col-span-7">
        <CardHeader className="border-b border-[#E2E8F0]">
          <div className="flex items-center gap-2">
            <ShieldAlert
              className="h-4.5 w-4.5 text-[#DC2626]"
              aria-hidden="true"
            />
            <CardTitle>Risks &amp; Open Questions</CardTitle>
          </div>
          <CardDescription>
            Remaining items requiring client confirmation before engineering
            sign-off.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4 pt-5 text-xs">
          {risks.length > 0 && (
            <div>
              <p className="font-semibold tracking-wider text-[#64748B] uppercase">
                Identified Risks ({risks.length})
              </p>
              <ul className="mt-2 space-y-2">
                {risks.map((risk) => (
                  <li
                    key={risk.id}
                    className="flex items-start justify-between gap-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3"
                  >
                    <div>
                      <p className="font-semibold text-[#172033]">
                        {risk.title}
                      </p>
                      <p className="mt-0.5 text-[#64748B]">
                        {risk.description}
                      </p>
                    </div>
                    <Badge
                      variant={
                        risk.level === 'High'
                          ? 'danger'
                          : risk.level === 'Medium'
                            ? 'warning'
                            : 'neutral'
                      }
                      className="shrink-0"
                    >
                      {risk.level}
                    </Badge>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {unresolvedRequirements.length > 0 && (
            <div>
              <p className="font-semibold tracking-wider text-[#64748B] uppercase">
                Unresolved Requirements
              </p>
              <ul className="mt-1.5 space-y-1 text-[#172033]">
                {unresolvedRequirements.map((item) => (
                  <li key={item}>• {item}</li>
                ))}
              </ul>
            </div>
          )}

          {remainingQuestions.length > 0 && (
            <div>
              <p className="font-semibold tracking-wider text-[#64748B] uppercase">
                Remaining Clarification Questions
              </p>
              <ul className="mt-1.5 space-y-1 text-[#172033]">
                {remainingQuestions.map((item) => (
                  <li key={item}>• {item}</li>
                ))}
              </ul>
            </div>
          )}

          {assumptions.length > 0 && (
            <div>
              <p className="font-semibold tracking-wider text-[#64748B] uppercase">
                Important Assumptions to Verify
              </p>
              <ul className="mt-1.5 space-y-1 text-[#64748B]">
                {assumptions.map((item) => (
                  <li key={item}>• {item}</li>
                ))}
              </ul>
            </div>
          )}

          {risks.length === 0 &&
            unresolvedRequirements.length === 0 &&
            remainingQuestions.length === 0 &&
            assumptions.length === 0 && (
              <p className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-emerald-900">
                All major clarification points and risks have been resolved.
              </p>
            )}
        </CardContent>
      </Card>
    </div>
  );
}
