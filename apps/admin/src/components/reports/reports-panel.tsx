'use client';

import * as React from 'react';
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle } from '@ca/ui';
import { panelMessages } from '../messages';
import { usePanelStore } from '../panel-context';
import { formatPaiseToInr } from '../panel-store';

export function ReportsPanel(): React.JSX.Element {
  const { state } = usePanelStore();

  const paidOrders = state.orders.filter((o) => o.status === 'paid');
  const refundedOrders = state.orders.filter((o) => o.status === 'refunded');
  const grossPaidPaise = paidOrders.reduce((sum, o) => sum + o.amount_paise, 0);
  const gstCollectedPaise = paidOrders.reduce((sum, o) => sum + o.gst_paise, 0);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-heading text-2xl font-bold tracking-tight">
          {panelMessages.reports.title}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">{panelMessages.reports.subtitle}</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{panelMessages.reports.revenueTitle}</CardTitle>
          <CardDescription>{panelMessages.reports.exportCsvNote}</CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-md border p-4">
            <div className="text-xs text-muted-foreground">
              {panelMessages.reports.totalOrdersLabel}
            </div>
            <div className="mt-1 text-2xl font-bold">{paidOrders.length}</div>
          </div>
          <div className="rounded-md border p-4">
            <div className="text-xs text-muted-foreground">
              {panelMessages.reports.grossRevenueLabel}
            </div>
            <div className="mt-1 text-2xl font-bold">{formatPaiseToInr(grossPaidPaise)}</div>
          </div>
          <div className="rounded-md border p-4">
            <div className="text-xs text-muted-foreground">
              {panelMessages.reports.gstCollectedLabel}
            </div>
            <div className="mt-1 text-2xl font-bold">{formatPaiseToInr(gstCollectedPaise)}</div>
          </div>
          <div className="rounded-md border p-4">
            <div className="text-xs text-muted-foreground">
              {panelMessages.reports.refundedOrdersLabel}
            </div>
            <div className="mt-1 text-2xl font-bold">{refundedOrders.length}</div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              {panelMessages.reports.mockPerformanceTitle}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {state.quizzes.map((quiz) => {
              const attempts = state.attempts.filter((a) => a.quiz_id === quiz.id);
              const attemptIds = new Set(attempts.map((a) => a.id));
              const quizResults = state.results.filter((r) => attemptIds.has(r.attempt_id));
              const passed = quizResults.filter((r) => r.passed).length;
              const avgScore =
                quizResults.length > 0
                  ? Math.round(
                      quizResults.reduce((acc, r) => acc + r.score, 0) / quizResults.length,
                    )
                  : 0;
              const violationCount = state.violations.filter((v) =>
                attemptIds.has(v.attempt_id),
              ).length;

              return (
                <div
                  key={quiz.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-md border p-3 text-sm"
                >
                  <div>
                    <div className="font-medium">{quiz.title}</div>
                    <div className="text-xs text-muted-foreground">
                      Attempts: {attempts.length} · Passed: {passed} · Avg Score: {avgScore}
                    </div>
                  </div>
                  <Badge variant={violationCount > 0 ? 'accent' : 'outline'}>
                    {violationCount} violations
                  </Badge>
                </div>
              );
            })}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              {panelMessages.reports.courseEngagementTitle}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {state.courses.map((course) => {
              const directEnrollments = state.enrollments.filter(
                (e) => e.course_id === course.id && e.revoked_at === null,
              ).length;
              const chapterIds = new Set(
                state.chapters.filter((c) => c.course_id === course.id).map((c) => c.id),
              );
              const lessonIds = new Set(
                state.lessons.filter((l) => chapterIds.has(l.chapter_id)).map((l) => l.id),
              );
              const completedCount = state.lessonProgress.filter(
                (lp) => lessonIds.has(lp.lesson_id) && lp.completed_at !== null,
              ).length;

              return (
                <div
                  key={course.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-md border p-3 text-sm"
                >
                  <div>
                    <div className="font-medium">{course.title}</div>
                    <div className="text-xs text-muted-foreground">
                      Direct Enrolments: {directEnrollments} · Completed Lesson Views:{' '}
                      {completedCount}
                    </div>
                  </div>
                  <Badge variant="outline">{course.level}</Badge>
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
