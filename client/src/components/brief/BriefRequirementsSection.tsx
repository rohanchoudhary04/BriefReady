import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import type { PriorityLevel } from '@/types/brief';
import type {
  FunctionalRequirementItem,
  NonFunctionalRequirementItem,
} from '@/types/generatedBrief';

interface BriefRequirementsSectionProps {
  functional: FunctionalRequirementItem[];
  nonFunctional: NonFunctionalRequirementItem[];
}

const priorityVariant: Record<PriorityLevel, 'danger' | 'warning' | 'neutral'> =
  {
    High: 'danger',
    Medium: 'warning',
    Low: 'neutral',
  };

export function BriefRequirementsSection({
  functional,
  nonFunctional,
}: BriefRequirementsSectionProps) {
  return (
    <div className="space-y-6">
      <Card className="print-section">
        <CardHeader className="border-b border-[#E2E8F0]">
          <div className="flex items-center justify-between gap-2">
            <CardTitle>Functional Requirements</CardTitle>
            <Badge variant="default">{functional.length} items</Badge>
          </div>
          <CardDescription>
            Numbered functional capabilities compiled from expected features and
            clarification responses.
          </CardDescription>
        </CardHeader>

        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-semibold tracking-wider text-[#64748B] uppercase">
                  <th className="px-5 py-3 sm:px-6">ID</th>
                  <th className="px-4 py-3">Requirement</th>
                  <th className="px-4 py-3">Description</th>
                  <th className="px-4 py-3">Priority</th>
                  <th className="px-5 py-3 text-right sm:px-6">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-sm">
                {functional.map((req) => (
                  <tr key={req.id} className="align-top">
                    <td className="px-5 py-3.5 font-mono text-xs font-semibold text-[#5145E5] sm:px-6">
                      {req.code}
                    </td>
                    <td className="px-4 py-3.5 font-medium text-[#172033]">
                      {req.name}
                    </td>
                    <td className="px-4 py-3.5 text-xs leading-relaxed text-[#64748B]">
                      {req.description}
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge variant={priorityVariant[req.priority]}>
                        {req.priority}
                      </Badge>
                    </td>
                    <td className="px-5 py-3.5 text-right sm:px-6">
                      <Badge
                        variant={
                          req.status === 'Confirmed' ? 'success' : 'warning'
                        }
                      >
                        {req.status}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <Card className="print-section">
        <CardHeader className="border-b border-[#E2E8F0]">
          <CardTitle>Non-Functional Requirements</CardTitle>
          <CardDescription>
            Quality attributes marked Confirmed only when supported by explicit
            user input.
          </CardDescription>
        </CardHeader>

        <CardContent className="pt-5">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {nonFunctional.map((item) => (
              <div
                key={item.id}
                className="flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]/70 p-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-[#172033]">
                      {item.category}
                    </p>
                    <Badge
                      variant={
                        item.status === 'Confirmed'
                          ? 'success'
                          : item.status === 'To be confirmed' ||
                              item.status === 'Needs clarification'
                            ? 'warning'
                            : 'neutral'
                      }
                    >
                      {item.status}
                    </Badge>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[#64748B]">
                    {item.specification}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
