'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Badge, brandConfig, Button, cn, SidebarShell, type ShellNavItem } from '@ca/ui';
import { learnMessages } from './messages';

const LEARN_SIDEBAR_ITEMS: readonly ShellNavItem[] = [
  { id: 'home', label: learnMessages.shell.navItems.home, href: '/' },
  { id: 'dashboard', label: learnMessages.shell.navItems.dashboard, href: '/dashboard' },
  { id: 'courses', label: learnMessages.shell.navItems.courses, href: '/courses' },
  { id: 'my-courses', label: learnMessages.shell.navItems.myCourses, href: '/my-courses' },
  { id: 'checkout', label: learnMessages.shell.navItems.checkout, href: '/checkout' },
  { id: 'invoices', label: learnMessages.shell.navItems.invoices, href: '/invoices' },
  { id: 'profile', label: learnMessages.shell.navItems.profile, href: '/profile' },
  { id: 'devices', label: learnMessages.shell.navItems.devices, href: '/devices', badge: '2/2' },
  { id: 'exams', label: learnMessages.shell.navItems.exams, href: '/exams' },
  { id: 'support', label: learnMessages.shell.navItems.support, href: '/support' },
  { id: 'login', label: learnMessages.shell.navItems.login, href: '/login' },
];

const LEARN_SUBNAV_ITEMS = [
  { id: 'dashboard', label: learnMessages.shell.subNavItems.dashboard, href: '/dashboard' },
  { id: 'courses', label: learnMessages.shell.subNavItems.courses, href: '/courses' },
  { id: 'my-courses', label: learnMessages.shell.subNavItems.myCourses, href: '/my-courses' },
  { id: 'checkout', label: learnMessages.shell.subNavItems.checkout, href: '/checkout' },
  { id: 'invoices', label: learnMessages.shell.subNavItems.invoices, href: '/invoices' },
  { id: 'profile', label: learnMessages.shell.subNavItems.profile, href: '/profile' },
  { id: 'devices', label: learnMessages.shell.subNavItems.devices, href: '/devices' },
] as const;

export interface LearnShellFrameProps {
  readonly children: React.ReactNode;
}

/**
 * Shared responsive shell and learning sub-navigation bar for all (learn) routes.
 */
export function LearnShellFrame({ children }: LearnShellFrameProps): React.JSX.Element {
  const pathname = usePathname() || '/courses';

  return (
    <SidebarShell
      title={learnMessages.shell.portalTitle}
      navItems={LEARN_SIDEBAR_ITEMS}
      currentPath={pathname}
      menuLabel={learnMessages.shell.openMenu}
      closeMenuLabel={learnMessages.shell.closeMenu}
      navAriaLabel={learnMessages.shell.navAriaLabel}
      headerActions={
        <div className="flex items-center gap-2">
          <Badge variant="accent" className="hidden sm:inline-flex">
            {learnMessages.shell.wave1Badge}
          </Badge>
          <Button asChild size="sm" variant="outline">
            <Link href="/login">{learnMessages.shell.signIn}</Link>
          </Button>
        </div>
      }
      sidebarFooter={
        <p className="text-xs text-muted-foreground">
          {learnMessages.shell.needHelp}{' '}
          <a href={`mailto:${brandConfig.supportEmail}`} className="underline">
            {brandConfig.supportEmail}
          </a>
        </p>
      }
    >
      <div className="space-y-6">
        <nav
          aria-label={learnMessages.shell.subNavAriaLabel}
          className="flex items-center gap-1.5 overflow-x-auto rounded-lg border bg-card p-1.5"
        >
          {LEARN_SUBNAV_ITEMS.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.id}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'shrink-0 rounded-md px-3 py-1.5 text-xs font-medium transition-colors sm:text-sm',
                  active
                    ? 'bg-primary text-primary-foreground shadow-sm'
                    : 'text-muted-foreground hover:bg-secondary hover:text-foreground',
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
        {children}
      </div>
    </SidebarShell>
  );
}
