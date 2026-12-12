import { cva } from 'class-variance-authority';

export const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#635BFF]/40 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 cursor-pointer [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        default:
          'bg-[#635BFF] text-white shadow-[var(--shadow-xs)] hover:bg-[#5145E5] active:bg-[#4338CA]',
        secondary:
          'bg-[#172033] text-white shadow-[var(--shadow-xs)] hover:bg-[#222D44]',
        outline:
          'border border-[#E2E8F0] bg-white text-[#172033] shadow-[var(--shadow-xs)] hover:bg-[#F8FAFC] hover:border-[#CBD5E1]',
        ghost:
          'text-[#64748B] hover:bg-slate-100 hover:text-[#172033]',
        subtle:
          'bg-slate-100 text-[#172033] hover:bg-slate-200/80',
        destructive:
          'bg-[#DC2626] text-white shadow-[var(--shadow-xs)] hover:bg-red-700',
      },
      size: {
        sm: 'h-8 px-3 text-xs',
        default: 'h-10 px-4 py-2',
        lg: 'h-11 px-5 text-sm',
        icon: 'h-9 w-9',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
);
