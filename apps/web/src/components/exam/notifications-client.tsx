'use client';

import * as React from 'react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  EmptyState,
  cn,
} from '@ca/ui';
import type { NotificationPreferenceRequest, NotificationsRow } from './contracts';
import { BellIcon, CheckCircleIcon } from './icons';
import { examMessages } from './messages';
import { DEFAULT_NOTIFICATION_PREFERENCES, MOCK_NOTIFICATIONS } from './mock-data';
import { SupportSectionTabs } from './section-tabs';
import { formatUtcDateTime } from './support-utils';

export function NotificationsClient(): React.JSX.Element {
  const [notifications, setNotifications] =
    React.useState<readonly NotificationsRow[]>(MOCK_NOTIFICATIONS);
  const [filter, setFilter] = React.useState<'all' | 'unread'>('all');
  const [preferences, setPreferences] = React.useState<NotificationPreferenceRequest>(
    DEFAULT_NOTIFICATION_PREFERENCES,
  );
  const [prefsSavedBanner, setPrefsSavedBanner] = React.useState<boolean>(false);

  const unreadCount = notifications.filter((n) => n.read_at === null).length;

  const visibleNotifications = React.useMemo(() => {
    if (filter === 'unread') {
      return notifications.filter((n) => n.read_at === null);
    }
    return notifications;
  }, [notifications, filter]);

  const markRead = (id: string): void => {
    const nowIso = new Date().toISOString();
    setNotifications((prev) =>
      prev.map((n) => (n.id === id && n.read_at === null ? { ...n, read_at: nowIso } : n)),
    );
  };

  const markAllRead = (): void => {
    const nowIso = new Date().toISOString();
    setNotifications((prev) =>
      prev.map((n) => (n.read_at === null ? { ...n, read_at: nowIso } : n)),
    );
  };

  const handleSavePreferences = (event: React.FormEvent): void => {
    event.preventDefault();
    setPrefsSavedBanner(true);
  };

  return (
    <div className="space-y-6">
      <SupportSectionTabs
        currentPath="/support/notifications"
        unreadNotificationsCount={unreadCount}
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        {/* Notifications Feed */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant={filter === 'all' ? 'default' : 'outline'}
                onClick={() => setFilter('all')}
              >
                {examMessages.support.notifications.filterAll}
              </Button>
              <Button
                size="sm"
                variant={filter === 'unread' ? 'default' : 'outline'}
                onClick={() => setFilter('unread')}
              >
                {examMessages.support.notifications.filterUnread} ({unreadCount})
              </Button>
            </div>

            <Button size="sm" variant="ghost" disabled={unreadCount === 0} onClick={markAllRead}>
              {examMessages.support.notifications.markAllRead}
            </Button>
          </div>

          {visibleNotifications.length === 0 ? (
            <EmptyState
              compact
              title={examMessages.support.notifications.emptyTitle}
              description={examMessages.support.notifications.emptyDescription}
            />
          ) : (
            <div className="space-y-3">
              {visibleNotifications.map((item) => {
                const isUnread = item.read_at === null;
                return (
                  <Card key={item.id} className={cn(isUnread && 'border-primary/40 bg-primary/5')}>
                    <CardHeader className="space-y-1.5 pb-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <BellIcon className="h-4 w-4 text-primary" />
                          <Badge variant="outline">{item.kind.replace(/_/g, ' ')}</Badge>
                          {isUnread ? <Badge variant="accent">Unread</Badge> : null}
                        </div>
                        <span className="text-xs text-muted-foreground">
                          {formatUtcDateTime(item.created_at)}
                        </span>
                      </div>
                      <CardTitle className="text-base">{item.title}</CardTitle>
                      <CardDescription className="text-foreground/90">{item.body}</CardDescription>
                    </CardHeader>
                    {isUnread ? (
                      <CardFooter className="pt-0">
                        <Button size="sm" variant="ghost" onClick={() => markRead(item.id)}>
                          {examMessages.support.notifications.markRead}
                        </Button>
                      </CardFooter>
                    ) : null}
                  </Card>
                );
              })}
            </div>
          )}
        </section>

        {/* Channel Preferences matching NotificationPreferenceRequest */}
        <aside>
          <Card>
            <form onSubmit={handleSavePreferences}>
              <CardHeader>
                <CardTitle className="text-base">
                  {examMessages.support.notifications.preferencesTitle}
                </CardTitle>
                <CardDescription>
                  {examMessages.support.notifications.preferencesDescription}
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-4 text-sm">
                <label className="flex cursor-pointer items-start gap-3 rounded-lg border p-3">
                  <input
                    type="checkbox"
                    checked={preferences.email}
                    onChange={(e) => {
                      setPrefsSavedBanner(false);
                      setPreferences((prev) => ({ ...prev, email: e.target.checked }));
                    }}
                    className="mt-1 h-4 w-4 accent-primary"
                  />
                  <div>
                    <div className="font-medium">
                      {examMessages.support.notifications.emailLabel}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {examMessages.support.notifications.emailHint}
                    </div>
                  </div>
                </label>

                <label className="flex cursor-pointer items-start gap-3 rounded-lg border p-3">
                  <input
                    type="checkbox"
                    checked={preferences.whatsapp}
                    onChange={(e) => {
                      setPrefsSavedBanner(false);
                      setPreferences((prev) => ({ ...prev, whatsapp: e.target.checked }));
                    }}
                    className="mt-1 h-4 w-4 accent-primary"
                  />
                  <div>
                    <div className="font-medium">
                      {examMessages.support.notifications.whatsappLabel}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {examMessages.support.notifications.whatsappHint}
                    </div>
                  </div>
                </label>

                <label className="flex cursor-pointer items-start gap-3 rounded-lg border p-3">
                  <input
                    type="checkbox"
                    checked={preferences.webPush}
                    onChange={(e) => {
                      setPrefsSavedBanner(false);
                      setPreferences((prev) => ({ ...prev, webPush: e.target.checked }));
                    }}
                    className="mt-1 h-4 w-4 accent-primary"
                  />
                  <div>
                    <div className="font-medium">
                      {examMessages.support.notifications.webPushLabel}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {examMessages.support.notifications.webPushHint}
                    </div>
                  </div>
                </label>

                {prefsSavedBanner ? (
                  <div
                    role="status"
                    className="flex items-center gap-2 rounded-md bg-emerald-50 p-2.5 text-xs font-medium text-emerald-900"
                  >
                    <CheckCircleIcon className="h-4 w-4 shrink-0" />
                    <span>{examMessages.support.notifications.preferencesSaved}</span>
                  </div>
                ) : null}
              </CardContent>

              <CardFooter>
                <Button type="submit" size="sm">
                  {examMessages.support.notifications.savePreferences}
                </Button>
              </CardFooter>
            </form>
          </Card>
        </aside>
      </div>
    </div>
  );
}
