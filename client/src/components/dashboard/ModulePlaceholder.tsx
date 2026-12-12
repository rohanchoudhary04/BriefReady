import { type LucideIcon } from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

interface ModulePlaceholderProps {
  title: string;
  description: string;
  phaseLabel: string;
  icon: LucideIcon;
  highlights: string[];
}

/**
 * Reusable module scaffold wrapped in PageContainer before full feature
 * implementation in subsequent phases.
 */
export function ModulePlaceholder({
  title,
  description,
  phaseLabel,
  icon: Icon,
  highlights,
}: ModulePlaceholderProps) {
  return (
    <PageContainer title={title} description={description}>
      <Card>
        <CardHeader className="flex flex-row items-start justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#E2E8F0] bg-[#635BFF]/10 text-[#635BFF]">
              <Icon className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <CardTitle>{title}</CardTitle>
              <CardDescription className="mt-1">{description}</CardDescription>
            </div>
          </div>
          <Badge variant="default">{phaseLabel}</Badge>
        </CardHeader>
        <CardContent>
          <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
            <p className="text-xs font-semibold tracking-wider text-[#64748B] uppercase">
              Planned Capabilities
            </p>
            <ul className="mt-3 grid gap-2.5 sm:grid-cols-2">
              {highlights.map((item) => (
                <li
                  key={item}
                  className="flex items-center gap-2 text-sm text-[#172033]"
                >
                  <span
                    className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#635BFF]"
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </CardContent>
      </Card>
    </PageContainer>
  );
}
