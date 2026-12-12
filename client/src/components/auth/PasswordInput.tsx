import * as React from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface PasswordInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: string;
  hint?: string;
  error?: string;
  containerClassName?: string;
}

export const PasswordInput = React.forwardRef<
  HTMLInputElement,
  PasswordInputProps
>(({ className, containerClassName, label, hint, error, id, ...props }, ref) => {
  const [visible, setVisible] = React.useState(false);
  const generatedId = React.useId();
  const inputId = id ?? generatedId;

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
      <div className="relative flex items-center">
        <input
          id={inputId}
          ref={ref}
          type={visible ? 'text' : 'password'}
          aria-invalid={error ? true : undefined}
          className={cn(
            'flex h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 pr-10 text-sm text-[#172033] shadow-[var(--shadow-xs)] transition-colors placeholder:text-[#94A3B8] focus-visible:border-[#635BFF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#635BFF]/20 disabled:cursor-not-allowed disabled:bg-[#F8FAFC] disabled:opacity-60',
            error &&
              'border-[#DC2626] focus-visible:border-[#DC2626] focus-visible:ring-[#DC2626]/20',
            className,
          )}
          {...props}
        />
        <button
          type="button"
          onClick={() => setVisible((prev) => !prev)}
          aria-label={visible ? 'Hide password' : 'Show password'}
          aria-pressed={visible}
          className="absolute right-2.5 rounded-md p-1 text-[#64748B] transition-colors hover:bg-slate-100 hover:text-[#172033] cursor-pointer"
        >
          {visible ? (
            <EyeOff className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Eye className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
      </div>
      {error ? (
        <p className="text-xs text-[#DC2626]" role="alert">
          {error}
        </p>
      ) : (
        hint && <p className="text-xs text-[#64748B]">{hint}</p>
      )}
    </div>
  );
});
PasswordInput.displayName = 'PasswordInput';
