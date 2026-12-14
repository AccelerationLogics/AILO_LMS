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
import {
  buildActiveAttemptPointerKey,
  buildAttemptStorageKey,
  restoreAttemptSnapshotFromStorage,
} from './attempt-engine';
import type { QuizSummaryCard } from './contracts';
import {
  CheckCircleIcon,
  ClockIcon,
  FileTextIcon,
  LockIcon,
  MaximizeIcon,
  TrophyIcon,
} from './icons';
import { examMessages } from './messages';
import { listQuizSummaries, MOCK_CURRENT_STUDENT } from './mock-data';
import { ExamSectionTabs } from './section-tabs';
import { formatMinutesLabel, formatUtcDateTime, getAssessmentScheduleState } from './support-utils';

type KindFilter = 'all' | 'mock' | 'quiz';
type StatusFilter = 'all' | 'open' | 'upcoming' | 'completed';

export function ExamsHubClient(): React.JSX.Element {
  const [kindFilter, setKindFilter] = React.useState<KindFilter>('all');
  const [statusFilter, setStatusFilter] = React.useState<StatusFilter>('all');
  const [nowMs, setNowMs] = React.useState<number | null>(null);
  const [localActiveQuizIds, setLocalActiveQuizIds] = React.useState<readonly string[]>([]);
  const [summaries] = React.useState<readonly QuizSummaryCard[]>(() => listQuizSummaries());

  React.useEffect(() => {
    setNowMs(Date.now());
    const activeIds: string[] = [];
    for (const item of summaries) {
      const pointerKey = buildActiveAttemptPointerKey(MOCK_CURRENT_STUDENT.id, item.quiz.id);
      const attemptId = window.localStorage.getItem(pointerKey);
      if (attemptId) {
        const snapshot = restoreAttemptSnapshotFromStorage(
          window.localStorage,
          buildAttemptStorageKey(MOCK_CURRENT_STUDENT.id, item.quiz.id, attemptId),
        );
        if (snapshot) activeIds.push(item.quiz.id);
      }
    }
    setLocalActiveQuizIds(activeIds);
  }, [summaries]);

  const effectiveNowMs = nowMs ?? Date.parse('2026-12-14T06:00:00.000Z');

  const filtered = React.useMemo(() => {
    return summaries.filter((item) => {
      if (kindFilter !== 'all' && item.quiz.kind !== kindFilter) return false;
      const sched = getAssessmentScheduleState(
        item.quiz.starts_at,
        item.quiz.ends_at,
        effectiveNowMs,
      );
      if (statusFilter === 'open') return sched === 'open' || sched === 'closing_soon';
      if (statusFilter === 'upcoming') return sched === 'upcoming';
      if (statusFilter === 'completed') return item.latestCompletedAttemptId !== null;
      return true;
    });
  }, [summaries, kindFilter, statusFilter, effectiveNowMs]);

  const openCount = summaries.filter((item) => {
    const sched = getAssessmentScheduleState(
      item.quiz.starts_at,
      item.quiz.ends_at,
      effectiveNowMs,
    );
    return sched === 'open' || sched === 'closing_soon';
  }).length;
  const resumableCount = summaries.filter(
    (item) => item.activeAttemptId !== null || localActiveQuizIds.includes(item.quiz.id),
  ).length;
  const completedCount = summaries.filter((item) => item.latestCompletedAttemptId !== null).length;

  return (
    <div className="space-y-6">
      <ExamSectionTabs currentPath="/exams" />

      <section className="rounded-xl border bg-card p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <Badge variant="accent">{examMessages.hub.badge}</Badge>
            <h2 className="font-heading text-xl font-bold tracking-tight sm:text-2xl">
              {examMessages.hub.heading}
            </h2>
            <p className="max-w-2xl text-sm text-muted-foreground">{examMessages.hub.subheading}</p>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link href="/assignments">{examMessages.subnav.assignments}</Link>
          </Button>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          <div className="rounded-lg border bg-background p-3.5">
            <div className="text-xs font-medium text-muted-foreground">
              {examMessages.hub.stats.available}
            </div>
            <div className="mt-1 font-heading text-2xl font-bold">{openCount}</div>
          </div>
          <div className="rounded-lg border bg-background p-3.5">
            <div className="text-xs font-medium text-muted-foreground">
              {examMessages.hub.stats.inProgress}
            </div>
            <div className="mt-1 font-heading text-2xl font-bold">{resumableCount}</div>
          </div>
          <div className="rounded-lg border bg-background p-3.5">
            <div className="text-xs font-medium text-muted-foreground">
              {examMessages.hub.stats.completed}
            </div>
            <div className="mt-1 font-heading text-2xl font-bold">{completedCount}</div>
          </div>
        </div>
      </section>

      <section className="flex flex-wrap items-center justify-between gap-3">
        <div
          className="flex flex-wrap items-center gap-2"
          role="group"
          aria-label="Assessment kind"
        >
          {(
            [
              ['all', examMessages.hub.filters.allKinds],
              ['mock', examMessages.hub.filters.mockOnly],
              ['quiz', examMessages.hub.filters.quizOnly],
            ] as const
          ).map(([value, label]) => (
            <Button
              key={value}
              size="sm"
              variant={kindFilter === value ? 'default' : 'outline'}
              onClick={() => setKindFilter(value)}
            >
              {label}
            </Button>
          ))}
        </div>

        <div
          className="flex flex-wrap items-center gap-2"
          role="group"
          aria-label="Assessment status"
        >
          {(
            [
              ['all', examMessages.hub.filters.allStatuses],
              ['open', examMessages.hub.filters.openOnly],
              ['upcoming', examMessages.hub.filters.upcomingOnly],
              ['completed', examMessages.hub.filters.completedOnly],
            ] as const
          ).map(([value, label]) => (
            <Button
              key={value}
              size="sm"
              variant={statusFilter === value ? 'secondary' : 'ghost'}
              onClick={() => setStatusFilter(value)}
            >
              {label}
            </Button>
          ))}
        </div>
      </section>

      {filtered.length === 0 ? (
        <EmptyState
          title={examMessages.hub.emptyTitle}
          description={examMessages.hub.emptyDescription}
          action={
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setKindFilter('all');
                setStatusFilter('all');
              }}
            >
              {examMessages.hub.emptyReset}
            </Button>
          }
        />
      ) : (
        <section className="grid gap-4 md:grid-cols-2">
          {filtered.map((item) => {
            const scheduleState = getAssessmentScheduleState(
              item.quiz.starts_at,
              item.quiz.ends_at,
              effectiveNowMs,
            );
            const hasResumable =
              item.activeAttemptId !== null || localActiveQuizIds.includes(item.quiz.id);
            const attemptsRemaining = Math.max(0, item.quiz.max_attempts - item.attemptsUsed);
            const canLaunch =
              (scheduleState === 'open' || scheduleState === 'closing_soon') &&
              (hasResumable || attemptsRemaining > 0);

            const scheduleBadgeVariant =
              scheduleState === 'open'
                ? 'default'
                : scheduleState === 'closing_soon'
                  ? 'accent'
                  : 'outline';

            const scheduleBadgeText =
              scheduleState === 'open'
                ? examMessages.hub.card.statusOpen
                : scheduleState === 'closing_soon'
                  ? examMessages.hub.card.statusClosingSoon
                  : scheduleState === 'upcoming'
                    ? examMessages.hub.card.statusUpcoming
                    : examMessages.hub.card.statusClosed;

            return (
              <Card key={item.quiz.id} className="flex flex-col justify-between">
                <CardHeader className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="secondary">{item.levelLabel}</Badge>
                      <Badge variant="outline">
                        {item.quiz.kind === 'mock'
                          ? examMessages.hub.card.kindMock
                          : examMessages.hub.card.kindQuiz}
                      </Badge>
                    </div>
                    <Badge variant={scheduleBadgeVariant}>{scheduleBadgeText}</Badge>
                  </div>

                  <div>
                    <CardTitle className="text-base sm:text-lg">{item.quiz.title}</CardTitle>
                    <CardDescription className="mt-1">{item.courseTitle}</CardDescription>
                  </div>
                </CardHeader>

                <CardContent className="space-y-3 text-sm">
                  <div className="grid grid-cols-2 gap-2 rounded-lg bg-muted/50 p-3 text-xs sm:grid-cols-3">
                    <div className="flex items-center gap-1.5">
                      <FileTextIcon className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                      <span>
                        {item.questionCount}{' '}
                        {item.questionCount === 1
                          ? examMessages.common.questionUnit
                          : examMessages.common.questionsUnit}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <ClockIcon className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                      <span>{formatMinutesLabel(item.quiz.duration_seconds)}</span>
                    </div>
                    <div className="col-span-2 sm:col-span-1">
                      <span className="font-medium">
                        {item.totalMarks} {examMessages.common.marksUnit}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <span>
                      {item.quiz.negative_marks > 0
                        ? examMessages.common.negativeMarkingLabel(item.quiz.negative_marks)
                        : examMessages.common.noNegativeMarking}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {examMessages.hub.card.attemptsLabel(
                        item.attemptsUsed,
                        item.quiz.max_attempts,
                      )}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {item.quiz.enforce_fullscreen ? (
                      <span className="inline-flex items-center gap-1 rounded bg-secondary px-2 py-0.5 text-xs text-secondary-foreground">
                        <MaximizeIcon className="h-3 w-3" />
                        {examMessages.hub.card.fullscreenTag}
                      </span>
                    ) : null}
                    {item.quiz.show_answers_after_close ? (
                      <span className="inline-flex items-center gap-1 rounded bg-secondary px-2 py-0.5 text-xs text-secondary-foreground">
                        <LockIcon className="h-3 w-3" />
                        {examMessages.hub.card.answersAfterCloseTag}
                      </span>
                    ) : null}
                  </div>

                  {item.quiz.ends_at ? (
                    <p className="text-xs text-muted-foreground">
                      {examMessages.hub.card.closesLabel}: {formatUtcDateTime(item.quiz.ends_at)}
                    </p>
                  ) : null}

                  {item.latestScore !== null && item.latestPassed !== null ? (
                    <div className="flex items-center gap-2 rounded-md border bg-background px-3 py-2 text-xs font-medium">
                      <CheckCircleIcon className="h-4 w-4 shrink-0 text-primary" />
                      <span>
                        {examMessages.hub.card.latestScoreLabel(
                          item.latestScore,
                          item.totalMarks,
                          item.latestPassed,
                        )}
                      </span>
                    </div>
                  ) : null}
                </CardContent>

                <CardFooter className="flex flex-wrap gap-2">
                  {canLaunch ? (
                    <Button asChild size="sm">
                      <Link href={`/exams/${item.quiz.id}`}>
                        {hasResumable
                          ? examMessages.hub.card.resumeAttempt
                          : item.attemptsUsed > 0
                            ? examMessages.hub.card.retakeExam
                            : examMessages.hub.card.startExam}
                      </Link>
                    </Button>
                  ) : attemptsRemaining === 0 && scheduleState !== 'closed' ? (
                    <Button size="sm" variant="outline" disabled>
                      {examMessages.hub.card.attemptsExhausted}
                    </Button>
                  ) : null}

                  {item.latestCompletedAttemptId ? (
                    <Button asChild size="sm" variant="secondary">
                      <Link
                        href={`/exams/${item.quiz.id}/results/${item.latestCompletedAttemptId}`}
                      >
                        {examMessages.hub.card.viewResult}
                      </Link>
                    </Button>
                  ) : null}

                  {item.leaderboardAvailable ? (
                    <Button asChild size="sm" variant="outline">
                      <Link href={`/exams/${item.quiz.id}/leaderboard`}>
                        <TrophyIcon className="h-3.5 w-3.5" />
                        <span>{examMessages.hub.card.viewLeaderboard}</span>
                      </Link>
                    </Button>
                  ) : null}
                </CardFooter>
              </Card>
            );
          })}
        </section>
      )}
    </div>
  );
}
