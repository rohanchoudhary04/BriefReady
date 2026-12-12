import { ShieldAlert, ShieldCheck } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import type { PriorityLevel, ProjectRiskItem } from '@/types/brief';

interface PotentialRisksSectionProps {
  items: ProjectRiskItem[];
}

const riskBadgeVariant: Record<
  PriorityLevel,
  'danger' | 'warning' | 'neutral'
> = {
  High: 'danger',
  Medium: 'warning',
  Low: 'neutral',
};

export function PotentialRisksSection({ items }: PotentialRisksSectionProps) {
  return (
    <Card>
      <CardHeader className="border-b border-[#E2E8F0]">
        <div className="flex items-center justify-between gap-2">
          <CardTitle>Potential Project Risks</CardTitle>
          <Badge variant={items.length > 0 ? 'danger' : 'success'}>
            {items.length} identified
          </Badge>
        </div>
        <CardDescription>
          Delivery and scope risks derived directly from the missing and unclear
          details detected above.
        </CardDescription>
      </CardHeader>

      <CardContent className="pt-5">
        {items.length === 0 ? (
          <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900">
            <ShieldCheck
              className="h-4.5 w-4.5 shrink-0 text-[#16A34A]"
              aria-hidden="true"
            />
            <span>
              No major requirement risks were flagged based on the current
              inputs.
            </span>
          </div>
        ) : (
          <ul className="space-y-3">
            {items.map((risk) => (
              <li
                key={risk.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:flex-row sm:items-start"
              >
                <div className="flex items-start gap-3">
                  <ShieldAlert
                    className="mt-0.5 h-4.5 w-4.5 shrink-0 text-[#DC2626]"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-sm font-semibold text-[#172033]">
                      {risk.title}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
                      {risk.description}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2 self-start">
                  <Badge variant="neutral">{risk.relatedTo}</Badge>
                  <Badge variant={riskBadgeVariant[risk.level]}>
                    {risk.level} Risk
                  </Badge>
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
