import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface LoadingSpinnerProps {
  size?: 'sm' | 'md' | 'lg';
  label?: string;
  centered?: boolean;
  className?: string;
}

const sizeMap: Record<NonNullable<LoadingSpinnerProps['size']>, string> = {
  sm: 'h-4 w-4',
  md: 'h-6 w-6',
  lg: 'h-9 w-9',
};

export function LoadingSpinner({
  size = 'md',
  label,
  centered = false,
  className,
}: LoadingSpinnerProps) {
  const spinner = (
    <div
      role="status"
      aria-live="polite"
      className={cn('inline-flex items-center gap-2.5 text-[#64748B]', className)}
    >
      <Loader2
        className={cn('animate-spin text-[#635BFF]', sizeMap[size])}
        aria-hidden="true"
      />
      {label ? (
        <span className="text-sm font-medium text-[#64748B]">{label}</span>
      ) : (
        <span className="sr-only">Loading</span>
      )}
    </div>
  );

  if (!centered) {
    return spinner;
  }

  return (
    <div className="flex min-h-[180px] w-full items-center justify-center">
      {spinner}
    </div>
  );
}
