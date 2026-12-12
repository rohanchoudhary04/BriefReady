import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import type { ScopeItem } from '@/types/generatedBrief';

interface BriefScopeSectionProps {
  inScope: ScopeItem[];
  outOfScope: ScopeItem[];
}

export function BriefScopeSection({
  inScope,
  outOfScope,
}: BriefScopeSectionProps) {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card className="print-section flex h-full flex-col">
        <CardHeader className="border-b border-[#E2E8F0]">
          <div className="flex items-center justify-between gap-2">
            <CardTitle>In Scope</CardTitle>
            <Badge variant="success">{inScope.length} confirmed</Badge>
          </div>
          <CardDescription>
            Capabilities explicitly confirmed from your brief and clarification
            answers.
          </CardDescription>
        </CardHeader>

        <CardContent className="pt-5">
          <ul className="space-y-3">
            {inScope.map((item) => (
              <li
                key={item.id}
                className="flex items-start gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]/80 p-3.5"
              >
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#16A34A]"
                  aria-hidden="true"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-[#172033]">
                      {item.title}
                    </p>
                    <Badge variant="neutral">{item.source}</Badge>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
                    {item.detail}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <Card className="print-section flex h-full flex-col">
        <CardHeader className="border-b border-[#E2E8F0]">
          <div className="flex items-center justify-between gap-2">
            <CardTitle>Out of Scope / Not Yet Confirmed</CardTitle>
            <Badge variant={outOfScope.length > 0 ? 'warning' : 'success'}>
              {outOfScope.length} items
            </Badge>
          </div>
          <CardDescription>
            Deferred items, skipped questions, or unconfirmed areas requiring
            sign-off.
          </CardDescription>
        </CardHeader>

        <CardContent className="pt-5">
          {outOfScope.length === 0 ? (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900">
              No unconfirmed or excluded scope items remain in the current brief.
            </div>
          ) : (
            <ul className="space-y-3">
              {outOfScope.map((item) => (
                <li
                  key={item.id}
                  className="flex items-start gap-3 rounded-xl border border-[#E2E8F0] bg-white p-3.5"
                >
                  <AlertCircle
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#F59E0B]"
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-[#172033]">
                        {item.title}
                      </p>
                      <Badge variant="warning">{item.source}</Badge>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
                      {item.detail}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
