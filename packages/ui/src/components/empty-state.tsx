import * as React from 'react';
import { GraduationCap } from 'lucide-react';
import { cn } from '../lib/cn';

export interface EmptyStateProps {
  readonly title: string;
  readonly description: string;
  readonly icon?: React.ReactNode;
  readonly action?: React.ReactNode;
  readonly compact?: boolean;
  readonly className?: string;
}

/**
 * Centered empty-state layout inspired by Frappe LMS's EmptyStateLayout pattern.
 */
export function EmptyState({
  title,
  description,
  icon,
  action,
  compact = false,
  className,
}: EmptyStateProps): React.JSX.Element {
  return (
    <div
      className={cn(
        'flex w-full flex-col items-center justify-center rounded-lg border border-dashed bg-card/60 px-6 text-center',
        compact ? 'py-10' : 'min-h-64 py-16',
        className,
      )}
    >
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-secondary text-muted-foreground">
        {icon ?? <GraduationCap className="h-6 w-6" aria-hidden="true" />}
      </div>
      <h2 className="font-heading text-base font-semibold text-foreground sm:text-lg">{title}</h2>
      <p className="mt-1.5 max-w-md text-sm text-muted-foreground">{description}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}
