'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  cn,
} from '@ca/ui';
import type { CaLevel } from './contracts';
import { AlertTriangleIcon, RefreshIcon } from './icons';
import { learnMessages } from './messages';

export type PreviewableStateKey =
  | 'ready'
  | 'loading'
  | 'empty'
  | 'error'
  | 'expired_enrolment'
  | 'device_limit_hit'
  | 'view_limit_hit';

export interface ScreenStateToolbarProps<T extends PreviewableStateKey> {
  readonly currentState: T;
  readonly options: readonly T[];
  readonly onChange: (next: T) => void;
}

/**
 * Compact Wave 1 preview switcher allowing QA and reviewers to inspect loading, empty, error, and gating states.
 */
export function ScreenStateToolbar<T extends PreviewableStateKey>({
  currentState,
  options,
  onChange,
}: ScreenStateToolbarProps<T>): React.JSX.Element {
  return (
    <div
      className="flex flex-wrap items-center gap-1.5 rounded-lg border border-dashed bg-muted/40 px-3 py-2 text-xs"
      role="region"
      aria-label={learnMessages.common.statePreviewLabel}
    >
      <span className="mr-1 font-medium text-muted-foreground">
        {learnMessages.common.statePreviewLabel}:
      </span>
      {options.map((option) => (
        <button
          key={option}
          type="button"
          onClick={() => onChange(option)}
          aria-pressed={currentState === option}
          className={cn(
            'rounded-md px-2 py-1 font-medium transition-colors',
            currentState === option
              ? 'bg-primary text-primary-foreground'
              : 'bg-background text-muted-foreground hover:bg-secondary hover:text-foreground',
          )}
        >
          {learnMessages.common.states[option]}
        </button>
      ))}
    </div>
  );
}

export interface LearnLoadingSkeletonProps {
  readonly variant?: 'cards' | 'detail' | 'table';
}

/**
 * Accessible skeleton loader for Wave 1 learning and billing views.
 */
export function LearnLoadingSkeleton({
  variant = 'cards',
}: LearnLoadingSkeletonProps): React.JSX.Element {
  return (
    <div className="space-y-4" role="status" aria-live="polite">
      <span className="sr-only">{learnMessages.common.loadingTitle}</span>
      <div className="h-8 w-56 animate-pulse rounded-md bg-muted" />
      {variant === 'cards' ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((item) => (
            <div key={item} className="space-y-3 rounded-lg border bg-card p-5">
              <div className="h-4 w-24 animate-pulse rounded bg-muted" />
              <div className="h-6 w-3/4 animate-pulse rounded bg-muted" />
              <div className="h-12 w-full animate-pulse rounded bg-muted" />
              <div className="h-9 w-32 animate-pulse rounded bg-muted" />
            </div>
          ))}
        </div>
      ) : null}
      {variant === 'detail' ? (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            <div className="aspect-video w-full animate-pulse rounded-xl bg-muted" />
            <div className="h-28 w-full animate-pulse rounded-lg bg-muted" />
          </div>
          <div className="h-80 animate-pulse rounded-lg bg-muted" />
        </div>
      ) : null}
      {variant === 'table' ? (
        <div className="space-y-2 rounded-lg border bg-card p-4">
          {[1, 2, 3, 4].map((row) => (
            <div key={row} className="h-12 w-full animate-pulse rounded bg-muted" />
          ))}
        </div>
      ) : null}
    </div>
  );
}

export interface LearnErrorStateProps {
  readonly title?: string;
  readonly description?: string;
  readonly onRetry: () => void;
  readonly secondaryHref?: string;
  readonly secondaryLabel?: string;
}

/**
 * Recoverable error state card with explicit retry and fallback navigation.
 */
export function LearnErrorState({
  title = learnMessages.common.errorTitle,
  description = learnMessages.common.errorDescription,
  onRetry,
  secondaryHref = '/courses',
  secondaryLabel = learnMessages.common.backToCourses,
}: LearnErrorStateProps): React.JSX.Element {
  return (
    <Card className="border-destructive/40 bg-destructive/5" role="alert">
      <CardHeader>
        <div className="flex items-center gap-2 text-destructive">
          <AlertTriangleIcon className="h-5 w-5" />
          <CardTitle className="text-base sm:text-lg">{title}</CardTitle>
        </div>
        <CardDescription className="text-foreground/80">{description}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-wrap gap-3">
        <Button onClick={onRetry} size="sm">
          <RefreshIcon className="h-4 w-4" />
          {learnMessages.common.retry}
        </Button>
        <Button asChild variant="outline" size="sm">
          <Link href={secondaryHref}>{secondaryLabel}</Link>
        </Button>
      </CardContent>
    </Card>
  );
}

const LEVEL_LABELS: Readonly<Record<CaLevel, string>> = {
  foundation: learnMessages.levels.foundation,
  intermediate: learnMessages.levels.intermediate,
  final: learnMessages.levels.final,
};

export function formatCaLevelLabel(level: string): string {
  if (level === 'foundation' || level === 'intermediate' || level === 'final') {
    return `CA ${LEVEL_LABELS[level]}`;
  }
  return level;
}

export function CourseLevelBadge({ level }: { readonly level: string }): React.JSX.Element {
  const variant = level === 'final' ? 'default' : level === 'intermediate' ? 'accent' : 'secondary';
  return <Badge variant={variant}>{formatCaLevelLabel(level)}</Badge>;
}
