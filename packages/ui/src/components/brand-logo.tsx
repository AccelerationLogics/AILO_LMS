import * as React from 'react';
import { brandConfig, type BrandConfig } from '../theme/brand.config';
import { cn } from '../lib/cn';

export interface BrandLogoProps {
  readonly config?: BrandConfig;
  readonly showTagline?: boolean;
  readonly compact?: boolean;
  readonly className?: string;
}

/**
 * Renders the institute logo mark and title directly from brandConfig.
 */
export function BrandLogo({
  config = brandConfig,
  showTagline = false,
  compact = false,
  className,
}: BrandLogoProps): React.JSX.Element {
  return (
    <div className={cn('inline-flex items-center gap-2.5', className)}>
      {config.logo.lightSrc ? (
        <img
          src={config.logo.lightSrc}
          alt={config.logo.alt}
          className="h-9 w-9 rounded-md object-contain"
        />
      ) : (
        <span
          aria-hidden="true"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-primary font-heading text-sm font-bold text-primary-foreground shadow-sm"
        >
          {config.logo.markText}
        </span>
      )}
      <div className="flex min-w-0 flex-col">
        <span className="truncate font-heading text-sm font-semibold leading-none text-foreground sm:text-base">
          {compact ? config.shortName : config.name}
        </span>
        {showTagline ? (
          <span className="mt-1 truncate text-xs text-muted-foreground">{config.tagline}</span>
        ) : null}
      </div>
    </div>
  );
}
