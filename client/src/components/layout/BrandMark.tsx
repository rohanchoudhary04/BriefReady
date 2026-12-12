import { cn } from '@/lib/utils';

interface BrandMarkProps {
  theme?: 'dark' | 'light';
  compact?: boolean;
  className?: string;
}

export function BrandMark({
  theme = 'dark',
  compact = false,
  className,
}: BrandMarkProps) {
  return (
    <div className={cn('flex items-center gap-2.5', className)}>
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#635BFF] text-white shadow-[var(--shadow-xs)]">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          className="h-4 w-4"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <path d="M14 2v6h6" />
          <path d="m9 15 2 2 4-4" />
        </svg>
      </div>
      <div className="flex flex-col">
        <span
          className={cn(
            'text-sm font-semibold tracking-tight leading-none',
            theme === 'dark' ? 'text-white' : 'text-[#172033]',
          )}
        >
          BriefReady
        </span>
        {!compact && (
          <span
            className={cn(
              'mt-1 text-[10px] font-medium tracking-wider uppercase leading-none',
              theme === 'dark' ? 'text-slate-400' : 'text-[#64748B]',
            )}
          >
            Requirement Studio
          </span>
        )}
      </div>
    </div>
  );
}
