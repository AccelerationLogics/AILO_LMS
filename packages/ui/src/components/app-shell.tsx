'use client';

import * as React from 'react';
import { Menu, X } from 'lucide-react';
import { cn } from '../lib/cn';
import { BrandLogo } from './brand-logo';
import { Button } from './button';

export interface ShellNavItem {
  readonly id: string;
  readonly label: string;
  readonly href: string;
  readonly badge?: string;
}

export interface SidebarShellProps {
  readonly title: string;
  readonly navItems: readonly ShellNavItem[];
  readonly currentPath?: string;
  readonly headerActions?: React.ReactNode;
  readonly sidebarFooter?: React.ReactNode;
  readonly menuLabel: string;
  readonly closeMenuLabel: string;
  readonly navAriaLabel: string;
  readonly children: React.ReactNode;
}

/**
 * Responsive desktop sidebar + mobile drawer shell for both student and admin apps.
 */
export function SidebarShell({
  title,
  navItems,
  currentPath = '',
  headerActions,
  sidebarFooter,
  menuLabel,
  closeMenuLabel,
  navAriaLabel,
  children,
}: SidebarShellProps): React.JSX.Element {
  const [mobileOpen, setMobileOpen] = React.useState(false);

  const renderLinks = (onNavigate?: () => void): React.ReactNode => (
    <nav aria-label={navAriaLabel} className="flex flex-1 flex-col gap-1 px-3 py-4">
      {navItems.map((item) => {
        const isActive =
          currentPath === item.href ||
          (item.href !== '/' && currentPath.startsWith(`${item.href}/`));
        return (
          <a
            key={item.id}
            href={item.href}
            aria-current={isActive ? 'page' : undefined}
            onClick={onNavigate}
            className={cn(
              'flex items-center justify-between rounded-md px-3 py-2 text-sm font-medium transition-colors',
              isActive
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:bg-secondary hover:text-foreground',
            )}
          >
            <span className="truncate">{item.label}</span>
            {item.badge ? (
              <span
                className={cn(
                  'ml-2 rounded-full px-2 py-0.5 text-xs',
                  isActive
                    ? 'bg-primary-foreground/20 text-primary-foreground'
                    : 'bg-secondary text-secondary-foreground',
                )}
              >
                {item.badge}
              </span>
            ) : null}
          </a>
        );
      })}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      {/* Desktop sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r bg-card lg:flex">
        <div className="flex h-16 items-center border-b px-4">
          <BrandLogo compact showTagline />
        </div>
        {renderLinks()}
        {sidebarFooter ? <div className="border-t p-3">{sidebarFooter}</div> : null}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true">
          <div
            className="fixed inset-0 bg-foreground/40 backdrop-blur-sm"
            aria-hidden="true"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col border-r bg-card shadow-xl">
            <div className="flex h-16 items-center justify-between border-b px-4">
              <BrandLogo compact />
              <Button
                variant="ghost"
                size="icon"
                aria-label={closeMenuLabel}
                onClick={() => setMobileOpen(false)}
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </Button>
            </div>
            {renderLinks(() => setMobileOpen(false))}
            {sidebarFooter ? <div className="border-t p-3">{sidebarFooter}</div> : null}
          </aside>
        </div>
      ) : null}

      {/* Main content area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b bg-card/95 px-4 backdrop-blur lg:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <Button
              variant="outline"
              size="icon"
              className="lg:hidden"
              aria-label={menuLabel}
              onClick={() => setMobileOpen(true)}
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </Button>
            <h1 className="truncate font-heading text-base font-semibold sm:text-lg">{title}</h1>
          </div>
          {headerActions ? (
            <div className="flex shrink-0 items-center gap-2">{headerActions}</div>
          ) : null}
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
