import { CheckCircle2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import type { ConfirmedRequirement } from '@/types/brief';

interface ConfirmedRequirementsSectionProps {
  items: ConfirmedRequirement[];
}

export function ConfirmedRequirementsSection({
  items,
}: ConfirmedRequirementsSectionProps) {
  return (
    <Card className="flex h-full flex-col">
      <CardHeader className="border-b border-[#E2E8F0]">
        <div className="flex items-center justify-between gap-2">
          <CardTitle>Confirmed Requirements</CardTitle>
          <Badge variant="success">{items.length} confirmed</Badge>
        </div>
        <CardDescription>
          Explicitly defined scope, goals, and capabilities extracted from your
          submission.
        </CardDescription>
      </CardHeader>

      <CardContent className="pt-5">
        <ul className="space-y-3">
          {items.map((item) => (
            <li
              key={item.id}
              className="flex flex-col justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]/70 p-4 sm:flex-row sm:items-start"
            >
              <div className="flex items-start gap-3">
                <CheckCircle2
                  className="mt-0.5 h-4.5 w-4.5 shrink-0 text-[#16A34A]"
                  aria-hidden="true"
                />
                <div>
                  <p className="text-sm font-semibold text-[#172033]">
                    {item.title}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
                    {item.description}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2 self-start">
                <Badge variant="neutral">{item.source}</Badge>
                <Badge variant="success">Confirmed</Badge>
              </div>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
