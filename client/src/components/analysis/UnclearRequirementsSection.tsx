import { AlertCircle, CheckCircle2, Highlighter } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  NO_DIRECT_EVIDENCE_TEXT,
  verifyExactSourceQuote,
} from '@/lib/evidenceUtils';
import { cn } from '@/lib/utils';
import type { UnclearRequirementItem } from '@/types/brief';
import type { EvidenceSelectionTarget } from './ExtractedReviewSection';

interface UnclearRequirementsSectionProps {
  items: UnclearRequirementItem[];
  rawMessage?: string;
  selectedEvidenceId?: string;
  onSelectEvidence?: (target: EvidenceSelectionTarget) => void;
}

export function UnclearRequirementsSection({
  items,
  rawMessage,
  selectedEvidenceId,
  onSelectEvidence,
}: UnclearRequirementsSectionProps) {
  return (
    <Card>
      <CardHeader className="border-b border-[#E2E8F0]">
        <div className="flex items-center justify-between gap-2">
          <CardTitle>Unclear Requirements</CardTitle>
          <Badge variant={items.length > 0 ? 'default' : 'success'}>
            {items.length} flagged
          </Badge>
        </div>
        <CardDescription>
          Vague or subjective statements that should be turned into measurable
          acceptance criteria.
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
              No common vague phrases were detected in your description,
              objectives, or feature list.
            </span>
          </div>
        ) : (
          <ul className="space-y-4">
            {items.map((item) => {
              const verifiedQuote = rawMessage
                ? verifyExactSourceQuote(
                    rawMessage,
                    item.sourceQuote ?? item.originalStatement,
                  )
                : verifyExactSourceQuote(
                    item.originalStatement,
                    item.sourceQuote ?? item.originalStatement,
                  );
              const isHighlighted = selectedEvidenceId === item.id;

              return (
                <li
                  key={item.id}
                  onClick={() =>
                    onSelectEvidence?.({
                      id: item.id,
                      label: item.vagueTerm,
                      sourceQuote: verifiedQuote,
                    })
                  }
                  role={onSelectEvidence ? 'button' : undefined}
                  tabIndex={onSelectEvidence ? 0 : undefined}
                  onKeyDown={(e) => {
                    if (
                      onSelectEvidence &&
                      (e.key === 'Enter' || e.key === ' ')
                    ) {
                      e.preventDefault();
                      onSelectEvidence({
                        id: item.id,
                        label: item.vagueTerm,
                        sourceQuote: verifiedQuote,
                      });
                    }
                  }}
                  className={cn(
                    'space-y-3 rounded-xl border bg-white p-4 transition-colors',
                    isHighlighted
                      ? 'border-[#635BFF] ring-1 ring-[#635BFF]/30'
                      : 'border-[#E2E8F0] hover:border-[#635BFF]/40',
                    onSelectEvidence && 'cursor-pointer',
                  )}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5145E5]">
                      <AlertCircle className="h-4 w-4" aria-hidden="true" />
                      Vague Expression: {item.vagueTerm}
                    </span>
                    <Badge variant="default">Needs Precision</Badge>
                  </div>

                  <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-[11px] font-semibold tracking-wider text-[#64748B] uppercase">
                        Original Statement / Evidence
                      </p>
                      {verifiedQuote ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#635BFF]">
                          <Highlighter className="h-3 w-3" aria-hidden="true" />
                          Click to highlight in message
                        </span>
                      ) : (
                        <span className="text-[11px] italic text-[#64748B]">
                          {NO_DIRECT_EVIDENCE_TEXT}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[#172033]">
                      &ldquo;{verifiedQuote ?? item.originalStatement}&rdquo;
                    </p>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <p className="text-[11px] font-semibold tracking-wider text-[#64748B] uppercase">
                        Why It Is Unclear
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
                        {item.whyItIsUnclear}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] font-semibold tracking-wider text-[#16A34A] uppercase">
                        Suggested Clarification
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-[#172033]">
                        {item.suggestedClarification}
                      </p>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
