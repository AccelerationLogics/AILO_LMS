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
import { evaluateDeviceStatus } from './access-gating';
import { AlertTriangleIcon, CheckCircleIcon, ChevronRightIcon, LockIcon, PlayIcon } from './icons';
import { learnMessages } from './messages';
import {
  CURRENT_DEVICE_FINGERPRINT,
  MOCK_COURSE_META,
  MOCK_COURSES,
  MOCK_DEVICES,
  MOCK_LESSON_META,
  MOCK_LESSON_PROGRESS,
  formatDurationSeconds,
  formatUtcDate,
  getCourseChaptersAndLessons,
  getCourseEnrollmentStatus,
  getCourseProgressStats,
  getMockLessonViewsUsed,
} from './mock-data';
import { formatInrFromPaise } from './pricing';
import {
  CourseLevelBadge,
  LearnErrorState,
  LearnLoadingSkeleton,
  ScreenStateToolbar,
  type PreviewableStateKey,
} from './state-controls';

type DetailState = PreviewableStateKey;

const DETAIL_STATES: readonly DetailState[] = [
  'ready',
  'loading',
  'empty',
  'error',
  'expired_enrolment',
  'device_limit_hit',
  'view_limit_hit',
];

export interface CourseDetailViewProps {
  readonly courseId: string;
}

/**
 * Course overview, syllabus outline with free previews, progress indicators, and purchase/renewal card.
 */
