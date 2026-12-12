import { Check } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { cn } from '@/lib/utils';
import type { PriorityLevel } from '@/types/brief';
import type { ProjectFeatureChecklistItem } from '@/types/generatedBrief';

interface BriefFeaturesSectionProps {
  features: ProjectFeatureChecklistItem[];
  onToggleFeature: (featureId: string) => void;
}

const priorityVariant: Record<PriorityLevel, 'danger' | 'warning' | 'neutral'> =
  {
    High: 'danger',
    Medium: 'warning',
    Low: 'neutral',
  };

export function BriefFeaturesSection({
  features,
  onToggleFeature,
}: BriefFeaturesSectionProps) {
  const completedCount = features.filter((f) => f.completed).length;

  return (
    <Card className="print-section">
      <CardHeader className="border-b border-[#E2E8F0]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle>Project Features Checklist</CardTitle>
          <Badge variant="default">
            {completedCount} / {features.length} completed
          </Badge>
        </div>
        <CardDescription>
          Confirmed expected features with priority and implementation tracking.
        </CardDescription>
      </CardHeader>

      <CardContent className="pt-5">
        <ul className="divide-y divide-[#E2E8F0]">
          {features.map((feature) => (
            <li key={feature.id} className="py-3 first:pt-0 last:pb-0">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <button
                  type="button"
                  onClick={() => onToggleFeature(feature.id)}
                  className="flex items-start gap-3 text-left cursor-pointer"
                >
                  <span
                    className={cn(
                      'mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded border transition-colors',
                      feature.completed
                        ? 'border-[#16A34A] bg-[#16A34A] text-white'
                        : 'border-[#CBD5E1] bg-white',
                    )}
                  >
                    {feature.completed && <Check className="h-3 w-3" />}
                  </span>
                  <div>
                    <p
                      className={cn(
                        'text-sm font-medium',
                        feature.completed
                          ? 'text-[#64748B] line-through'
                          : 'text-[#172033]',
                      )}
                    >
                      {feature.name}
                    </p>
                    <p className="mt-0.5 text-xs text-[#64748B]">
                      {feature.description}
                    </p>
                  </div>
                </button>

                <div className="flex shrink-0 items-center gap-2 pl-7 sm:pl-0">
                  <Badge variant={priorityVariant[feature.priority]}>
                    {feature.priority}
                  </Badge>
                  <Badge variant={feature.completed ? 'success' : 'neutral'}>
                    {feature.completed ? 'Completed' : 'Planned'}
                  </Badge>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
