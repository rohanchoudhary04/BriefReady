import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import type { UnclearRequirementItem } from '@/types/brief';

interface UnclearRequirementsSectionProps {
  items: UnclearRequirementItem[];
}

export function UnclearRequirementsSection({
  items,
}: UnclearRequirementsSectionProps) {
  return (
    <Card>
      <CardHeader className="border-b border-[#E2E8F0]">
        <div className="flex items-center justify-between gap-2">
          <CardTitle>Unclear Requirements</CardTitle>
          <Badge variant={items.length > 0 ? 'default' : 'success'}>
            {items.length} flagged
          </Badge>
        </div>
        <CardDescription>
          Vague or subjective statements that should be turned into measurable
          acceptance criteria.
        </CardDescription>
      </CardHeader>

      <CardContent className="pt-5">
        {items.length === 0 ? (
          <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900">
            <CheckCircle2
              className="h-4.5 w-4.5 shrink-0 text-[#16A34A]"
              aria-hidden="true"
            />
            <span>
              No common vague phrases were detected in your description,
              objectives, or feature list.
            </span>
          </div>
        ) : (
          <ul className="space-y-4">
            {items.map((item) => (
              <li
                key={item.id}
                className="space-y-3 rounded-xl border border-[#E2E8F0] bg-white p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5145E5]">
                    <AlertCircle className="h-4 w-4" aria-hidden="true" />
                    Vague Expression: {item.vagueTerm}
                  </span>
                  <Badge variant="default">Needs Precision</Badge>
                </div>

                <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3">
                  <p className="text-[11px] font-semibold tracking-wider text-[#64748B] uppercase">
                    Original Statement
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#172033]">
                    &ldquo;{item.originalStatement}&rdquo;
                  </p>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <p className="text-[11px] font-semibold tracking-wider text-[#64748B] uppercase">
                      Why It Is Unclear
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
                      {item.whyItIsUnclear}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold tracking-wider text-[#16A34A] uppercase">
                      Suggested Clarification
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-[#172033]">
                      {item.suggestedClarification}
                    </p>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
