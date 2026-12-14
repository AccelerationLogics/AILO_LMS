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
  EmptyState,
} from '@ca/ui';
import type { LiveClassPublicView } from './contracts';
import { ClockIcon, LockIcon, VideoCameraIcon } from './icons';
import { examMessages } from './messages';
import { getMockLiveClasses } from './mock-data';
import { SupportSectionTabs } from './section-tabs';
import { formatUtcDateTime, getLiveClassAccessState } from './support-utils';

export function LiveClassesClient(): React.JSX.Element {
  const [anchorNowMs, setAnchorNowMs] = React.useState<number | null>(null);

  React.useEffect(() => {
    setAnchorNowMs(Date.now());
    const interval = setInterval(() => {
      setAnchorNowMs(Date.now());
    }, 15_000);
    return () => clearInterval(interval);
  }, []);

  const effectiveNowMs = anchorNowMs ?? Date.parse('2026-12-14T06:00:00.000Z');
  const classes: readonly LiveClassPublicView[] = React.useMemo(
    () => getMockLiveClasses(effectiveNowMs),
    [effectiveNowMs],
  );

  return (
    <div className="space-y-6">
      <SupportSectionTabs currentPath="/support/live-classes" />

      <section className="rounded-xl border bg-card p-5 shadow-sm sm:p-6">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-secondary">
            <VideoCameraIcon className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h2 className="font-heading text-xl font-bold tracking-tight sm:text-2xl">
              {examMessages.support.liveClasses.heading}
            </h2>
            <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
              {examMessages.support.liveClasses.subheading}
            </p>
          </div>
        </div>
      </section>

      {classes.length === 0 ? (
        <EmptyState
          title={examMessages.support.liveClasses.emptyTitle}
          description={examMessages.support.liveClasses.emptyDescription}
        />
      ) : (
        <section className="grid gap-4 md:grid-cols-2">
          {classes.map((item) => {
            const access = getLiveClassAccessState({
              isEnrolled: item.isEnrolled,
              startsAtIso: item.startsAt,
              endsAtIso: item.endsAt,
              meetUrl: item.meetUrl ?? '',
              nowMs: effectiveNowMs,
            });
            const canJoin = access.canJoin && item.meetUrl !== null;

            const statusBadge =
              access.status === 'live_open'
                ? {
                    variant: 'default' as const,
                    label: examMessages.support.liveClasses.statusLiveOpen,
                  }
                : access.status === 'not_enrolled'
                  ? {
                      variant: 'destructive' as const,
                      label: examMessages.support.liveClasses.statusNotEnrolled,
                    }
                  : access.status === 'ended'
                    ? {
                        variant: 'outline' as const,
                        label: examMessages.support.liveClasses.statusEnded,
                      }
                    : {
                        variant: 'secondary' as const,
                        label: examMessages.support.liveClasses.statusUpcomingLocked,
                      };

            return (
              <Card key={item.id} className="flex flex-col justify-between">
                <CardHeader className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Badge variant="secondary">{item.batchTitle}</Badge>
                    <Badge variant={item.isEnrolled ? 'outline' : 'destructive'}>
                      {item.isEnrolled
                        ? examMessages.support.liveClasses.enrolledBadge
                        : examMessages.support.liveClasses.notEnrolledBadge}
                    </Badge>
                  </div>
                  <CardTitle className="text-base sm:text-lg">{item.title}</CardTitle>
                  <CardDescription>{item.facultyName}</CardDescription>
                </CardHeader>

                <CardContent className="space-y-3 text-sm">
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <ClockIcon className="h-3.5 w-3.5 shrink-0" />
                    <span>
                      {formatUtcDateTime(item.startsAt)} — {formatUtcDateTime(item.endsAt)}
                    </span>
                  </div>

                  <Badge variant={statusBadge.variant}>{statusBadge.label}</Badge>

                  {access.status === 'upcoming_locked' ? (
                    <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <LockIcon className="h-3.5 w-3.5 shrink-0" />
                      <span>
                        {examMessages.support.liveClasses.opensAtPrefix}{' '}
                        {formatUtcDateTime(access.opensAtIso)}
                      </span>
                    </p>
                  ) : null}

                  {access.status === 'ended' && item.recordingLessonId ? (
                    <p className="text-xs text-muted-foreground">
                      {examMessages.support.liveClasses.recordingAvailable}
                    </p>
                  ) : null}
                </CardContent>

                <CardFooter className="flex flex-wrap gap-2">
                  {canJoin && item.meetUrl ? (
                    <Button asChild size="sm">
                      <a href={item.meetUrl} target="_blank" rel="noopener noreferrer">
                        <VideoCameraIcon className="h-4 w-4" />
                        <span>{examMessages.support.liveClasses.joinMeetButton}</span>
                      </a>
                    </Button>
                  ) : access.status === 'ended' && item.recordingLessonId ? (
                    <Button asChild size="sm" variant="outline">
                      <Link href="/courses">
                        {examMessages.support.liveClasses.openRecordingButton}
                      </Link>
                    </Button>
                  ) : (
                    <Button size="sm" variant="outline" disabled>
                      <LockIcon className="h-3.5 w-3.5" />
                      <span>{examMessages.support.liveClasses.joinMeetButton}</span>
                    </Button>
                  )}
                </CardFooter>
              </Card>
            );
          })}
        </section>
      )}
    </div>
  );
}
