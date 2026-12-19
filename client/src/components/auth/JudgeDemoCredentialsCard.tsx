import { useEffect, useRef, useState } from 'react';
import { Check, CheckCircle2, Copy, KeyRound, LogIn } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export const JUDGE_DEMO_EMAIL = 'mike.demoyt@gmail.com';
export const JUDGE_DEMO_PASSWORD = 'rohan12345';

type CopiedField = 'email' | 'password' | 'both' | null;

interface JudgeDemoCredentialsCardProps {
  onLoginAsJudge?: (email: string, password: string) => Promise<void> | void;
  isLoggingIn?: boolean;
  disabled?: boolean;
}

async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below for restricted clipboard contexts
    }
  }

  if (typeof document === 'undefined') return false;
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function JudgeDemoCredentialsCard({
  onLoginAsJudge,
  isLoggingIn = false,
  disabled = false,
}: JudgeDemoCredentialsCardProps) {
  const [copiedField, setCopiedField] = useState<CopiedField>(null);
  const [copyError, setCopyError] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleCopy = async (field: Exclude<CopiedField, null>) => {
    const text =
      field === 'email'
        ? JUDGE_DEMO_EMAIL
        : field === 'password'
          ? JUDGE_DEMO_PASSWORD
          : `Email: ${JUDGE_DEMO_EMAIL}\nPassword: ${JUDGE_DEMO_PASSWORD}`;

    const ok = await copyTextToClipboard(text);
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }

    if (!ok) {
      setCopiedField(null);
      setCopyError(true);
      timerRef.current = window.setTimeout(() => setCopyError(false), 3000);
      return;
    }

    setCopyError(false);
    setCopiedField(field);
    timerRef.current = window.setTimeout(() => setCopiedField(null), 2500);
  };

  const confirmationLabel =
    copiedField === 'email'
      ? 'Email copied to clipboard.'
      : copiedField === 'password'
        ? 'Password copied to clipboard.'
        : copiedField === 'both'
          ? 'Credentials copied to clipboard.'
          : null;

  const credentialRows: Array<{
    field: 'email' | 'password';
    label: string;
    value: string;
    buttonLabel: string;
  }> = [
    {
      field: 'email',
      label: 'Email',
      value: JUDGE_DEMO_EMAIL,
      buttonLabel: 'Copy Email',
    },
    {
      field: 'password',
      label: 'Password',
      value: JUDGE_DEMO_PASSWORD,
      buttonLabel: 'Copy Password',
    },
  ];

  return (
    <section
      aria-label="Judge Demo Access"
      className="space-y-3 rounded-xl border border-[#635BFF]/25 bg-[#635BFF]/[0.04] p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#635BFF]/10 text-[#635BFF]">
            <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
          </div>
          <h2 className="text-xs font-semibold tracking-tight text-[#172033]">
            Judge Demo Access
          </h2>
        </div>
        <Badge variant="default" className="text-[11px]">
          Demo Account
        </Badge>
      </div>

      <p className="text-xs leading-relaxed text-[#64748B]">
        Hackathon judges can use these credentials to explore BriefReady.
      </p>

      <div className="space-y-2">
        {credentialRows.map((row) => (
          <div
            key={row.field}
            className="flex flex-col gap-2 rounded-lg border border-[#E2E8F0] bg-white px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="min-w-0">
              <span className="block text-[11px] font-medium uppercase tracking-wide text-[#64748B]">
                {row.label}
              </span>
              <code className="block break-all font-mono text-xs font-medium text-[#172033]">
                {row.value}
              </code>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={disabled}
              aria-label={row.buttonLabel}
              onClick={() => void handleCopy(row.field)}
              className="h-8 shrink-0 self-start text-xs sm:self-center"
            >
              {copiedField === row.field ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#16A34A]" aria-hidden="true" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  {row.buttonLabel}
                </>
              )}
            </Button>
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-2 pt-0.5 sm:flex-row">
        {onLoginAsJudge && (
          <Button
            type="button"
            size="sm"
            isLoading={isLoggingIn}
            disabled={disabled && !isLoggingIn}
            onClick={() => void onLoginAsJudge(JUDGE_DEMO_EMAIL, JUDGE_DEMO_PASSWORD)}
            className="h-9 flex-1 text-xs font-medium"
          >
            {!isLoggingIn && <LogIn className="h-3.5 w-3.5" aria-hidden="true" />}
            Login as Judge
          </Button>
        )}

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={disabled}
          onClick={() => void handleCopy('both')}
          className="h-9 flex-1 border-[#E2E8F0] bg-white text-xs font-medium text-[#172033] hover:bg-slate-50"
        >
          {copiedField === 'both' ? (
            <>
              <Check className="h-3.5 w-3.5 text-[#16A34A]" aria-hidden="true" />
              Copied
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              Copy Credentials
            </>
          )}
        </Button>
      </div>

      {confirmationLabel && (
        <p
          role="status"
          aria-live="polite"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#16A34A]"
        >
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{confirmationLabel}</span>
        </p>
      )}

      {copyError && !confirmationLabel && (
        <p
          role="status"
          aria-live="polite"
          className="text-xs font-medium text-[#DC2626]"
        >
          Unable to copy automatically. Please copy manually.
        </p>
      )}
    </section>
  );
}
