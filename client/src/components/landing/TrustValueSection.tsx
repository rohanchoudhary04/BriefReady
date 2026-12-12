import { CheckCircle2, ShieldCheck, Zap } from 'lucide-react';

const valueHighlights = [
  {
    icon: CheckCircle2,
    title: 'Clear requirements',
    description:
      'Turn scattered notes into explicit functional expectations before work begins.',
  },
  {
    icon: ShieldCheck,
    title: 'Fewer misunderstandings',
    description:
      'Catch vague terms and unstated assumptions early instead of mid-sprint.',
  },
  {
    icon: Zap,
    title: 'Faster project planning',
    description:
      'Move from initial client kickoff to scoped engineering deliverables in minutes.',
  },
];

export function TrustValueSection() {
  return (
    <section
      id="benefits"
      className="scroll-mt-20 border-b border-[#E2E8F0] bg-[#F8FAFC] py-12 sm:py-16"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <h2 className="text-xl font-semibold tracking-tight text-[#172033] sm:text-2xl">
            From confusing project requests to confident execution.
          </h2>
        </div>

        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {valueHighlights.map((item) => (
            <div
              key={item.title}
              className="flex h-full items-start gap-3.5 rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-[var(--shadow-xs)]"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#635BFF]/10 text-[#635BFF]">
                <item.icon className="h-4.5 w-4.5" aria-hidden="true" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-[#172033]">
                  {item.title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
                  {item.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
