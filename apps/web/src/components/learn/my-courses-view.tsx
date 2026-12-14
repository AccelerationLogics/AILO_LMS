'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
  EmptyState,
  cn,
} from '@ca/ui';
import { isEnrollmentActive, isEnrollmentExpired } from './access-gating';
import { AlertTriangleIcon, BookOpenIcon } from './icons';
import { learnMessages } from './messages';
import {
  MOCK_BATCH_COURSES,
  MOCK_COURSES,
  MOCK_ENROLLMENTS,
  MOCK_NOW_ISO,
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

type MyCoursesState = Extract<
  PreviewableStateKey,
  'ready' | 'loading' | 'empty' | 'error' | 'expired_enrolment'
>;
type FilterTab = 'all' | 'active' | 'expired';

const MY_COURSES_STATES: readonly MyCoursesState[] = [
  'ready',
  'loading',
  'empty',
  'error',
  'expired_enrolment',
];

/**
 * Student's enrolled courses list showing validity expiry, view allowances, progress, and renewal actions.
 */
export function MyCoursesView(): React.JSX.Element {
  const [screenState, setScreenState] = React.useState<MyCoursesState>('ready');
  const [filterTab, setFilterTab] = React.useState<FilterTab>('all');

  const records = React.useMemo(() => {
    if (screenState === 'empty') {
      return [];
    }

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
        const expired =
          screenState === 'expired_enrolment' || isEnrollmentExpired(enrollment, MOCK_NOW_ISO);
        const active =
          screenState !== 'expired_enrolment' && isEnrollmentActive(enrollment, MOCK_NOW_ISO);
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
  }, [screenState]);

  const visibleRecords = records.filter((item) => {
    if (filterTab === 'active') {
      return item.active;
    }
    if (filterTab === 'expired') {
      return item.expired;
    }
    return true;
  });

  const getSourceLabel = (source: string): string => {
    if (source === 'payment') {
      return learnMessages.myCourses.sourceLabels.payment;
    }
    if (source === 'batch') {
      return learnMessages.myCourses.sourceLabels.batch;
    }
    return learnMessages.myCourses.sourceLabels.manual;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
        <div>
          <h2 className="font-heading text-2xl font-bold tracking-tight">
            {learnMessages.myCourses.heading}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">{learnMessages.myCourses.subheading}</p>
        </div>
        <ScreenStateToolbar
          currentState={screenState}
          options={MY_COURSES_STATES}
          onChange={setScreenState}
        />
      </div>

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Enrolment status filter">
        {(['all', 'active', 'expired'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            role="tab"
            aria-selected={filterTab === tab}
            onClick={() => setFilterTab(tab)}
            className={cn(
              'rounded-md border px-3 py-1.5 text-xs font-medium transition-colors sm:text-sm',
              filterTab === tab
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border-border bg-card text-muted-foreground hover:bg-secondary hover:text-foreground',
            )}
          >
            {learnMessages.myCourses.tabs[tab]}
          </button>
        ))}
      </div>

      {screenState === 'loading' ? <LearnLoadingSkeleton variant="cards" /> : null}

      {screenState === 'error' ? <LearnErrorState onRetry={() => setScreenState('ready')} /> : null}

      {screenState !== 'loading' && screenState !== 'error' && visibleRecords.length === 0 ? (
        <EmptyState
          title={learnMessages.myCourses.emptyTitle}
          description={learnMessages.myCourses.emptyDescription}
          action={
            <Button asChild>
              <Link href="/courses">{learnMessages.common.browseCourses}</Link>
            </Button>
          }
        />
      ) : null}

      {screenState !== 'loading' && screenState !== 'error' && visibleRecords.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-2">
          {visibleRecords.map((item) => (
            <Card key={item.enrollment.id} className="flex flex-col justify-between">
              <CardHeader className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <CourseLevelBadge level={item.course.level} />
                  <Badge variant="outline">{getSourceLabel(item.enrollment.source)}</Badge>
                  {item.expired ? (
                    <Badge variant="destructive">{learnMessages.dashboard.expiredLabel}</Badge>
                  ) : (
                    <Badge variant="secondary">
                      {item.enrollment.valid_until
                        ? `${learnMessages.dashboard.validUntilPrefix} ${formatUtcDate(item.enrollment.valid_until)}`
                        : learnMessages.dashboard.lifetimeAccess}
                    </Badge>
                  )}
                </div>
                <CardTitle className="leading-snug">{item.course.title}</CardTitle>
              </CardHeader>

              <CardContent className="space-y-4">
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs font-medium">
                    <span>{learnMessages.myCourses.progressLabel}</span>
                    <span>
                      {item.progress.completedCount} / {item.progress.totalCount} (
                      {item.progress.percent}%)
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-secondary">
                    <div
                      className="h-full rounded-full bg-primary"
                      style={{ width: `${item.progress.percent}%` }}
                    />
                  </div>
                </div>

                <p className="text-xs text-muted-foreground">
                  {item.enrollment.view_limit_per_lesson !== null
                    ? `${learnMessages.courseDetail.viewLimitSummaryPrefix} ${item.enrollment.view_limit_per_lesson} ${learnMessages.courseDetail.viewLimitSummarySuffix}`
                    : learnMessages.courseDetail.unlimitedViews}
                </p>

                {item.expired ? (
                  <div className="flex items-start gap-2.5 rounded-md border border-amber-500/40 bg-amber-50/70 p-3 text-xs">
                    <AlertTriangleIcon className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                    <div>
                      <p className="font-semibold">{learnMessages.myCourses.expiredBannerTitle}</p>
                      <p className="text-muted-foreground">
                        {learnMessages.myCourses.expiredBannerBody}
                      </p>
                    </div>
                  </div>
                ) : null}
              </CardContent>

              <CardFooter className="flex flex-wrap gap-2">
                {item.expired ? (
                  <Button asChild size="sm" className="flex-1">
                    <Link href={`/checkout?courseId=${item.course.id}&renew=1`}>
                      {learnMessages.common.renewEnrolment}
                    </Link>
                  </Button>
                ) : item.progress.resumeLessonId ? (
                  <Button asChild size="sm" className="flex-1">
                    <Link
                      href={`/courses/${item.course.id}/lessons/${item.progress.resumeLessonId}`}
                    >
                      <BookOpenIcon className="h-4 w-4" />
                      {learnMessages.common.continueLearning}
                    </Link>
                  </Button>
                ) : null}

                <Button asChild size="sm" variant="outline">
                  <Link href={`/courses/${item.course.id}`}>{learnMessages.common.viewCourse}</Link>
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      ) : null}
    </div>
  );
}
