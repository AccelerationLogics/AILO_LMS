'use client';

import Link from 'next/link';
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
  cn,
} from '@ca/ui';
import type { QuizLeaderboardPayload } from './contracts';
import { ChevronLeftIcon, LockIcon, TrophyIcon } from './icons';
import { examMessages } from './messages';
import { getQuizLeaderboardPayload } from './mock-data';
import { ExamSectionTabs } from './section-tabs';
import { formatCountdown } from './attempt-engine';

interface LeaderboardClientProps {
  readonly quizId: string;
}

export function LeaderboardClient({ quizId }: LeaderboardClientProps): React.JSX.Element {
  const [payload, setPayload] = React.useState<QuizLeaderboardPayload | null>(() =>
    getQuizLeaderboardPayload(quizId, Date.parse('2026-12-14T06:00:00.000Z')),
  );

  React.useEffect(() => {
    setPayload(getQuizLeaderboardPayload(quizId, Date.now()));
  }, [quizId]);

  if (!payload) {
    return (
      <div className="space-y-6">
        <ExamSectionTabs currentPath={`/exams/${quizId}/leaderboard`} />
        <EmptyState
          title={examMessages.leaderboard.notFoundTitle}
          description={examMessages.leaderboard.notFoundDescription}
          action={
            <Button asChild size="sm">
              <Link href="/exams">{examMessages.common.backToExams}</Link>
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <ExamSectionTabs currentPath={`/exams/${quizId}/leaderboard`} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button asChild variant="ghost" size="sm">
          <Link href="/exams">
            <ChevronLeftIcon className="h-4 w-4" />
            <span>{examMessages.common.backToExams}</span>
          </Link>
        </Button>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
            <TrophyIcon className="h-4 w-4 text-accent" />
            <span>{payload.courseTitle}</span>
          </div>
          <CardTitle className="mt-1 text-xl sm:text-2xl">{payload.quiz.title}</CardTitle>
          <CardDescription>
            {payload.totalParticipants} participants · {examMessages.leaderboard.tieNote}
          </CardDescription>
        </CardHeader>
      </Card>

      {!payload.isClosed ? (
        <Card className="border-dashed">
          <CardContent className="flex items-start gap-3 p-6">
            <LockIcon className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" />
            <div className="space-y-1">
              <p className="font-semibold">{examMessages.leaderboard.lockedTitle}</p>
              <p className="text-sm text-muted-foreground">
                {examMessages.leaderboard.lockedDescription}
              </p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <>
          <section className="space-y-3">
            <h2 className="font-heading text-lg font-semibold">
              {examMessages.leaderboard.podiumTitle}
            </h2>
            <div className="grid gap-3 sm:grid-cols-3">
              {payload.entries.slice(0, 3).map((entry) => (
                <Card
                  key={entry.student_id}
                  className={cn(entry.isCurrentStudent && 'border-primary bg-primary/5')}
                >
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <Badge variant={entry.rank === 1 ? 'accent' : 'secondary'}>
                        #{entry.rank}
                      </Badge>
                      {entry.isCurrentStudent ? (
                        <Badge variant="default">{examMessages.leaderboard.youBadge}</Badge>
                      ) : null}
                    </div>
                    <CardTitle className="mt-2 text-base">{entry.studentName}</CardTitle>
                  </CardHeader>
                  <CardContent className="text-sm">
                    <span className="font-heading text-xl font-bold tabular-nums">
                      {entry.score}
                    </span>{' '}
                    <span className="text-muted-foreground">/ {entry.maxScore}</span>
                    <div className="mt-1 text-xs text-muted-foreground tabular-nums">
                      {formatCountdown(entry.attemptDurationSeconds)}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </section>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">{examMessages.leaderboard.tableTitle}</CardTitle>
            </CardHeader>
            <CardContent className="overflow-x-auto p-0">
              <table className="w-full text-left text-sm">
                <thead className="border-y bg-muted/40 text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3 font-medium">
                      {examMessages.leaderboard.columns.rank}
                    </th>
                    <th className="px-4 py-3 font-medium">
                      {examMessages.leaderboard.columns.student}
                    </th>
                    <th className="px-4 py-3 font-medium">
                      {examMessages.leaderboard.columns.score}
                    </th>
                    <th className="px-4 py-3 font-medium">
                      {examMessages.leaderboard.columns.time}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {payload.entries.map((entry) => (
                    <tr
                      key={entry.student_id}
                      className={cn(entry.isCurrentStudent && 'bg-primary/5 font-medium')}
                    >
                      <td className="px-4 py-3 tabular-nums">#{entry.rank}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <span>{entry.studentName}</span>
                          {entry.isCurrentStudent ? (
                            <Badge variant="default">{examMessages.leaderboard.youBadge}</Badge>
                          ) : null}
                        </div>
                      </td>
                      <td className="px-4 py-3 tabular-nums">
                        {entry.score} / {entry.maxScore}
                      </td>
                      <td className="px-4 py-3 tabular-nums text-muted-foreground">
                        {formatCountdown(entry.attemptDurationSeconds)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
