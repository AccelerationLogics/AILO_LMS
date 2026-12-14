import Link from 'next/link';
import * as React from 'react';
import { cn } from '@ca/ui';
import { examMessages } from './messages';

export interface SubNavTab {
  readonly id: string;
  readonly label: string;
  readonly href: string;
  readonly badge?: string;
}

interface SectionTabsProps {
  readonly ariaLabel: string;
  readonly tabs: readonly SubNavTab[];
  readonly currentPath: string;
}

export function SectionTabs({ ariaLabel, tabs, currentPath }: SectionTabsProps): React.JSX.Element {
  return (
    <nav aria-label={ariaLabel} className="flex flex-wrap items-center gap-2 border-b pb-3">
      {tabs.map((tab) => {
        const isExact = currentPath === tab.href;
        const isNested =
          tab.href !== '/support' &&
          tab.href !== '/exams' &&
          tab.href !== '/assignments' &&
          currentPath.startsWith(`${tab.href}/`);
        const isExamRootNested =
          (tab.href === '/exams' && currentPath.startsWith('/exams/')) ||
          (tab.href === '/assignments' && currentPath.startsWith('/assignments/'));
        const active = isExact || isNested || isExamRootNested;

        return (
          <Link
            key={tab.id}
            href={tab.href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium transition-colors',
              active
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'bg-secondary/70 text-secondary-foreground hover:bg-secondary',
            )}
          >
            <span>{tab.label}</span>
            {tab.badge ? (
              <span
                className={cn(
                  'rounded-full px-1.5 py-0.5 text-xs leading-none',
                  active
                    ? 'bg-primary-foreground/20 text-primary-foreground'
                    : 'bg-background text-foreground',
                )}
              >
                {tab.badge}
              </span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}

export function ExamSectionTabs({
  currentPath,
}: {
  readonly currentPath: string;
}): React.JSX.Element {
  const tabs: readonly SubNavTab[] = [
    { id: 'exams', label: examMessages.subnav.exams, href: '/exams' },
    { id: 'assignments', label: examMessages.subnav.assignments, href: '/assignments' },
  ];
  return (
    <SectionTabs ariaLabel={examMessages.subnav.ariaLabel} tabs={tabs} currentPath={currentPath} />
  );
}

export function SupportSectionTabs({
  currentPath,
  unreadNotificationsCount,
}: {
  readonly currentPath: string;
  readonly unreadNotificationsCount?: number;
}): React.JSX.Element {
  const tabs: readonly SubNavTab[] = [
    { id: 'hub', label: examMessages.subnav.supportHub, href: '/support' },
    { id: 'doubts', label: examMessages.subnav.doubts, href: '/support/doubts' },
    {
      id: 'announcements',
      label: examMessages.subnav.announcements,
      href: '/support/announcements',
    },
    {
      id: 'notifications',
      label: examMessages.subnav.notifications,
      href: '/support/notifications',
      badge:
        unreadNotificationsCount && unreadNotificationsCount > 0
          ? String(unreadNotificationsCount)
          : undefined,
    },
    {
      id: 'live-classes',
      label: examMessages.subnav.liveClasses,
      href: '/support/live-classes',
    },
  ];
  return (
    <SectionTabs
      ariaLabel={examMessages.subnav.supportAriaLabel}
      tabs={tabs}
      currentPath={currentPath}
    />
  );
}
