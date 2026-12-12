import {
  AlertCircle,
  CheckCircle2,
  HelpCircle,
  ShieldAlert,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import type { RequirementAnalysisResult } from '@/types/brief';

interface AnalysisOverviewCardsProps {
  analysis: RequirementAnalysisResult;
}

export function AnalysisOverviewCards({ analysis }: AnalysisOverviewCardsProps) {
  const cards = [
    {
      label: 'Confirmed Requirements',
      count: analysis.confirmedRequirements.length,
      helper: 'Clearly stated in your brief',
      icon: CheckCircle2,
      iconBg: 'bg-emerald-50',
      iconColor: 'text-[#16A34A]',
    },
    {
      label: 'Missing Requirements',
      count: analysis.missingInformation.length,
      helper: 'Important gaps to clarify',
      icon: HelpCircle,
      iconBg: 'bg-amber-50',
      iconColor: 'text-[#F59E0B]',
    },
    {
      label: 'Unclear Requirements',
      count: analysis.unclearRequirements.length,
      helper: 'Vague phrases detected',
      icon: AlertCircle,
      iconBg: 'bg-[#635BFF]/10',
      iconColor: 'text-[#635BFF]',
    },
    {
      label: 'Potential Risks',
      count: analysis.potentialRisks.length,
      helper: 'Derived from gaps & ambiguity',
      icon: ShieldAlert,
      iconBg: 'bg-red-50',
      iconColor: 'text-[#DC2626]',
    },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => (
        <Card key={card.label} hoverable className="h-full">
          <CardContent className="flex h-full items-start justify-between gap-4 p-5 sm:p-6">
            <div>
              <p className="text-xs font-medium text-[#64748B]">{card.label}</p>
              <p className="mt-2 text-2xl font-semibold tracking-tight text-[#172033]">
                {card.count}
              </p>
              <p className="mt-1 text-xs text-[#64748B]">{card.helper}</p>
            </div>
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#E2E8F0] ${card.iconBg} ${card.iconColor}`}
            >
              <card.icon className="h-5 w-5" aria-hidden="true" />
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
