import { FileCheck2, MessageSquarePlus, ScanSearch } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

const steps = [
  {
    step: 'Step 1',
    icon: MessageSquarePlus,
    title: 'Describe Your Project',
    description: 'Enter your project idea or client requirements.',
  },
  {
    step: 'Step 2',
    icon: ScanSearch,
    title: 'AI Analyzes Requirements',
    description:
      'Identify missing information and generate clarification questions.',
  },
  {
    step: 'Step 3',
    icon: FileCheck2,
    title: 'Generate Your Brief',
    description:
      'Receive a structured project brief and actionable checklist.',
  },
];

export function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      className="scroll-mt-20 border-b border-[#E2E8F0] bg-[#F8FAFC] py-16 sm:py-20"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <Badge variant="neutral" className="mb-3">
            How It Works
          </Badge>
          <h2 className="text-2xl font-semibold tracking-tight text-[#172033] sm:text-3xl">
            Three clear steps from rough idea to ready brief
          </h2>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {steps.map((item, index) => (
            <div
              key={item.step}
              className="relative flex h-full flex-col rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-[var(--shadow-card)]"
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center rounded-full bg-[#635BFF]/10 px-2.5 py-0.5 text-xs font-semibold text-[#5145E5]">
                  {item.step}
                </span>
                <span className="font-mono text-xs font-medium text-[#64748B]">
                  0{index + 1}
                </span>
              </div>

              <div className="mt-5 flex h-10 w-10 items-center justify-center rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] text-[#172033]">
                <item.icon className="h-5 w-5 text-[#635BFF]" aria-hidden="true" />
              </div>

              <h3 className="mt-4 text-base font-semibold text-[#172033]">
                {item.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#64748B]">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
