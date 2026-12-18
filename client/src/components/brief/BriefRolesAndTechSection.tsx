import { Cpu, Users } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import type {
  TechnicalRequirementEntry,
  UserRoleEntry,
} from '@/types/generatedBrief';

interface BriefRolesAndTechSectionProps {
  targetAudience: string;
  roles: UserRoleEntry[];
  technicalRequirements: TechnicalRequirementEntry[];
}

export function BriefRolesAndTechSection({
  targetAudience,
  roles,
  technicalRequirements,
}: BriefRolesAndTechSectionProps) {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card className="print-section flex h-full flex-col">
        <CardHeader className="border-b border-[#E2E8F0]">
          <div className="flex items-center gap-2">
            <Users className="h-4.5 w-4.5 text-[#635BFF]" aria-hidden="true" />
            <CardTitle>User Roles &amp; Audience</CardTitle>
          </div>
          <CardDescription>
            Target audience: <strong className="text-[#172033]">{targetAudience}</strong>
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-3 pt-5">
          {roles.map((role) => (
            <div
              key={role.id}
              className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]/70 p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold text-[#172033]">
                  {role.role}
                </p>
                <Badge
                  variant={
                    role.status === 'Confirmed'
                      ? 'success'
                      : role.status === 'To be confirmed'
                        ? 'warning'
                        : 'neutral'
                  }
                >
                  {role.status}
                </Badge>
              </div>
              <p className="mt-1.5 text-xs text-[#64748B]">
                <strong className="font-medium text-[#172033]">
                  Responsibilities:
                </strong>{' '}
                {role.responsibilities}
              </p>
              <p className="mt-1 text-xs text-[#64748B]">
                <strong className="font-medium text-[#172033]">
                  Permissions:
                </strong>{' '}
                {role.permissions}
              </p>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card className="print-section flex h-full flex-col">
        <CardHeader className="border-b border-[#E2E8F0]">
          <div className="flex items-center gap-2">
            <Cpu className="h-4.5 w-4.5 text-[#635BFF]" aria-hidden="true" />
            <CardTitle>Technical Requirements</CardTitle>
          </div>
          <CardDescription>
            Stack, authentication, database, integrations, and hosting choices
            provided so far.
          </CardDescription>
        </CardHeader>

        <CardContent className="pt-5">
          <dl className="divide-y divide-[#E2E8F0]">
            {technicalRequirements.map((entry) => (
              <div
                key={entry.id}
                className="flex flex-col justify-between gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-start"
              >
                <dt className="text-xs font-semibold text-[#172033] sm:w-44 sm:shrink-0">
                  {entry.area}
                </dt>
                <dd className="flex min-w-0 flex-1 flex-wrap items-start justify-between gap-2 text-xs leading-relaxed text-[#64748B]">
                  <span className="min-w-0 break-words">{entry.value}</span>
                  <Badge
                    variant={
                      entry.status === 'Confirmed'
                        ? 'success'
                        : entry.status === 'To be confirmed'
                          ? 'warning'
                          : 'neutral'
                    }
                    className="shrink-0"
                  >
                    {entry.status}
                  </Badge>
                </dd>
              </div>
            ))}
          </dl>
        </CardContent>
      </Card>
    </div>
  );
}
