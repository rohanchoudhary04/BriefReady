import { useState } from 'react';
import { Check, CheckCircle2, Plus, Save } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { cn } from '@/lib/utils';
import type { PriorityLevel } from '@/types/brief';
import type {
  DeliverableChecklistItem,
  DeliverablePhase,
} from '@/types/generatedBrief';

interface BriefDeliverablesSectionProps {
  deliverables: DeliverableChecklistItem[];
  onToggleDeliverable: (deliverableId: string) => void;
  onAddDeliverable: (item: DeliverableChecklistItem) => void;
  onSaveProgress: () => void;
  savedMessage: string | null;
}

const PHASES: DeliverablePhase[] = [
  'Discovery & Architecture',
  'Design & UX',
  'Core Engineering',
  'QA & Launch',
];

const priorityVariant: Record<PriorityLevel, 'danger' | 'warning' | 'neutral'> =
  {
    High: 'danger',
    Medium: 'warning',
    Low: 'neutral',
  };

export function BriefDeliverablesSection({
  deliverables,
  onToggleDeliverable,
  onAddDeliverable,
  onSaveProgress,
  savedMessage,
}: BriefDeliverablesSectionProps) {
  const [newTitle, setNewTitle] = useState('');
  const [newPhase, setNewPhase] = useState<DeliverablePhase>('Core Engineering');
  const [newPriority, setNewPriority] = useState<PriorityLevel>('Medium');

  const completedCount = deliverables.filter(
    (d) => d.status === 'Completed',
  ).length;
  const pct =
    deliverables.length > 0
      ? Math.round((completedCount / deliverables.length) * 100)
      : 0;

  const handleAdd = () => {
    const trimmed = newTitle.trim();
    if (!trimmed) return;
    onAddDeliverable({
      id: `del-custom-${Date.now()}`,
      title: trimmed,
      phase: newPhase,
      priority: newPriority,
      status: 'Pending',
      origin: 'Suggested Deliverable',
    });
    setNewTitle('');
  };

  return (
    <Card className="print-section">
      <CardHeader className="border-b border-[#E2E8F0]">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <CardTitle>Deliverables Checklist</CardTitle>
              <Badge variant={pct === 100 ? 'success' : 'default'}>
                {completedCount} / {deliverables.length} Completed ({pct}%)
              </Badge>
            </div>
            <CardDescription className="mt-1">
              Distinguishes explicitly confirmed client requirements from
              suggested engineering deliverables.
            </CardDescription>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            className="no-print self-start sm:self-auto"
            onClick={onSaveProgress}
          >
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            Save Checklist Progress
          </Button>
        </div>

        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-[#16A34A] transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>
      </CardHeader>

      <CardContent className="space-y-5 pt-5">
        {savedMessage && (
          <div
            role="status"
            className="no-print flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-900"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#16A34A]" />
            <span>{savedMessage}</span>
          </div>
        )}

        <ul className="divide-y divide-[#E2E8F0]">
          {deliverables.map((item) => {
            const isCompleted = item.status === 'Completed';
            return (
              <li key={item.id} className="py-3 first:pt-0">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <button
                    type="button"
                    onClick={() => onToggleDeliverable(item.id)}
                    className="flex items-start gap-3 text-left cursor-pointer"
                  >
                    <span
                      className={cn(
                        'mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded border transition-colors',
                        isCompleted
                          ? 'border-[#16A34A] bg-[#16A34A] text-white'
                          : 'border-[#CBD5E1] bg-white',
                      )}
                    >
                      {isCompleted && <Check className="h-3 w-3" />}
                    </span>
                    <div>
                      <p
                        className={cn(
                          'text-sm font-medium',
                          isCompleted
                            ? 'text-[#64748B] line-through'
                            : 'text-[#172033]',
                        )}
                      >
                        {item.title}
                      </p>
                      <p className="mt-0.5 text-xs text-[#64748B]">
                        Phase: {item.phase}
                      </p>
                    </div>
                  </button>

                  <div className="flex flex-wrap items-center gap-2 pl-7 sm:pl-0">
                    <Badge
                      variant={
                        item.origin === 'Confirmed Requirement'
                          ? 'default'
                          : 'neutral'
                      }
                    >
                      {item.origin}
                    </Badge>
                    <Badge variant={priorityVariant[item.priority]}>
                      {item.priority}
                    </Badge>
                    <Badge variant={isCompleted ? 'success' : 'outline'}>
                      {item.status}
                    </Badge>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>

        <div className="no-print rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 sm:p-5">
          <p className="mb-3 text-xs font-semibold text-[#172033]">
            Add Deliverable Task
          </p>
          <div className="grid gap-3 sm:grid-cols-12">
            <div className="sm:col-span-5">
              <Input
                value={newTitle}
                onChange={(event) => setNewTitle(event.target.value)}
                placeholder="e.g. Set up staging deployment pipeline"
                className="bg-white"
              />
            </div>
            <div className="sm:col-span-3">
              <Select
                value={newPhase}
                onChange={(event) =>
                  setNewPhase(event.target.value as DeliverablePhase)
                }
                options={PHASES}
              />
            </div>
            <div className="sm:col-span-2">
              <Select
                value={newPriority}
                onChange={(event) =>
                  setNewPriority(event.target.value as PriorityLevel)
                }
                options={['High', 'Medium', 'Low']}
              />
            </div>
            <div className="sm:col-span-2">
              <Button
                type="button"
                variant="outline"
                className="w-full bg-white"
                onClick={handleAdd}
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Add
              </Button>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
