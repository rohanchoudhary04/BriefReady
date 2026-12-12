import {
  CheckSquare,
  FileText,
  HelpCircle,
  Sparkles,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

const features = [
  {
    icon: Sparkles,
    title: 'AI Requirement Analysis',
    description:
      'Analyze project descriptions and identify unclear requirements.',
  },
  {
    icon: HelpCircle,
    title: 'Smart Clarification Questions',
    description:
      'Generate relevant questions to fill missing information.',
  },
  {
    icon: FileText,
    title: 'Structured Project Briefs',
    description:
      'Convert responses into organized project documentation.',
  },
  {
    icon: CheckSquare,
    title: 'Deliverables Checklist',
    description:
      'Create actionable tasks and project deliverables.',
  },
];

export function FeaturesSection() {
  return (
    <section
      id="features"
      className="scroll-mt-20 border-b border-[#E2E8F0] bg-white py-16 sm:py-20"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <Badge variant="default" className="mb-3">
            Features
          </Badge>
          <h2 className="text-2xl font-semibold tracking-tight text-[#172033] sm:text-3xl">
            Everything needed to align clients and builders
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#64748B] sm:text-base">
            A focused workflow designed to eliminate ambiguity before the first
            line of code is written.
          </p>
        </div>

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((feature) => (
            <Card key={feature.title} hoverable className="flex h-full flex-col">
              <CardHeader className="p-6">
                <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg border border-[#E2E8F0] bg-[#635BFF]/10 text-[#635BFF]">
                  <feature.icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <CardTitle className="text-base">{feature.title}</CardTitle>
                <CardDescription className="mt-2 text-sm">
                  {feature.description}
                </CardDescription>
              </CardHeader>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
