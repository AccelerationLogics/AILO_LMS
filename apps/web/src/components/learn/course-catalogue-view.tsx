'use client';

import * as React from 'react';
import Link from 'next/link';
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
import type { CaLevel } from './contracts';
import { PlayIcon, SearchIcon } from './icons';
import { learnMessages } from './messages';
import {
  MOCK_COURSE_META,
  MOCK_COURSES,
  courseHasPreviewLesson,
  getCourseEnrollmentStatus,
  getCourseFlatLessons,
} from './mock-data';
import { formatInrFromPaise } from './pricing';
import {
  CourseLevelBadge,
  LearnErrorState,
  LearnLoadingSkeleton,
  ScreenStateToolbar,
  type PreviewableStateKey,
} from './state-controls';

type CatalogueState = Extract<PreviewableStateKey, 'ready' | 'loading' | 'empty' | 'error'>;
type LevelFilter = 'all' | CaLevel;
type AccessFilter = 'all' | 'preview' | 'enrolled';

const CATALOGUE_STATES: readonly CatalogueState[] = ['ready', 'loading', 'empty', 'error'];

const LEVEL_OPTIONS: ReadonlyArray<{ readonly value: LevelFilter; readonly label: string }> = [
  { value: 'all', label: learnMessages.levels.all },
  { value: 'foundation', label: learnMessages.levels.foundation },
  { value: 'intermediate', label: learnMessages.levels.intermediate },
  { value: 'final', label: learnMessages.levels.final },
];

const ACCESS_OPTIONS: ReadonlyArray<{ readonly value: AccessFilter; readonly label: string }> = [
  { value: 'all', label: learnMessages.catalogue.accessFilters.all },
  { value: 'preview', label: learnMessages.catalogue.accessFilters.preview },
  { value: 'enrolled', label: learnMessages.catalogue.accessFilters.enrolled },
];

/**
 * Interactive CA course catalogue with level filtering, search, free-preview indicators, and INR pricing.
 */
