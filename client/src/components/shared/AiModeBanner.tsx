import { AlertTriangle, RefreshCw, Sparkles } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import type { AiEngineLabel, AiExecutionMode } from '@/types/brief';

interface AiModeBannerProps {
  isLoading: boolean;
  loadingMessage: string;
  mode?: AiEngineLabel;
  aiMode?: AiExecutionMode;
  aiModel?: string;
  fallbackReason?: string;
  onRetry?: () => void;
  retryLabel?: string;
}

export function AiModeBanner({
  isLoading,
  loadingMessage,
  mode,
  aiMode,
  aiModel,
  fallbackReason,
  onRetry,
  retryLabel = 'Retry with Gemini AI',
}: AiModeBannerProps) {
  if (isLoading) {
    return (
      <div
        role="status"
        className="no-print flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#635BFF]/30 bg-[#635BFF]/[0.05] px-4 py-3 text-xs"
      >
        <div className="flex items-center gap-3">
          <LoadingSpinner size="sm" />
          <div>
            <p className="font-semibold text-[#172033]">{loadingMessage}</p>
            <p className="text-[#64748B]">
              You can continue navigating—results update automatically when
              ready.
            </p>
          </div>
        </div>
        <Badge variant="default">Processing</Badge>
      </div>
    );
  }

  const isGemini = aiMode === 'gemini' || mode === 'Gemini AI';

  if (isGemini) {
    return (
      <div
        role="status"
        className="no-print flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-xs text-emerald-950"
      >
        <div className="flex items-start gap-2.5">
          <Sparkles
            className="mt-0.5 h-4 w-4 shrink-0 text-[#16A34A]"
            aria-hidden="true"
          />
          <div>
            <p className="font-semibold">
              Active Engine: Gemini AI{aiModel ? ` (${aiModel})` : ''}
            </p>
            <p className="text-emerald-800">
              Generated securely through the BriefReady backend Gemini service.
            </p>
          </div>
        </div>
        <Badge variant="success">Gemini AI</Badge>
      </div>
    );
  }

  return (
    <div
      role="status"
      className="no-print flex flex-col justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-950 sm:flex-row sm:items-center"
    >
      <div className="flex items-start gap-2.5">
        <AlertTriangle
          className="mt-0.5 h-4 w-4 shrink-0 text-[#F59E0B]"
          aria-hidden="true"
        />
        <div>
          <p className="font-semibold">
            Active Engine: Demo Rule-Based Engine
          </p>
          <p className="mt-0.5 leading-relaxed text-amber-900">
            {fallbackReason ??
              'Using local deterministic rule-based fallback logic because Gemini AI is not configured or unavailable.'}
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2 self-start sm:self-auto">
        <Badge variant="warning">Demo Rule-Based Engine</Badge>
        {onRetry && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 bg-white"
            onClick={onRetry}
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            {retryLabel}
          </Button>
        )}
      </div>
    </div>
  );
}
