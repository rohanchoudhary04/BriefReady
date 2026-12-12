import { Link } from 'react-router-dom';
import {
  ArrowRight,
  FilePlus2,
  FolderKanban,
  Sparkles,
} from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

const quickActions = [
  {
    title: 'Create New Brief',
    description:
      'Enter raw client ideas or project notes to start a structured brief.',
    to: '/app/new',
    icon: FilePlus2,
    cta: 'Start Brief',
  },
  {
    title: 'Analyze Requirements',
    description:
      'Review confirmed scope, missing gaps, and risky assumptions.',
    to: '/app/analysis',
    icon: Sparkles,
    cta: 'Open Analysis',
  },
  {
    title: 'View All Projects',
    description:
      'Browse and filter every sample and active project in your workspace.',
    to: '/app/projects',
    icon: FolderKanban,
    cta: 'Open Projects',
  },
];

export function QuickActionsSection() {
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Quick Actions</CardTitle>
        <CardDescription>
          Jump directly into key BriefReady clarification workflows.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-3">
        {quickActions.map((action) => (
          <Link
            key={action.to}
            to={action.to}
            className="group flex items-start justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]/70 p-4 transition-all hover:border-[#635BFF]/40 hover:bg-white hover:shadow-[var(--shadow-xs)]"
          >
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#E2E8F0] bg-white text-[#635BFF]">
                <action.icon className="h-4.5 w-4.5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-sm font-semibold text-[#172033]">
                  {action.title}
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-[#64748B]">
                  {action.description}
                </p>
              </div>
            </div>

            <span className="mt-1 inline-flex shrink-0 items-center gap-1 text-xs font-medium text-[#635BFF] transition-transform group-hover:translate-x-0.5">
              {action.cta}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </Link>
        ))}
      </CardContent>
    </Card>
  );
}