export function CourseCatalogueView(): React.JSX.Element {
  const [screenState, setScreenState] = React.useState<CatalogueState>('ready');
  const [query, setQuery] = React.useState('');
  const [levelFilter, setLevelFilter] = React.useState<LevelFilter>('all');
  const [accessFilter, setAccessFilter] = React.useState<AccessFilter>('all');

  const clearFilters = (): void => {
    setQuery('');
    setLevelFilter('all');
    setAccessFilter('all');
  };

  const filteredCourses = React.useMemo(() => {
    if (screenState === 'empty') {
      return [];
    }
    const normalized = query.trim().toLowerCase();

    return MOCK_COURSES.filter((course) => {
      if (!course.published) {
        return false;
      }
      if (levelFilter !== 'all' && course.level !== levelFilter) {
        return false;
      }
      if (accessFilter === 'preview' && !courseHasPreviewLesson(course.id)) {
        return false;
      }
      if (accessFilter === 'enrolled') {
        const { status } = getCourseEnrollmentStatus(course.id);
        if (status === 'none') {
          return false;
        }
      }
      if (normalized) {
        const haystack = [course.title, course.subject ?? '', course.description ?? '']
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(normalized)) {
          return false;
        }
      }
      return true;
    });
  }, [accessFilter, levelFilter, query, screenState]);

  const hasActiveFilters = Boolean(query.trim() || levelFilter !== 'all' || accessFilter !== 'all');

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
        <div>
          <h2 className="font-heading text-2xl font-bold tracking-tight">
            {learnMessages.catalogue.heading}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">{learnMessages.catalogue.subheading}</p>
        </div>
        <ScreenStateToolbar
          currentState={screenState}
          options={CATALOGUE_STATES}
          onChange={setScreenState}
        />
      </div>

      <section className="space-y-3 rounded-lg border bg-card p-4">
        <div className="relative">
          <label htmlFor="course-catalogue-search" className="sr-only">
            {learnMessages.catalogue.searchLabel}
          </label>
          <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            id="course-catalogue-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={learnMessages.catalogue.searchPlaceholder}
            className="h-10 w-full rounded-md border border-input bg-background pl-9 pr-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>

        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="CA level filter">
            {LEVEL_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => setLevelFilter(option.value)}
                aria-pressed={levelFilter === option.value}
                className={cn(
                  'rounded-full border px-3 py-1 text-xs font-medium transition-colors',
                  levelFilter === option.value
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border bg-background text-muted-foreground hover:bg-secondary hover:text-foreground',
                )}
              >
                {option.label}
              </button>
            ))}
          </div>

          <div
            className="flex flex-wrap items-center gap-1.5"
            role="group"
            aria-label="Access filter"
          >
            {ACCESS_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => setAccessFilter(option.value)}
                aria-pressed={accessFilter === option.value}
                className={cn(
                  'rounded-md px-2.5 py-1 text-xs font-medium transition-colors',
                  accessFilter === option.value
                    ? 'bg-secondary text-foreground ring-1 ring-border'
                    : 'text-muted-foreground hover:bg-secondary/60 hover:text-foreground',
                )}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {screenState === 'loading' ? <LearnLoadingSkeleton variant="cards" /> : null}

      {screenState === 'error' ? <LearnErrorState onRetry={() => setScreenState('ready')} /> : null}

      {screenState !== 'loading' && screenState !== 'error' && filteredCourses.length === 0 ? (
        <EmptyState
          title={
            hasActiveFilters
              ? learnMessages.catalogue.emptyTitle
              : learnMessages.catalogue.catalogueEmptyTitle
          }
          description={
            hasActiveFilters
              ? learnMessages.catalogue.emptyDescription
              : learnMessages.catalogue.catalogueEmptyDescription
          }
          action={
            hasActiveFilters ? (
              <Button variant="outline" onClick={clearFilters}>
                {learnMessages.common.clearFilters}
              </Button>
            ) : undefined
          }
        />
      ) : null}

      {screenState !== 'loading' && screenState !== 'error' && filteredCourses.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredCourses.map((course) => {
            const meta = MOCK_COURSE_META[course.id];
            const lessons = getCourseFlatLessons(course.id);
            const firstPreview = lessons.find((lesson) => lesson.is_preview);
            const enrolmentState = getCourseEnrollmentStatus(course.id);
            const priceLabel = formatInrFromPaise(course.price_paise, {
              zeroLabel: learnMessages.common.free,
            });

            return (
              <Card key={course.id} className="flex flex-col justify-between">
                <CardHeader className="space-y-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <CourseLevelBadge level={course.level} />
                    {course.subject ? <Badge variant="outline">{course.subject}</Badge> : null}
                    {firstPreview ? (
                      <Badge variant="accent">{learnMessages.catalogue.freePreviewBadge}</Badge>
                    ) : null}
                  </div>
                  <div className="space-y-1.5">
                    <CardTitle className="leading-snug">
                      <Link href={`/courses/${course.id}`} className="hover:underline">
                        {course.title}
                      </Link>
                    </CardTitle>
                    {course.description ? (
                      <CardDescription className="line-clamp-3">
                        {course.description}
                      </CardDescription>
                    ) : null}
                  </div>
                </CardHeader>

                <CardContent className="space-y-3">
                  {meta ? (
                    <p className="text-xs text-muted-foreground">
                      {learnMessages.catalogue.facultyPrefix} {meta.facultyName} •{' '}
                      {meta.durationLabel}
                    </p>
                  ) : null}

                  <div className="flex items-baseline justify-between border-t pt-3">
                    <div>
                      <span className="font-heading text-xl font-bold">{priceLabel}</span>
                      {course.price_paise > 0 ? (
                        <p className="text-xs text-muted-foreground">
                          {learnMessages.catalogue.gstNote}
                        </p>
                      ) : null}
                    </div>
                    {enrolmentState.status === 'active' ? (
                      <Badge variant="secondary">{learnMessages.catalogue.enrolledBadge}</Badge>
                    ) : null}
                    {enrolmentState.status === 'expired' ? (
                      <Badge variant="destructive">{learnMessages.catalogue.expiredBadge}</Badge>
                    ) : null}
                  </div>
                </CardContent>

                <CardFooter className="flex flex-wrap gap-2">
                  <Button asChild size="sm" className="flex-1">
                    <Link href={`/courses/${course.id}`}>{learnMessages.common.viewCourse}</Link>
                  </Button>
                  {enrolmentState.status === 'expired' ? (
                    <Button asChild size="sm" variant="outline">
                      <Link href={`/checkout?courseId=${course.id}&renew=1`}>
                        {learnMessages.common.renewEnrolment}
                      </Link>
                    </Button>
                  ) : firstPreview ? (
                    <Button asChild size="sm" variant="outline">
                      <Link href={`/courses/${course.id}/lessons/${firstPreview.id}`}>
                        <PlayIcon className="h-3.5 w-3.5" />
                        {learnMessages.common.watchPreview}
                      </Link>
                    </Button>
                  ) : null}
                </CardFooter>
              </Card>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
