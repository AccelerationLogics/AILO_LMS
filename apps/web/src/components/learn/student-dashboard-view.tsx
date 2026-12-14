'use client';

import * as React from 'react';
import Link from 'next/link';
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
import { evaluateDeviceStatus, isEnrollmentActive, isEnrollmentExpired } from './access-gating';
import {
  AlertTriangleIcon,
  BookOpenIcon,
  CheckCircleIcon,
  ChevronRightIcon,
  SmartphoneIcon,
} from './icons';
import { learnMessages } from './messages';
import {
  CURRENT_DEVICE_FINGERPRINT,
  MOCK_BATCH_COURSES,
  MOCK_COURSES,
  MOCK_DEVICES,
  MOCK_ENROLLMENTS,
  MOCK_LESSON_PROGRESS,
  MOCK_LESSONS,
  MOCK_LIVE_CLASSES,
  MOCK_NOW_ISO,
  MOCK_STUDENT_PROFILE,
  formatDurationSeconds,
  formatUtcDate,
  getCourseProgressStats,
} from './mock-data';
import {
  CourseLevelBadge,
  LearnErrorState,
  LearnLoadingSkeleton,
  ScreenStateToolbar,
  type PreviewableStateKey,
} from './state-controls';

type DashboardPreviewState = Extract<
  PreviewableStateKey,
  'ready' | 'loading' | 'empty' | 'error' | 'expired_enrolment' | 'device_limit_hit'
>;

const DASHBOARD_STATES: readonly DashboardPreviewState[] = [
  'ready',
  'loading',
  'empty',
  'error',
  'expired_enrolment',
  'device_limit_hit',
];

/**
 * Student learning dashboard: resume card, enrolment validity, progress, device status, and live classes.
 */
