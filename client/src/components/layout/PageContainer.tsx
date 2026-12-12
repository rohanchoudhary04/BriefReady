import * as React from 'react';
import { cn } from '@/lib/utils';

export interface PageContainerProps {
  title?: string;
  description?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

/**
 * Consistent responsive content container for workspace pages.
 * Follows the 24px (space-y-6) section rhythm and standardized page heading scale.
 */
export function PageContainer({
  title,
  description,
  actions,
  children,
  className,
}: PageContainerProps) {
  return (
    <div className={cn('mx-auto w-full max-w-7xl space-y-6', className)}>
      {(title || description || actions) && (
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            {title && (
              <h2 className="text-2xl font-semibold tracking-tight text-[#172033] sm:text-[26px] sm:leading-tight">
                {title}
              </h2>
            )}
            {description && (
              <p className="mt-1.5 text-sm leading-relaxed text-[#64748B]">
                {description}
              </p>
            )}
          </div>
          {actions && (
            <div className="flex shrink-0 flex-wrap items-center gap-3">
              {actions}
            </div>
          )}
        </div>
      )}
      {children}
    </div>
  );
}
