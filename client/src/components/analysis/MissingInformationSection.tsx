import { CheckCircle2, HelpCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import type { MissingInformationItem, PriorityLevel } from '@/types/brief';

interface MissingInformationSectionProps {
  items: MissingInformationItem[];
}

const priorityBadgeVariant: Record<
  PriorityLevel,
  'danger' | 'warning' | 'neutral'
> = {
  High: 'danger',
  Medium: 'warning',
  Low: 'neutral',
};

export function MissingInformationSection({
  items,
}: MissingInformationSectionProps) {
  return (
    <Card className="flex h-full flex-col">
      <CardHeader className="border-b border-[#E2E8F0]">
        <div className="flex items-center justify-between gap-2">
          <CardTitle>Missing Information</CardTitle>
          <Badge variant={items.length > 0 ? 'warning' : 'success'}>
            {items.length} {items.length === 1 ? 'gap' : 'gaps'}
          </Badge>
        </div>
        <CardDescription>
          Important technical or business areas not yet covered in your project
          details.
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
              All standard requirement areas appear to be addressed in your
              project brief.
            </span>
          </div>
        ) : (
          <ul className="space-y-3">
            {items.map((item) => (
              <li
                key={item.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:flex-row sm:items-start"
              >
                <div className="flex items-start gap-3">
                  <HelpCircle
                    className="mt-0.5 h-4.5 w-4.5 shrink-0 text-[#F59E0B]"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-sm font-semibold text-[#172033]">
                      {item.title}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
                      <strong className="font-medium text-[#172033]">
                        Why it matters:
                      </strong>{' '}
                      {item.whyItMatters}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2 self-start">
                  <Badge variant="neutral">{item.area}</Badge>
                  <Badge variant={priorityBadgeVariant[item.priority]}>
                    {item.priority} Priority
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