export function StudentDashboardView(): React.JSX.Element {
  const [previewState, setPreviewState] = React.useState<DashboardPreviewState>('ready');

  const deviceStatus = evaluateDeviceStatus(
    MOCK_DEVICES,
    previewState === 'device_limit_hit' ? 'fp_third_device_blocked' : CURRENT_DEVICE_FINGERPRINT,
  );

  const enrolledItems = React.useMemo(() => {
    const courseById = new Map(MOCK_COURSES.map((course) => [course.id, course]));
    const batchCoursesByBatch = new Map<string, string[]>();
    for (const row of MOCK_BATCH_COURSES) {
      const list = batchCoursesByBatch.get(row.batch_id) ?? [];
      list.push(row.course_id);
      batchCoursesByBatch.set(row.batch_id, list);
    }

    return MOCK_ENROLLMENTS.flatMap((enrollment) => {
      const courseIds = enrollment.course_id
        ? [enrollment.course_id]
        : enrollment.batch_id
          ? (batchCoursesByBatch.get(enrollment.batch_id) ?? [])
          : [];

      return courseIds.flatMap((courseId) => {
        const course = courseById.get(courseId);
        if (!course) {
          return [];
        }
        const active =
          previewState === 'expired_enrolment'
            ? false
            : isEnrollmentActive(enrollment, MOCK_NOW_ISO);
        const expired =
          previewState === 'expired_enrolment' || isEnrollmentExpired(enrollment, MOCK_NOW_ISO);
        const progress = getCourseProgressStats(course.id);

        return [
          {
            enrollment,
            course,
            active,
            expired,
            progress,
          },
        ];
      });
    });
  }, [previewState]);

  const activeItems = enrolledItems.filter((item) => item.active);
  const completedLessonsTotal = MOCK_LESSON_PROGRESS.filter(
    (row) => row.completed_at !== null,
  ).length;

  const resumeItem = activeItems[0] ?? enrolledItems[0] ?? null;
  const resumeLesson = resumeItem?.progress.resumeLessonId
    ? MOCK_LESSONS.find((lesson) => lesson.id === resumeItem.progress.resumeLessonId)
    : undefined;
  const resumeProgressRow = resumeLesson
    ? MOCK_LESSON_PROGRESS.find((row) => row.lesson_id === resumeLesson.id)
    : undefined;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-heading text-2xl font-bold tracking-tight">
            {learnMessages.dashboard.greetingPrefix} {MOCK_STUDENT_PROFILE.name}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">{learnMessages.dashboard.subtitle}</p>
        </div>
        <ScreenStateToolbar
          currentState={previewState}
          options={DASHBOARD_STATES}
          onChange={setPreviewState}
        />
      </div>

      {previewState === 'loading' ? <LearnLoadingSkeleton variant="cards" /> : null}

      {previewState === 'error' ? (
        <LearnErrorState onRetry={() => setPreviewState('ready')} />
      ) : null}

      {previewState === 'empty' ? (
        <EmptyState
          title={learnMessages.dashboard.emptyTitle}
          description={learnMessages.dashboard.emptyDescription}
          action={
            <Button asChild>
              <Link href="/courses">{learnMessages.common.browseCourses}</Link>
            </Button>
          }
        />
      ) : null}

      {previewState !== 'loading' && previewState !== 'error' && previewState !== 'empty' ? (
        <div className="space-y-6">
          {deviceStatus.limitReached ? (
            <Card className="border-amber-500/40 bg-amber-50/70" role="alert">
              <CardContent className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center">
                <div className="flex items-start gap-3">
                  <AlertTriangleIcon className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
                  <div>
                    <p className="text-sm font-semibold text-foreground">
                      {learnMessages.dashboard.deviceWarningTitle}
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">
                      {learnMessages.dashboard.deviceWarningBody}
                    </p>
                  </div>
                </div>
                <Button asChild size="sm" variant="outline" className="shrink-0">
                  <Link href="/devices">{learnMessages.common.manageDevices}</Link>
                </Button>
              </CardContent>
            </Card>
          ) : null}

          {resumeItem && resumeLesson ? (
            <Card className="border-primary/20 bg-gradient-to-r from-primary/5 via-card to-card">
              <CardContent className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
                <div className="min-w-0 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="accent">{learnMessages.dashboard.resumeEyebrow}</Badge>
                    <CourseLevelBadge level={resumeItem.course.level} />
                  </div>
                  <h3 className="font-heading text-lg font-semibold leading-snug">
                    {resumeItem.course.title}
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    {resumeLesson.title}
                    {resumeProgressRow && resumeProgressRow.last_position_seconds > 0
                      ? ` • ${formatDurationSeconds(resumeProgressRow.last_position_seconds)}`
                      : ''}
                  </p>
                  <div className="flex max-w-sm items-center gap-3 pt-1">
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-secondary">
                      <div
                        className="h-full rounded-full bg-primary transition-all"
                        style={{ width: `${resumeItem.progress.percent}%` }}
                      />
                    </div>
                    <span className="text-xs font-medium tabular-nums text-muted-foreground">
                      {resumeItem.progress.percent}%
                    </span>
                  </div>
                </div>
                {resumeItem.expired ? (
                  <Button asChild className="shrink-0">
                    <Link href={`/checkout?courseId=${resumeItem.course.id}&renew=1`}>
                      {learnMessages.common.renewEnrolment}
                    </Link>
                  </Button>
                ) : (
                  <Button asChild className="shrink-0">
                    <Link href={`/courses/${resumeItem.course.id}/lessons/${resumeLesson.id}`}>
                      {learnMessages.dashboard.resumeAction}
                      <ChevronRightIcon className="h-4 w-4" />
                    </Link>
                  </Button>
                )}
              </CardContent>
            </Card>
          ) : null}

          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>{learnMessages.dashboard.metrics.activeCourses}</CardDescription>
                <CardTitle className="text-2xl tabular-nums">{activeItems.length}</CardTitle>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>
                  {learnMessages.dashboard.metrics.completedLectures}
                </CardDescription>
                <CardTitle className="text-2xl tabular-nums">{completedLessonsTotal}</CardTitle>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>
                  {learnMessages.dashboard.metrics.registeredDevices}
                </CardDescription>
                <CardTitle className="flex items-center gap-2 text-2xl tabular-nums">
                  <SmartphoneIcon className="h-5 w-5 text-muted-foreground" />
                  {deviceStatus.activeCount} / {deviceStatus.maxDevices}
                </CardTitle>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>{learnMessages.dashboard.metrics.upcomingLive}</CardDescription>
                <CardTitle className="text-2xl tabular-nums">{MOCK_LIVE_CLASSES.length}</CardTitle>
              </CardHeader>
            </Card>
          </section>

          <div className="grid gap-6 lg:grid-cols-3">
            <section className="space-y-3 lg:col-span-2">
              <div className="flex items-center justify-between">
                <h3 className="font-heading text-lg font-semibold">
                  {learnMessages.dashboard.activeEnrolmentsTitle}
                </h3>
                <Button asChild variant="link" size="sm">
                  <Link href="/my-courses">{learnMessages.dashboard.viewAllCourses}</Link>
                </Button>
              </div>
              <div className="space-y-3">
                {enrolledItems.map((item) => (
                  <Card key={item.enrollment.id}>
                    <CardContent className="flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center">
                      <div className="min-w-0 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <CourseLevelBadge level={item.course.level} />
                          {item.expired ? (
                            <Badge variant="destructive">
                              {learnMessages.dashboard.expiredLabel}
                            </Badge>
                          ) : (
                            <Badge variant="outline">
                              {item.enrollment.valid_until
                                ? `${learnMessages.dashboard.validUntilPrefix} ${formatUtcDate(item.enrollment.valid_until)}`
                                : learnMessages.dashboard.lifetimeAccess}
                            </Badge>
                          )}
                        </div>
                        <p className="truncate font-heading text-base font-semibold">
                          {item.course.title}
                        </p>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <CheckCircleIcon className="h-3.5 w-3.5 text-primary" />
                          <span>
                            {item.progress.completedCount} / {item.progress.totalCount}{' '}
                            {learnMessages.courseDetail.lessonsUnit} ({item.progress.percent}%)
                          </span>
                        </div>
                      </div>
                      <div className="flex shrink-0 gap-2">
                        {item.expired ? (
                          <Button asChild size="sm">
                            <Link href={`/checkout?courseId=${item.course.id}&renew=1`}>
                              {learnMessages.common.renewEnrolment}
                            </Link>
                          </Button>
                        ) : (
                          <Button asChild size="sm" variant="secondary">
                            <Link href={`/courses/${item.course.id}`}>
                              <BookOpenIcon className="h-4 w-4" />
                              {learnMessages.common.continueLearning}
                            </Link>
                          </Button>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </section>

            <aside className="space-y-3">
              <h3 className="font-heading text-lg font-semibold">
                {learnMessages.dashboard.upcomingLiveTitle}
              </h3>
              {MOCK_LIVE_CLASSES.map((live) => (
                <Card key={live.id}>
                  <CardHeader className="pb-3">
                    <Badge variant="secondary" className="w-fit">
                      {formatUtcDate(live.starts_at)}
                    </Badge>
                    <CardTitle className="pt-1 text-base">{live.title}</CardTitle>
                    <CardDescription>{learnMessages.dashboard.liveWindowHint}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Button asChild size="sm" variant="outline" className="w-full">
                      <Link href="/support">{learnMessages.dashboard.openSupportHub}</Link>
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </aside>
          </div>
        </div>
      ) : null}
    </div>
  );
}
