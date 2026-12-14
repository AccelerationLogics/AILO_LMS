'use client';

import Link from 'next/link';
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
} from '@ca/ui';
import { BellIcon, MegaphoneIcon, MessageSquareIcon, VideoCameraIcon } from './icons';
import { examMessages } from './messages';
import {
  MOCK_ANNOUNCEMENTS,
  MOCK_DOUBT_TOPICS,
  MOCK_NOTIFICATIONS,
  getMockLiveClasses,
} from './mock-data';
import { SupportSectionTabs } from './section-tabs';

export function SupportHubClient(): React.JSX.Element {
  const [liveOpenCount, setLiveOpenCount] = React.useState<number>(1);
  const unreadNotifications = MOCK_NOTIFICATIONS.filter((n) => n.read_at === null).length;
  const unreadAnnouncements = MOCK_ANNOUNCEMENTS.filter((a) => !a.isRead).length;
  const openDoubts = MOCK_DOUBT_TOPICS.filter((t) => !t.resolved).length;

  React.useEffect(() => {
    const classes = getMockLiveClasses(Date.now());
    setLiveOpenCount(classes.filter((c) => c.meetUrl !== null).length);
  }, []);

  const cards = [
    {
      key: 'doubts',
      title: examMessages.support.cards.doubtsTitle,
      description: examMessages.support.cards.doubtsDesc,
      cta: examMessages.support.cards.doubtsCta,
      href: '/support/doubts',
      badge: `${openDoubts} open · ${MOCK_DOUBT_TOPICS.length} total`,
      icon: <MessageSquareIcon className="h-5 w-5 text-primary" />,
    },
    {
      key: 'announcements',
      title: examMessages.support.cards.announcementsTitle,
      description: examMessages.support.cards.announcementsDesc,
      cta: examMessages.support.cards.announcementsCta,
      href: '/support/announcements',
      badge: `${unreadAnnouncements} new`,
      icon: <MegaphoneIcon className="h-5 w-5 text-primary" />,
    },
    {
      key: 'notifications',
      title: examMessages.support.cards.notificationsTitle,
      description: examMessages.support.cards.notificationsDesc,
      cta: examMessages.support.cards.notificationsCta,
      href: '/support/notifications',
      badge: `${unreadNotifications} unread`,
      icon: <BellIcon className="h-5 w-5 text-primary" />,
    },
    {
      key: 'live-classes',
      title: examMessages.support.cards.liveClassesTitle,
      description: examMessages.support.cards.liveClassesDesc,
      cta: examMessages.support.cards.liveClassesCta,
      href: '/support/live-classes',
      badge: `${liveOpenCount} live now`,
      icon: <VideoCameraIcon className="h-5 w-5 text-primary" />,
    },
  ] as const;

  return (
    <div className="space-y-6">
      <SupportSectionTabs currentPath="/support" unreadNotificationsCount={unreadNotifications} />

      <section className="rounded-xl border bg-card p-5 shadow-sm sm:p-6">
        <h2 className="font-heading text-xl font-bold tracking-tight sm:text-2xl">
          {examMessages.support.hubHeading}
        </h2>
        <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
          {examMessages.support.hubSubheading}
        </p>
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        {cards.map((card) => (
          <Card key={card.key} className="flex flex-col justify-between">
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-secondary">
                  {card.icon}
                </div>
                <Badge variant="secondary">{card.badge}</Badge>
              </div>
              <CardTitle className="mt-3 text-lg">{card.title}</CardTitle>
              <CardDescription>{card.description}</CardDescription>
            </CardHeader>
            <CardContent />
            <CardFooter>
              <Button asChild size="sm">
                <Link href={card.href}>{card.cta}</Link>
              </Button>
            </CardFooter>
          </Card>
        ))}
      </section>
    </div>
  );
}
