import * as React from 'react';
import { cn } from '@/lib/utils';

export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  hint?: string;
  error?: string;
  labelRight?: React.ReactNode;
  containerClassName?: string;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  (
    {
      className,
      containerClassName,
      label,
      hint,
      error,
      labelRight,
      id,
      ...props
    },
    ref,
  ) => {
    const generatedId = React.useId();
    const textareaId = id ?? generatedId;

    const field = (
      <textarea
        id={textareaId}
        ref={ref}
        aria-invalid={error ? true : undefined}
        className={cn(
          'flex min-h-[112px] w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2.5 text-sm text-[#172033] shadow-[var(--shadow-xs)] transition-colors placeholder:text-[#94A3B8] focus-visible:border-[#635BFF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#635BFF]/20 disabled:cursor-not-allowed disabled:bg-[#F8FAFC] disabled:opacity-60',
          error &&
            'border-[#DC2626] focus-visible:border-[#DC2626] focus-visible:ring-[#DC2626]/20',
          className,
        )}
        {...props}
      />
    );

    if (!label && !hint && !error && !labelRight) {
      return field;
    }

    return (
      <div className={cn('space-y-1.5', containerClassName)}>
        {(label || labelRight) && (
          <div className="flex items-center justify-between gap-2">
            {label && (
              <label
                htmlFor={textareaId}
                className="block text-xs font-medium text-[#172033]"
              >
                {label}
              </label>
            )}
            {labelRight}
          </div>
        )}
        {field}
        {error ? (
          <p className="text-xs text-[#DC2626]" role="alert">
            {error}
          </p>
        ) : (
          hint && <p className="text-xs text-[#64748B]">{hint}</p>
        )}
      </div>
    );
  },
);
Textarea.displayName = 'Textarea';
