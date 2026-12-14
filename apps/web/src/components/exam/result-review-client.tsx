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
import type { AttemptResultPayload } from './contracts';
import { CheckCircleIcon, ChevronLeftIcon, LockIcon, TrophyIcon, XCircleIcon } from './icons';
import { examMessages } from './messages';
import { getAttemptResultPayload } from './mock-data';
import { ExamSectionTabs } from './section-tabs';

interface ResultReviewClientProps {
  readonly quizId: string;
  readonly attemptId: string;
}

export function ResultReviewClient({
  quizId,
  attemptId,
}: ResultReviewClientProps): React.JSX.Element {
  const [payload, setPayload] = React.useState<AttemptResultPayload | null>(() =>
    getAttemptResultPayload(quizId, attemptId),
  );

  React.useEffect(() => {
    const hydrated = getAttemptResultPayload(quizId, attemptId, window.localStorage);
    setPayload(hydrated);
  }, [quizId, attemptId]);

  if (!payload) {
    return (
      <div className="space-y-6">
        <ExamSectionTabs currentPath={`/exams/${quizId}/results/${attemptId}`} />
        <EmptyState
          title={examMessages.results.notFoundTitle}
          description={examMessages.results.notFoundDescription}
          action={
            <Button asChild size="sm">
              <Link href="/exams">{examMessages.common.backToExams}</Link>
            </Button>
          }
        />
      </div>
    );
  }

  const scorePercent =
    payload.result.max_score > 0
      ? Math.max(0, Math.round((payload.result.score / payload.result.max_score) * 100))
      : 0;

  return (
    <div className="space-y-6">
      <ExamSectionTabs currentPath={`/exams/${quizId}/results/${attemptId}`} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button asChild variant="ghost" size="sm">
          <Link href="/exams">
            <ChevronLeftIcon className="h-4 w-4" />
            <span>{examMessages.common.backToExams}</span>
          </Link>
        </Button>

        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href={`/exams/${quizId}/leaderboard`}>
              <TrophyIcon className="h-4 w-4" />
              <span>{examMessages.results.viewLeaderboard}</span>
            </Link>
          </Button>
          {payload.attempt.attempt_number < payload.quiz.max_attempts ? (
            <Button asChild size="sm">
              <Link href={`/exams/${quizId}`}>{examMessages.results.retakeExam}</Link>
            </Button>
          ) : null}
        </div>
      </div>

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {payload.courseTitle} · Attempt #{payload.attempt.attempt_number}
            </p>
            <CardTitle className="mt-1 text-xl sm:text-2xl">{payload.quiz.title}</CardTitle>
            <CardDescription className="mt-1">
              {examMessages.results.passingLabel(payload.quiz.passing_percent)}
            </CardDescription>
          </div>
          <Badge variant={payload.result.passed ? 'default' : 'destructive'}>
            {payload.result.passed
              ? examMessages.results.passedBadge
              : examMessages.results.failedBadge}
          </Badge>
        </CardHeader>

        <CardContent className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-lg border bg-background p-4">
            <div className="text-xs text-muted-foreground">{examMessages.results.scoreLabel}</div>
            <div className="mt-1 font-heading text-3xl font-bold tabular-nums">
              {payload.result.score}{' '}
              <span className="text-base font-normal text-muted-foreground">
                / {payload.result.max_score}
              </span>
            </div>
            <div className="mt-1 text-xs font-medium text-primary">{scorePercent}%</div>
          </div>

          <div className="rounded-lg border bg-background p-4">
            <div className="text-xs text-muted-foreground">
              {examMessages.results.accuracyLabel}
            </div>
            <div className="mt-1 font-heading text-3xl font-bold tabular-nums">
              {payload.breakdown.accuracyPercent}%
            </div>
            <div className="mt-1 text-xs text-muted-foreground">
              {payload.breakdown.correctCount} / {payload.breakdown.attemptedCount} attempted
            </div>
          </div>

          <div className="rounded-lg border bg-background p-4">
            <div className="text-xs text-muted-foreground">
              {examMessages.results.violationsRecorded}
            </div>
            <div className="mt-1 font-heading text-3xl font-bold tabular-nums">
              {payload.violationCount}
            </div>
            <div className="mt-1 text-xs text-muted-foreground">
              {payload.quiz.max_violations !== null
                ? `Limit: ${payload.quiz.max_violations}`
                : 'Unmonitored'}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{examMessages.results.breakdownTitle}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            <div className="rounded-lg border p-3">
              <div className="text-xs text-muted-foreground">
                {examMessages.results.breakdown.correct}
              </div>
              <div className="mt-1 text-lg font-semibold tabular-nums text-emerald-700">
                {payload.breakdown.correctCount}
              </div>
            </div>
            <div className="rounded-lg border p-3">
              <div className="text-xs text-muted-foreground">
                {examMessages.results.breakdown.incorrect}
              </div>
              <div className="mt-1 text-lg font-semibold tabular-nums text-destructive">
                {payload.breakdown.incorrectCount}
              </div>
            </div>
            <div className="rounded-lg border p-3">
              <div className="text-xs text-muted-foreground">
                {examMessages.results.breakdown.unattempted}
              </div>
              <div className="mt-1 text-lg font-semibold tabular-nums">
                {payload.breakdown.unattemptedCount}
              </div>
            </div>
            <div className="rounded-lg border p-3">
              <div className="text-xs text-muted-foreground">
                {examMessages.results.breakdown.positiveMarks}
              </div>
              <div className="mt-1 text-lg font-semibold tabular-nums">
                +{payload.breakdown.positiveMarks}
              </div>
            </div>
            <div className="rounded-lg border p-3">
              <div className="text-xs text-muted-foreground">
                {examMessages.results.breakdown.negativeDeducted}
              </div>
              <div className="mt-1 text-lg font-semibold tabular-nums text-destructive">
                -{payload.breakdown.negativeDeducted}
              </div>
            </div>
            <div className="rounded-lg border bg-secondary/40 p-3">
              <div className="text-xs text-muted-foreground">
                {examMessages.results.breakdown.netScore}
              </div>
              <div className="mt-1 text-lg font-bold tabular-nums">
                {payload.breakdown.netScore}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <section className="space-y-4">
        <h2 className="font-heading text-lg font-semibold">{examMessages.results.reviewTitle}</h2>

        {!payload.answersUnlocked || !payload.reviewItems ? (
          <Card className="border-dashed">
            <CardContent className="flex items-start gap-3 p-5">
              <LockIcon className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" />
              <div className="space-y-1">
                <p className="font-medium">{examMessages.results.lockedAnswersTitle}</p>
                <p className="text-sm text-muted-foreground">
                  {payload.lockReason === 'answers_hidden'
                    ? examMessages.results.lockedHiddenDescription
                    : examMessages.results.lockedQuizOpenDescription}
                </p>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {payload.reviewItems.map((item) => (
              <Card key={item.questionId}>
                <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0 pb-3">
                  <div className="space-y-1">
                    <span className="text-xs font-medium text-muted-foreground">
                      Question {item.position}
                    </span>
                    <CardTitle className="text-base font-medium leading-relaxed">
                      {item.body}
                    </CardTitle>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <Badge
                      variant={
                        item.status === 'correct'
                          ? 'default'
                          : item.status === 'incorrect'
                            ? 'destructive'
                            : 'outline'
                      }
                    >
                      {item.status === 'correct'
                        ? examMessages.results.statusCorrect
                        : item.status === 'incorrect'
                          ? examMessages.results.statusIncorrect
                          : examMessages.results.statusUnattempted}
                    </Badge>
                    <span className="text-xs font-medium tabular-nums text-muted-foreground">
                      {item.marksAwarded > 0 ? `+${item.marksAwarded}` : item.marksAwarded} /{' '}
                      {item.marks}
                    </span>
                  </div>
                </CardHeader>

                <CardContent className="space-y-3">
                  <div className="space-y-2">
                    {item.options.map((opt) => {
                      const isSelected = item.selectedOptionIds.includes(opt.id);
                      const isCorrect = item.correctOptionIds.includes(opt.id);

                      return (
                        <div
                          key={opt.id}
                          className={cn(
                            'flex flex-wrap items-center justify-between gap-2 rounded-md border px-3 py-2 text-sm',
                            isCorrect && 'border-emerald-500/60 bg-emerald-50/70 text-emerald-950',
                            !isCorrect &&
                              isSelected &&
                              'border-destructive/60 bg-destructive/10 text-destructive',
                          )}
                        >
                          <div className="flex items-center gap-2">
                            {isCorrect ? (
                              <CheckCircleIcon className="h-4 w-4 shrink-0 text-emerald-700" />
                            ) : isSelected ? (
                              <XCircleIcon className="h-4 w-4 shrink-0 text-destructive" />
                            ) : (
                              <span className="inline-block h-4 w-4 shrink-0" />
                            )}
                            <span>{opt.body}</span>
                          </div>
                          <div className="flex items-center gap-1.5 text-xs">
                            {isSelected ? (
                              <Badge variant="outline">{examMessages.results.yourChoiceTag}</Badge>
                            ) : null}
                            {isCorrect ? (
                              <Badge variant="secondary">
                                {examMessages.results.correctChoiceTag}
                              </Badge>
                            ) : null}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {item.explanation ? (
                    <div className="rounded-md bg-muted/60 p-3 text-sm">
                      <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        {examMessages.results.explanationLabel}
                      </div>
                      <p className="mt-1 text-foreground">{item.explanation}</p>
                    </div>
                  ) : null}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
