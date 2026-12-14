'use client';

import * as React from 'react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
} from '@ca/ui';
import type { AnnouncementView } from './contracts';
import { MegaphoneIcon } from './icons';
import { examMessages } from './messages';
import { MOCK_ANNOUNCEMENTS } from './mock-data';
import { SupportSectionTabs } from './section-tabs';
import { formatUtcDateTime } from './support-utils';

type ScopeFilter = 'all' | 'batch' | 'global';

export function AnnouncementsClient(): React.JSX.Element {
  const [items, setItems] = React.useState<readonly AnnouncementView[]>(MOCK_ANNOUNCEMENTS);
  const [scopeFilter, setScopeFilter] = React.useState<ScopeFilter>('all');

  const filtered = React.useMemo(() => {
    return items.filter((item) => {
      if (scopeFilter === 'batch') return item.batch_id !== null;
      if (scopeFilter === 'global') return item.batch_id === null;
      return true;
    });
  }, [items, scopeFilter]);

  const markRead = (id: string): void => {
    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, isRead: true } : item)));
  };

  return (
    <div className="space-y-5">
      <SupportSectionTabs currentPath="/support/announcements" />

      <div
        className="flex flex-wrap items-center gap-2"
        role="group"
        aria-label="Announcement scope"
      >
        {(
          [
            ['all', examMessages.support.announcements.allBatches],
            ['batch', examMessages.support.announcements.batchOnly],
            ['global', examMessages.support.announcements.instituteWide],
          ] as const
        ).map(([val, label]) => (
          <Button
            key={val}
            size="sm"
            variant={scopeFilter === val ? 'default' : 'outline'}
            onClick={() => setScopeFilter(val)}
          >
            {label}
          </Button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title={examMessages.support.announcements.emptyTitle}
          description={examMessages.support.announcements.emptyDescription}
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((item) => (
            <Card key={item.id}>
              <CardHeader className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <MegaphoneIcon className="h-4 w-4 text-primary" />
                    <Badge variant="secondary">
                      {item.batchTitle ?? examMessages.support.announcements.instituteWide}
                    </Badge>
                    {!item.isRead ? (
                      <Badge variant="accent">
                        {examMessages.support.announcements.unreadBadge}
                      </Badge>
                    ) : null}
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {formatUtcDateTime(item.published_at ?? item.created_at)}
                  </span>
                </div>
                <CardTitle className="text-base sm:text-lg">{item.title}</CardTitle>
                <CardDescription className="text-foreground/90">{item.body}</CardDescription>
              </CardHeader>
              {!item.isRead ? (
                <CardContent className="pt-0">
                  <Button size="sm" variant="ghost" onClick={() => markRead(item.id)}>
                    {examMessages.support.announcements.markRead}
                  </Button>
                </CardContent>
              ) : null}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
