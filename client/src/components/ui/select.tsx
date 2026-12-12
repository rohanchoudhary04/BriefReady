import * as React from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface SelectOption {
  label: string;
  value: string;
}

export interface SelectProps
  extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  hint?: string;
  error?: string;
  placeholder?: string;
  options: readonly (string | SelectOption)[];
  containerClassName?: string;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  (
    {
      className,
      containerClassName,
      label,
      hint,
      error,
      placeholder,
      options,
      id,
      value,
      ...props
    },
    ref,
  ) => {
    const generatedId = React.useId();
    const selectId = id ?? generatedId;

    const normalizedOptions: SelectOption[] = options.map((opt) =>
      typeof opt === 'string' ? { label: opt, value: opt } : opt,
    );

    const field = (
      <div className="relative">
        <select
          id={selectId}
          ref={ref}
          value={value}
          aria-invalid={error ? true : undefined}
          className={cn(
            'flex h-10 w-full appearance-none rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 pr-9 text-sm shadow-[var(--shadow-xs)] transition-colors focus-visible:border-[#635BFF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#635BFF]/20 disabled:cursor-not-allowed disabled:bg-[#F8FAFC] disabled:opacity-60',
            value === '' ? 'text-[#94A3B8]' : 'text-[#172033]',
            error &&
              'border-[#DC2626] focus-visible:border-[#DC2626] focus-visible:ring-[#DC2626]/20',
            className,
          )}
          {...props}
        >
          {placeholder && (
            <option value="" disabled>
              {placeholder}
            </option>
          )}
          {normalizedOptions.map((option) => (
            <option
              key={option.value}
              value={option.value}
              className="text-[#172033]"
            >
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown
          className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-[#64748B]"
          aria-hidden="true"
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
            htmlFor={selectId}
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
Select.displayName = 'Select';
