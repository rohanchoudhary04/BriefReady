import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors',
  {
    variants: {
      variant: {
        default: 'border-[#635BFF]/20 bg-[#635BFF]/10 text-[#5145E5]',
        secondary: 'border-indigo-200 bg-indigo-50 text-indigo-700',
        neutral: 'border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B]',
        success: 'border-[#16A34A]/20 bg-emerald-50 text-[#16A34A]',
        warning: 'border-[#F59E0B]/25 bg-amber-50 text-amber-700',
        danger: 'border-[#DC2626]/20 bg-red-50 text-[#DC2626]',
        outline: 'border-[#E2E8F0] bg-white text-[#172033]',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}
