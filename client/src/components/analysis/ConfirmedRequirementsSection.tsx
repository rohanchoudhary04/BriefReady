import { CheckCircle2, Highlighter } from 'lucide-react';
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
import type { ConfirmedRequirement } from '@/types/brief';
import type { EvidenceSelectionTarget } from './ExtractedReviewSection';

interface ConfirmedRequirementsSectionProps {
  items: ConfirmedRequirement[];
  rawMessage?: string;
  selectedEvidenceId?: string;
  onSelectEvidence?: (target: EvidenceSelectionTarget) => void;
}

export function ConfirmedRequirementsSection({
  items,
  rawMessage,
  selectedEvidenceId,
  onSelectEvidence,
}: ConfirmedRequirementsSectionProps) {
  return (
    <Card className="flex h-full flex-col">
      <CardHeader className="border-b border-[#E2E8F0]">
        <div className="flex items-center justify-between gap-2">
          <CardTitle>Confirmed Requirements</CardTitle>
          <Badge variant="success">{items.length} confirmed</Badge>
        </div>
        <CardDescription>
          Explicitly defined scope, goals, and capabilities extracted from your
          submission.
        </CardDescription>
      </CardHeader>

      <CardContent className="pt-5">
        <ul className="space-y-3">
          {items.map((item) => {
            const verifiedQuote = rawMessage
              ? verifyExactSourceQuote(rawMessage, item.sourceQuote)
              : item.sourceQuote?.trim() || undefined;
            const isHighlighted = selectedEvidenceId === item.id;

            return (
              <li
                key={item.id}
                onClick={() =>
                  onSelectEvidence?.({
                    id: item.id,
                    label: item.title,
                    sourceQuote: verifiedQuote,
                  })
                }
                role={onSelectEvidence ? 'button' : undefined}
                tabIndex={onSelectEvidence ? 0 : undefined}
                onKeyDown={(e) => {
                  if (onSelectEvidence && (e.key === 'Enter' || e.key === ' ')) {
                    e.preventDefault();
                    onSelectEvidence({
                      id: item.id,
                      label: item.title,
                      sourceQuote: verifiedQuote,
                    });
                  }
                }}
                className={cn(
                  'flex flex-col justify-between gap-3 rounded-xl border p-4 transition-colors sm:flex-row sm:items-start',
                  isHighlighted
                    ? 'border-[#635BFF] bg-[#635BFF]/[0.05] ring-1 ring-[#635BFF]/30'
                    : 'border-[#E2E8F0] bg-[#F8FAFC]/70 hover:border-[#635BFF]/40',
                  onSelectEvidence && 'cursor-pointer',
                )}
              >
                <div className="flex items-start gap-3">
                  <CheckCircle2
                    className="mt-0.5 h-4.5 w-4.5 shrink-0 text-[#16A34A]"
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#172033]">
                      {item.title}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
                      {item.description}
                    </p>
                    <div className="mt-2">
                      {verifiedQuote ? (
                        <span
                          className={cn(
                            'inline-flex max-w-full items-start gap-1.5 rounded-md border px-2 py-1 text-[11px]',
                            isHighlighted
                              ? 'border-[#635BFF] bg-[#635BFF]/10 text-[#172033]'
                              : 'border-[#E2E8F0] bg-white text-[#64748B]',
                          )}
                        >
                          <Highlighter
                            className="mt-0.5 h-3 w-3 shrink-0 text-[#635BFF]"
                            aria-hidden="true"
                          />
                          <span className="break-words italic">
                            Evidence: &ldquo;{verifiedQuote}&rdquo;
                          </span>
                        </span>
                      ) : (
                        <span className="text-[11px] italic text-[#64748B]">
                          {NO_DIRECT_EVIDENCE_TEXT}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2 self-start">
                  <Badge variant="neutral">{item.source}</Badge>
                  <Badge variant="success">Confirmed</Badge>
                </div>
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}