export function CourseDetailView({ courseId }: CourseDetailViewProps): React.JSX.Element {
  const [screenState, setScreenState] = React.useState<DetailState>('ready');

  const course = MOCK_COURSES.find((item) => item.id === courseId) ?? null;
  const meta = course ? MOCK_COURSE_META[course.id] : undefined;
  const chaptersWithLessons = course ? getCourseChaptersAndLessons(course.id) : [];
  const naturalEnrolment = course
    ? getCourseEnrollmentStatus(course.id)
    : { status: 'none' as const, enrollment: null };
  const progress = course
    ? getCourseProgressStats(course.id)
    : { completedCount: 0, totalCount: 0, percent: 0, resumeLessonId: null };

  const effectiveEnrolmentStatus =
    screenState === 'expired_enrolment' ? 'expired' : naturalEnrolment.status;
  const deviceStatus = evaluateDeviceStatus(
    MOCK_DEVICES,
    screenState === 'device_limit_hit' ? 'fp_third_device_blocked' : CURRENT_DEVICE_FINGERPRINT,
  );

  const firstPreviewLesson = chaptersWithLessons
    .flatMap((group) => group.lessons)
    .find((lesson) => lesson.is_preview);

  if (!course) {
    return (
      <LearnErrorState
        title={learnMessages.courseDetail.notFoundTitle}
        description={learnMessages.courseDetail.notFoundDescription}
        onRetry={() => setScreenState('ready')}
      />
    );
  }

  const priceLabel = formatInrFromPaise(course.price_paise, {
    zeroLabel: learnMessages.common.free,
  });

  const progressByLesson = new Map(MOCK_LESSON_PROGRESS.map((row) => [row.lesson_id, row]));
  const viewLimit =
    naturalEnrolment.enrollment?.view_limit_per_lesson ?? meta?.defaultViewLimit ?? null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-1.5 text-sm text-muted-foreground"
        >
          <Link href="/courses" className="hover:text-foreground hover:underline">
            {learnMessages.courseDetail.breadcrumbCourses}
          </Link>
          <ChevronRightIcon className="h-4 w-4" />
          <span className="truncate font-medium text-foreground">{course.title}</span>
        </nav>

        <ScreenStateToolbar
          currentState={screenState}
          options={DETAIL_STATES}
          onChange={setScreenState}
        />
      </div>

      {screenState === 'loading' ? <LearnLoadingSkeleton variant="detail" /> : null}

      {screenState === 'error' ? <LearnErrorState onRetry={() => setScreenState('ready')} /> : null}

      {screenState !== 'loading' && screenState !== 'error' ? (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <section className="space-y-3 rounded-xl border bg-card p-5 sm:p-6">
              <div className="flex flex-wrap items-center gap-2">
                <CourseLevelBadge level={course.level} />
                {course.subject ? <Badge variant="outline">{course.subject}</Badge> : null}
                {effectiveEnrolmentStatus === 'active' ? (
                  <Badge variant="secondary">{learnMessages.catalogue.enrolledBadge}</Badge>
                ) : null}
                {effectiveEnrolmentStatus === 'expired' ? (
                  <Badge variant="destructive">{learnMessages.catalogue.expiredBadge}</Badge>
                ) : null}
              </div>

              <h2 className="font-heading text-2xl font-bold tracking-tight sm:text-3xl">
                {course.title}
              </h2>

              {course.description ? (
                <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                  {course.description}
                </p>
              ) : null}

              {meta ? (
                <p className="text-xs font-medium text-muted-foreground sm:text-sm">
                  {learnMessages.catalogue.facultyPrefix} {meta.facultyName} • {meta.durationLabel}{' '}
                  • {chaptersWithLessons.length} {learnMessages.courseDetail.chaptersUnit} •{' '}
                  {progress.totalCount} {learnMessages.courseDetail.lessonsUnit}
                </p>
              ) : null}
            </section>

            {effectiveEnrolmentStatus === 'expired' ? (
              <Card className="border-amber-500/40 bg-amber-50/70" role="alert">
                <CardContent className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center">
                  <div className="flex items-start gap-3">
                    <AlertTriangleIcon className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
                    <div>
                      <p className="text-sm font-semibold">
                        {learnMessages.courseDetail.expiredNoticeTitle}
                      </p>
                      <p className="text-xs text-muted-foreground sm:text-sm">
                        {learnMessages.courseDetail.expiredNoticeBodyPrefix}{' '}
                        {formatUtcDate(
                          naturalEnrolment.enrollment?.valid_until ?? '2026-11-30T23:59:59Z',
                        )}
                        . {learnMessages.courseDetail.expiredNoticeBodySuffix}
                      </p>
                    </div>
                  </div>
                  <Button asChild size="sm" className="shrink-0">
                    <Link href={`/checkout?courseId=${course.id}&renew=1`}>
                      {learnMessages.common.renewEnrolment}
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            ) : null}

            {deviceStatus.limitReached ? (
              <Card className="border-destructive/40 bg-destructive/5" role="alert">
                <CardContent className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center">
                  <div className="flex items-start gap-3">
                    <AlertTriangleIcon className="mt-0.5 h-5 w-5 shrink-0 text-destructive" />
                    <div>
                      <p className="text-sm font-semibold">
                        {learnMessages.courseDetail.deviceLimitNoticeTitle}
                      </p>
                      <p className="text-xs text-muted-foreground sm:text-sm">
                        {learnMessages.courseDetail.deviceLimitNoticeBody}
                      </p>
                    </div>
                  </div>
                  <Button asChild size="sm" variant="outline" className="shrink-0">
                    <Link href="/devices">{learnMessages.common.manageDevices}</Link>
                  </Button>
                </CardContent>
              </Card>
            ) : null}

            <section className="space-y-4">
              <div className="flex items-baseline justify-between gap-4">
                <h3 className="font-heading text-lg font-semibold">
                  {learnMessages.courseDetail.syllabusHeading}
                </h3>
                <span className="text-xs text-muted-foreground sm:text-sm">
                  {chaptersWithLessons.length} {learnMessages.courseDetail.chaptersUnit} •{' '}
                  {progress.totalCount} {learnMessages.courseDetail.lessonsUnit}
                </span>
              </div>

              {screenState === 'empty' || chaptersWithLessons.length === 0 ? (
                <EmptyState
                  compact
                  title={learnMessages.courseDetail.emptyTitle}
                  description={learnMessages.courseDetail.emptyDescription}
                />
              ) : (
                <div className="space-y-4">
                  {chaptersWithLessons.map(({ chapter, lessons }) => (
                    <Card key={chapter.id}>
                      <CardHeader className="border-b bg-muted/30 py-3.5">
                        <CardTitle className="text-base">{chapter.title}</CardTitle>
                      </CardHeader>
                      <CardContent className="divide-y p-0">
                        {lessons.map((lesson) => {
                          const lessonMeta = MOCK_LESSON_META[lesson.id];
                          const lessonProgress = progressByLesson.get(lesson.id);
                          const viewsUsed =
                            screenState === 'view_limit_hit' && viewLimit !== null
                              ? viewLimit
                              : getMockLessonViewsUsed(lesson.id);
                          const viewLimitExhausted =
                            viewLimit !== null && viewsUsed >= viewLimit && !lesson.is_preview;
                          const canOpenDirectly =
                            lesson.is_preview || effectiveEnrolmentStatus === 'active';

                          return (
                            <div
                              key={lesson.id}
                              className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
                            >
                              <div className="min-w-0 space-y-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  {lessonProgress?.completed_at ? (
                                    <CheckCircleIcon className="h-4 w-4 shrink-0 text-primary" />
                                  ) : canOpenDirectly ? (
                                    <PlayIcon className="h-4 w-4 shrink-0 text-primary" />
                                  ) : (
                                    <LockIcon className="h-4 w-4 shrink-0 text-muted-foreground" />
                                  )}
                                  <span className="font-medium">{lesson.title}</span>
                                  {lesson.is_preview ? (
                                    <Badge variant="accent">
                                      {learnMessages.courseDetail.freePreviewPill}
                                    </Badge>
                                  ) : null}
                                  {viewLimitExhausted ? (
                                    <Badge variant="destructive">
                                      {learnMessages.common.states.view_limit_hit}
                                    </Badge>
                                  ) : null}
                                </div>
                                <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                                  {lessonMeta ? (
                                    <span>{formatDurationSeconds(lessonMeta.durationSeconds)}</span>
                                  ) : null}
                                  {effectiveEnrolmentStatus === 'active' && viewLimit !== null ? (
                                    <span>
                                      {viewsUsed} / {viewLimit}{' '}
                                      {learnMessages.courseDetail.viewsUsedLabel}
                                    </span>
                                  ) : null}
                                </div>
                              </div>

                              <Button
                                asChild
                                size="sm"
                                variant={lesson.is_preview ? 'outline' : 'secondary'}
                                className="shrink-0"
                              >
                                <Link href={`/courses/${course.id}/lessons/${lesson.id}`}>
                                  {lesson.is_preview
                                    ? learnMessages.common.watchPreview
                                    : canOpenDirectly
                                      ? learnMessages.common.startLearning
                                      : learnMessages.courseDetail.lockedPill}
                                </Link>
                              </Button>
                            </div>
                          );
                        })}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </section>
          </div>

          <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
            <Card>
              <CardHeader>
                <div className="font-heading text-3xl font-bold">{priceLabel}</div>
                {course.price_paise > 0 ? (
                  <CardDescription>{learnMessages.catalogue.gstNote}</CardDescription>
                ) : null}
              </CardHeader>

              <CardContent className="space-y-4">
                {effectiveEnrolmentStatus === 'active' ? (
                  <div className="space-y-3">
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xs font-medium">
                        <span>{learnMessages.myCourses.progressLabel}</span>
                        <span>{progress.percent}%</span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-secondary">
                        <div
                          className="h-full rounded-full bg-primary"
                          style={{ width: `${progress.percent}%` }}
                        />
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {progress.completedCount} / {progress.totalCount}{' '}
                        {learnMessages.courseDetail.lessonsUnit}
                      </p>
                    </div>
                    {progress.resumeLessonId ? (
                      <Button asChild className="w-full">
                        <Link href={`/courses/${course.id}/lessons/${progress.resumeLessonId}`}>
                          {progress.completedCount > 0
                            ? learnMessages.common.continueLearning
                            : learnMessages.common.startLearning}
                        </Link>
                      </Button>
                    ) : null}
                  </div>
                ) : effectiveEnrolmentStatus === 'expired' ? (
                  <div className="space-y-2.5">
                    <Button asChild className="w-full">
                      <Link href={`/checkout?courseId=${course.id}&renew=1`}>
                        {learnMessages.common.renewEnrolment}
                      </Link>
                    </Button>
                    {firstPreviewLesson ? (
                      <Button asChild variant="outline" className="w-full">
                        <Link href={`/courses/${course.id}/lessons/${firstPreviewLesson.id}`}>
                          <PlayIcon className="h-4 w-4" />
                          {learnMessages.common.watchPreview}
                        </Link>
                      </Button>
                    ) : null}
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    <Button asChild className="w-full">
                      <Link href={`/checkout?courseId=${course.id}`}>
                        {learnMessages.common.enrollNow}
                      </Link>
                    </Button>
                    {firstPreviewLesson ? (
                      <Button asChild variant="outline" className="w-full">
                        <Link href={`/courses/${course.id}/lessons/${firstPreviewLesson.id}`}>
                          <PlayIcon className="h-4 w-4" />
                          {learnMessages.common.watchPreview}
                        </Link>
                      </Button>
                    ) : null}
                  </div>
                )}

                <div className="space-y-2 border-t pt-4 text-xs text-muted-foreground">
                  <p className="font-semibold text-foreground">
                    {learnMessages.courseDetail.includesHeading}
                  </p>
                  <p>• {learnMessages.courseDetail.includesDrm}</p>
                  <p>• {learnMessages.courseDetail.includesNotes}</p>
                  <p>• {learnMessages.courseDetail.includesGst}</p>
                  {meta ? (
                    <p>
                      • {learnMessages.courseDetail.validitySummaryPrefix} {meta.validityDays}{' '}
                      {learnMessages.courseDetail.validityDaysSuffix}
                    </p>
                  ) : null}
                  <p>
                    •{' '}
                    {viewLimit !== null
                      ? `${learnMessages.courseDetail.viewLimitSummaryPrefix} ${viewLimit} ${learnMessages.courseDetail.viewLimitSummarySuffix}`
                      : learnMessages.courseDetail.unlimitedViews}
                  </p>
                </div>
              </CardContent>
            </Card>
          </aside>
        </div>
      ) : null}
    </div>
  );
}
