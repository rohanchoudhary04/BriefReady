import { Link } from 'react-router-dom';
import { ArrowRight, FilePlus2, HelpCircle, Sparkles } from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

const guideTopics = [
  {
    icon: Sparkles,
    title: 'Guest Demo Mode',
    description:
      'All metrics and projects shown in Guest Demo Mode are sample data designed so judges and visitors can explore BriefReady without creating an account.',
  },
  {
    icon: FilePlus2,
    title: 'Creating a Project Brief',
    description:
      'Use Create New Brief to enter unstructured client requirements, run an analysis, resolve clarification questions, and compile a deliverables checklist.',
  },
  {
    icon: HelpCircle,
    title: 'Requirement Clarity Scores',
    description:
      'Clarity scores compare confirmed requirements against missing information and ambiguous statements detected across the project.',
  },
];

export function HelpSupportPage() {
  return (
    <PageContainer
      title="Help & Support"
      description="Documentation and quick answers for exploring the BriefReady workspace."
      actions={
        <Button asChild size="sm">
          <Link to="/app/dashboard">
            Back to Dashboard
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </Button>
      }
    >
      <div className="grid gap-6 md:grid-cols-3">
        {guideTopics.map((topic) => (
          <Card key={topic.title} className="flex h-full flex-col">
            <CardHeader className="p-5 sm:p-6">
              <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg border border-[#E2E8F0] bg-[#635BFF]/10 text-[#635BFF]">
                <topic.icon className="h-5 w-5" aria-hidden="true" />
              </div>
              <CardTitle>{topic.title}</CardTitle>
              <CardDescription className="mt-1.5">
                {topic.description}
              </CardDescription>
            </CardHeader>
          </Card>
        ))}
      </div>

      <Card>
        <CardContent className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center sm:p-6">
          <div>
            <div className="flex items-center gap-2">
              <p className="text-sm font-semibold text-[#172033]">
                Ready to test the workflow?
              </p>
              <Badge variant="default">Guest Access</Badge>
            </div>
            <p className="mt-1 text-xs text-[#64748B]">
              Jump to Create New Brief or inspect any sample project from My
              Projects.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline" size="sm">
              <Link to="/app/projects">View All Projects</Link>
            </Button>
            <Button asChild size="sm">
              <Link to="/app/new">Create New Brief</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </PageContainer>
  );
}
