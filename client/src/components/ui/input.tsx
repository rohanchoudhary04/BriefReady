import * as React from 'react';
import { cn } from '@/lib/utils';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string;
  leftIcon?: React.ReactNode;
  containerClassName?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  (
    {
      className,
      containerClassName,
      type = 'text',
      label,
      hint,
      error,
      leftIcon,
      id,
      ...props
    },
    ref,
  ) => {
    const generatedId = React.useId();
    const inputId = id ?? generatedId;

    const field = (
      <div className="relative flex items-center">
        {leftIcon && (
          <span className="pointer-events-none absolute left-3 flex items-center text-[#64748B]">
            {leftIcon}
          </span>
        )}
        <input
          id={inputId}
          ref={ref}
          type={type}
          aria-invalid={error ? true : undefined}
          className={cn(
            'flex h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#172033] shadow-[var(--shadow-xs)] transition-colors placeholder:text-[#94A3B8] focus-visible:border-[#635BFF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#635BFF]/20 disabled:cursor-not-allowed disabled:bg-[#F8FAFC] disabled:opacity-60',
            leftIcon && 'pl-9',
            error &&
              'border-[#DC2626] focus-visible:border-[#DC2626] focus-visible:ring-[#DC2626]/20',
            className,
          )}
          {...props}
        />
      </div>
    );

    if (!label && !hint && !error) {
      return field;
    }

    return (
      <div className={cn('space-y-1.5', containerClassName)}>
        {label && (
          <label
            htmlFor={inputId}
            className="block text-xs font-medium text-[#172033]"
          >
            {label}
          </label>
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
Input.displayName = 'Input';
