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
  cn,
} from '@ca/ui';
import { evaluateLessonAccess } from './access-gating';
import { DrmPlayer } from './drm-player';
import { getLearnFeatureFlags } from './feature-flags';
import {
  AlertTriangleIcon,
  CheckCircleIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  DownloadIcon,
  FileTextIcon,
  LayersIcon,
  LockIcon,
  PlayIcon,
  RefreshIcon,
  SparklesIcon,
} from './icons';
import { learnMessages } from './messages';
import {
  CURRENT_DEVICE_FINGERPRINT,
  MOCK_AI_JOBS,
  MOCK_BATCH_COURSES,
  MOCK_COURSES,
  MOCK_DEVICES,
  MOCK_ENROLLMENTS,
  MOCK_LESSON_ASSETS,
  MOCK_LESSON_META,
  MOCK_LESSON_PROGRESS,
  MOCK_LESSONS,
  MOCK_NOW_ISO,
  MOCK_STUDENT_PROFILE,
  formatDurationSeconds,
  formatUtcDate,
  getCourseChaptersAndLessons,
  getCourseFlatLessons,
  getMockLessonViewsUsed,
} from './mock-data';
import {
  CourseLevelBadge,
  LearnErrorState,
  LearnLoadingSkeleton,
  ScreenStateToolbar,
  type PreviewableStateKey,
} from './state-controls';

type LessonPreviewState = PreviewableStateKey;
type LessonTab = 'notes' | 'summary' | 'ai_notes';

const LESSON_STATES: readonly LessonPreviewState[] = [
  'ready',
  'loading',
  'empty',
  'error',
  'expired_enrolment',
  'device_limit_hit',
  'view_limit_hit',
];

export interface LessonPlayerViewProps {
  readonly courseId: string;
  readonly lessonId: string;
}

/**
 * Protected lesson page with DRM player, moving watermark, outline + view counters, signed PDF notes, and flagged AI tabs.
 */
export function LessonPlayerView({ courseId, lessonId }: LessonPlayerViewProps): React.JSX.Element {
  const [screenState, setScreenState] = React.useState<LessonPreviewState>('ready');
  const [aiPreviewEnabled, setAiPreviewEnabled] = React.useState(false);
  const [chaptersOpen, setChaptersOpen] = React.useState(true);
  const [activeTab, setActiveTab] = React.useState<LessonTab>('notes');
  const [signedUrlSeconds, setSignedUrlSeconds] = React.useState(300);
  const [openedNoteTitle, setOpenedNoteTitle] = React.useState<string | null>(null);
  const [completedIds, setCompletedIds] = React.useState<readonly string[]>(() =>
    MOCK_LESSON_PROGRESS.filter((row) => row.completed_at !== null).map((row) => row.lesson_id),
  );

  const featureFlags = getLearnFeatureFlags(
    aiPreviewEnabled ? { aiSummaryEnabled: true, aiNotesEnabled: true } : {},
  );

  // Ensure active tab never points to a hidden AI tab when flags are off.
  React.useEffect(() => {
    if (
      (activeTab === 'summary' && !featureFlags.aiSummaryEnabled) ||
      (activeTab === 'ai_notes' && !featureFlags.aiNotesEnabled)
    ) {
      setActiveTab('notes');
    }
  }, [activeTab, featureFlags.aiNotesEnabled, featureFlags.aiSummaryEnabled]);

  // Countdown for signed PDF URLs.
  React.useEffect(() => {
    if (signedUrlSeconds <= 0) {
      return;
    }
    const timer = window.setInterval(() => {
      setSignedUrlSeconds((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [signedUrlSeconds]);

  const course = MOCK_COURSES.find((item) => item.id === courseId) ?? null;
  const lesson = MOCK_LESSONS.find((item) => item.id === lessonId) ?? null;

  if (!course || !lesson) {
    return (
      <LearnErrorState
        title={learnMessages.courseDetail.notFoundTitle}
        description={learnMessages.courseDetail.notFoundDescription}
        onRetry={() => setScreenState('ready')}
      />
    );
  }

  const chaptersWithLessons = getCourseChaptersAndLessons(course.id);
  const flatLessons = getCourseFlatLessons(course.id);
  const currentIndex = flatLessons.findIndex((item) => item.id === lesson.id);
  const prevLesson = currentIndex > 0 ? flatLessons[currentIndex - 1] : undefined;
  const nextLesson =
    currentIndex >= 0 && currentIndex < flatLessons.length - 1
      ? flatLessons[currentIndex + 1]
      : undefined;

  const lessonMeta = MOCK_LESSON_META[lesson.id];
  const progressRow = MOCK_LESSON_PROGRESS.find((row) => row.lesson_id === lesson.id);
  const assets =
    screenState === 'empty'
      ? []
      : MOCK_LESSON_ASSETS.filter((asset) => asset.lesson_id === lesson.id).sort(
          (a, b) => a.position - b.position,
        );
  const videoAsset = assets.find((asset) => asset.kind === 'video' || asset.kind === 'recording');
  const pdfAssets = assets.filter((asset) => asset.kind === 'pdf');

  const baseViewsUsed = getMockLessonViewsUsed(lesson.id);
  const effectiveDevices =
    screenState === 'device_limit_hit' ? 'fp_third_device_blocked' : CURRENT_DEVICE_FINGERPRINT;
  const effectiveEnrollments =
    screenState === 'expired_enrolment'
      ? MOCK_ENROLLMENTS.map((row) => ({ ...row, valid_until: '2026-11-30T23:59:59Z' }))
      : MOCK_ENROLLMENTS;

  const rawDecision = evaluateLessonAccess({
    course,
    lesson,
    enrollments: effectiveEnrollments,
    batchCourses: MOCK_BATCH_COURSES,
    devices: MOCK_DEVICES,
    currentFingerprintHash: effectiveDevices,
    lessonViewCount: screenState === 'view_limit_hit' ? 99 : baseViewsUsed,
    nowIso: MOCK_NOW_ISO,
  });

  const decision =
    screenState === 'view_limit_hit' && rawDecision.reason === 'preview'
      ? {
          ...rawDecision,
          allowed: false,
          reason: 'view_limit_hit' as const,
          viewLimit: 3,
          viewsUsed: 3,
        }
      : screenState === 'device_limit_hit' && rawDecision.reason === 'preview'
        ? { ...rawDecision, allowed: false, reason: 'device_limit_hit' as const }
        : screenState === 'expired_enrolment' && rawDecision.reason === 'preview'
          ? { ...rawDecision, allowed: false, reason: 'expired_enrolment' as const }
          : rawDecision;

  const aiSummaryJob = MOCK_AI_JOBS.find(
    (job) => job.lesson_id === lesson.id && job.kind === 'summary',
  );
  const aiNotesJob = MOCK_AI_JOBS.find(
    (job) => job.lesson_id === lesson.id && job.kind === 'notes',
  );

  const summaryBullets =
    aiSummaryJob?.result &&
    typeof aiSummaryJob.result === 'object' &&
    'bullets' in aiSummaryJob.result &&
    Array.isArray(aiSummaryJob.result.bullets)
      ? aiSummaryJob.result.bullets.filter((item): item is string => typeof item === 'string')
      : [];

  const noteSections =
    aiNotesJob?.result &&
    typeof aiNotesJob.result === 'object' &&
    'sections' in aiNotesJob.result &&
    Array.isArray(aiNotesJob.result.sections)
      ? aiNotesJob.result.sections.filter(
          (item): item is { readonly heading: string; readonly body: string } =>
            typeof item === 'object' &&
            item !== null &&
            'heading' in item &&
            'body' in item &&
            typeof item.heading === 'string' &&
            typeof item.body === 'string',
        )
      : [];

  const renderGateCard = (): React.JSX.Element => {
    if (decision.reason === 'expired_enrolment') {
      return (
        <Card className="border-amber-500/40 bg-amber-50/70" role="alert">
          <CardHeader>
            <div className="flex items-center gap-2 text-amber-800">
              <AlertTriangleIcon className="h-5 w-5" />
              <CardTitle>{learnMessages.lesson.gates.expiredTitle}</CardTitle>
            </div>
            <CardDescription className="text-foreground/80">
              {learnMessages.lesson.gates.expiredBody}
              {decision.expiredEnrollment?.valid_until
                ? ` (Expired ${formatUtcDate(decision.expiredEnrollment.valid_until)})`
                : ''}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-3">
            <Button asChild>
              <Link href={`/checkout?courseId=${course.id}&renew=1`}>
                {learnMessages.common.renewEnrolment}
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link href={`/courses/${course.id}`}>{learnMessages.lesson.backToCourse}</Link>
            </Button>
          </CardContent>
        </Card>
      );
    }

    if (decision.reason === 'device_limit_hit') {
      return (
        <Card className="border-destructive/40 bg-destructive/5" role="alert">
          <CardHeader>
            <div className="flex items-center gap-2 text-destructive">
              <AlertTriangleIcon className="h-5 w-5" />
              <CardTitle>{learnMessages.lesson.gates.deviceLimitTitle}</CardTitle>
            </div>
            <CardDescription className="text-foreground/80">
              {learnMessages.lesson.gates.deviceLimitBody} ({decision.activeDevices} /{' '}
              {decision.maxDevices} active devices).
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-3">
            <Button asChild>
              <Link href="/devices">{learnMessages.common.manageDevices}</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href={`/courses/${course.id}`}>{learnMessages.lesson.backToCourse}</Link>
            </Button>
          </CardContent>
        </Card>
      );
    }

    if (decision.reason === 'view_limit_hit') {
      return (
        <Card className="border-amber-500/40 bg-amber-50/70" role="alert">
          <CardHeader>
            <div className="flex items-center gap-2 text-amber-800">
              <LockIcon className="h-5 w-5" />
              <CardTitle>{learnMessages.lesson.gates.viewLimitTitle}</CardTitle>
            </div>
            <CardDescription className="text-foreground/80">
              {learnMessages.lesson.gates.viewLimitBody} ({decision.viewsUsed} /{' '}
              {decision.viewLimit ?? 3} {learnMessages.courseDetail.viewsUsedLabel}).
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-3">
            <Button asChild>
              <Link href={`/checkout?courseId=${course.id}&renew=1`}>
                {learnMessages.common.renewEnrolment}
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link href={`/courses/${course.id}`}>{learnMessages.lesson.backToCourse}</Link>
            </Button>
          </CardContent>
        </Card>
      );
    }

    return (
      <Card className="border-border bg-muted/30" role="alert">
        <CardHeader>
          <div className="flex items-center gap-2">
            <LockIcon className="h-5 w-5 text-muted-foreground" />
            <CardTitle>{learnMessages.lesson.gates.notEnrolledTitle}</CardTitle>
          </div>
          <CardDescription>{learnMessages.lesson.gates.notEnrolledBody}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <Button asChild>
            <Link href={`/checkout?courseId=${course.id}`}>{learnMessages.common.enrollNow}</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href={`/courses/${course.id}`}>{learnMessages.lesson.backToCourse}</Link>
          </Button>
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="space-y-5">
      {/* Header & Preview Controls */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Button asChild variant="ghost" size="sm" className="-ml-2 h-8 px-2">
              <Link href={`/courses/${course.id}`}>
                <ChevronLeftIcon className="h-4 w-4" />
                {learnMessages.lesson.backToCourse}
              </Link>
            </Button>
            <CourseLevelBadge level={course.level} />
            {decision.isPreview ? (
              <Badge variant="accent">{learnMessages.courseDetail.freePreviewPill}</Badge>
            ) : null}
            {decision.viewLimit !== null ? (
              <Badge variant="outline">
                {learnMessages.lesson.viewCounterLabel}: {decision.viewsUsed} / {decision.viewLimit}
              </Badge>
            ) : null}
          </div>
          <h2 className="font-heading text-xl font-bold tracking-tight sm:text-2xl">
            {lesson.title}
          </h2>
          {lessonMeta ? (
            <p className="text-sm text-muted-foreground">{lessonMeta.summaryText}</p>
          ) : null}
        </div>

        <div className="flex flex-col items-start gap-2 sm:items-end">
          <ScreenStateToolbar
            currentState={screenState}
            options={LESSON_STATES}
            onChange={setScreenState}
          />
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setAiPreviewEnabled((prev) => !prev)}
            >
              <SparklesIcon className="h-3.5 w-3.5" />
              {aiPreviewEnabled ? 'AI Tabs Flag: On (Preview)' : 'AI Tabs Flag: Off (Default)'}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setChaptersOpen((prev) => !prev)}
            >
              <LayersIcon className="h-3.5 w-3.5" />
              {chaptersOpen
                ? learnMessages.lesson.hideChapters
                : learnMessages.lesson.chaptersToggle}
            </Button>
          </div>
        </div>
      </div>

      {screenState === 'loading' ? <LearnLoadingSkeleton variant="detail" /> : null}

      {screenState === 'error' ? (
        <LearnErrorState
          onRetry={() => setScreenState('ready')}
          secondaryHref={`/courses/${course.id}`}
          secondaryLabel={learnMessages.lesson.backToCourse}
        />
      ) : null}

      {screenState !== 'loading' && screenState !== 'error' ? (
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Main Video + Tabs */}
          <div className={cn('space-y-5', chaptersOpen ? 'lg:col-span-2' : 'lg:col-span-3')}>
            {decision.isPreview ? (
              <Card className="border-accent/50 bg-accent/10">
                <CardContent className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center">
                  <div>
                    <p className="text-sm font-semibold">
                      {learnMessages.lesson.previewBannerTitle}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {learnMessages.lesson.previewBannerBody}
                    </p>
                  </div>
                  <Button asChild size="sm" className="shrink-0">
                    <Link href={`/checkout?courseId=${course.id}`}>
                      {learnMessages.common.enrollNow}
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            ) : null}

            {!decision.allowed ? (
              renderGateCard()
            ) : assets.length === 0 ? (
              <EmptyState
                compact
                title={learnMessages.lesson.emptyAssetsTitle}
                description={learnMessages.lesson.emptyAssetsDescription}
              />
            ) : videoAsset ? (
              <DrmPlayer
                student={MOCK_STUDENT_PROFILE}
                lessonId={lesson.id}
                lessonTitle={lesson.title}
                providerRef={videoAsset.provider_ref}
                durationSeconds={lessonMeta?.durationSeconds ?? 1800}
                initialPositionSeconds={progressRow?.last_position_seconds ?? 0}
                initialCompleted={completedIds.includes(lesson.id)}
                onMarkCompleted={() =>
                  setCompletedIds((prev) =>
                    prev.includes(lesson.id) ? prev : [...prev, lesson.id],
                  )
                }
              />
            ) : null}

            {/* Prev / Next Navigation */}
            <div className="flex items-center justify-between gap-3 border-y py-3">
              {prevLesson ? (
                <Button asChild size="sm" variant="outline">
                  <Link href={`/courses/${course.id}/lessons/${prevLesson.id}`}>
                    <ChevronLeftIcon className="h-4 w-4" />
                    {learnMessages.lesson.previousLesson}
                  </Link>
                </Button>
              ) : (
                <Button size="sm" variant="outline" disabled>
                  <ChevronLeftIcon className="h-4 w-4" />
                  {learnMessages.lesson.previousLesson}
                </Button>
              )}

              <span className="text-xs font-medium text-muted-foreground">
                {currentIndex >= 0 ? `${currentIndex + 1} / ${flatLessons.length}` : ''}
              </span>

              {nextLesson ? (
                <Button asChild size="sm" variant="outline">
                  <Link href={`/courses/${course.id}/lessons/${nextLesson.id}`}>
                    {learnMessages.lesson.nextLesson}
                    <ChevronRightIcon className="h-4 w-4" />
                  </Link>
                </Button>
              ) : (
                <Button size="sm" variant="outline" disabled>
                  {learnMessages.lesson.nextLesson}
                  <ChevronRightIcon className="h-4 w-4" />
                </Button>
              )}
            </div>

            {/* Signed PDF Notes + Feature-Flagged AI Tabs */}
            {decision.allowed ? (
              <section className="space-y-4">
                <div className="flex flex-wrap gap-2 border-b pb-2" role="tablist">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'notes'}
                    onClick={() => setActiveTab('notes')}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors',
                      activeTab === 'notes'
                        ? 'bg-primary text-primary-foreground'
                        : 'text-muted-foreground hover:bg-secondary hover:text-foreground',
                    )}
                  >
                    <FileTextIcon className="h-4 w-4" />
                    {learnMessages.lesson.tabs.notes}
                  </button>

                  {featureFlags.aiSummaryEnabled ? (
                    <button
                      type="button"
                      role="tab"
                      aria-selected={activeTab === 'summary'}
                      onClick={() => setActiveTab('summary')}
                      className={cn(
                        'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors',
                        activeTab === 'summary'
                          ? 'bg-primary text-primary-foreground'
                          : 'text-muted-foreground hover:bg-secondary hover:text-foreground',
                      )}
                    >
                      <SparklesIcon className="h-4 w-4" />
                      {learnMessages.lesson.tabs.summary}
                    </button>
                  ) : null}

                  {featureFlags.aiNotesEnabled ? (
                    <button
                      type="button"
                      role="tab"
                      aria-selected={activeTab === 'ai_notes'}
                      onClick={() => setActiveTab('ai_notes')}
                      className={cn(
                        'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors',
                        activeTab === 'ai_notes'
                          ? 'bg-primary text-primary-foreground'
                          : 'text-muted-foreground hover:bg-secondary hover:text-foreground',
                      )}
                    >
                      <SparklesIcon className="h-4 w-4" />
                      {learnMessages.lesson.tabs.aiNotes}
                    </button>
                  ) : null}
                </div>

                {activeTab === 'notes' ? (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base">
                        {learnMessages.lesson.notesSectionTitle}
                      </CardTitle>
                      <CardDescription>
                        {decision.isPreview
                          ? learnMessages.lesson.previewNotesLocked
                          : signedUrlSeconds > 0
                            ? `${learnMessages.lesson.signedUrlActivePrefix} ${formatDurationSeconds(signedUrlSeconds)}`
                            : learnMessages.lesson.signedUrlExpired}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {pdfAssets.length === 0 ? (
                        <p className="text-sm text-muted-foreground">
                          No downloadable PDF notes attached to this lecture.
                        </p>
                      ) : (
                        pdfAssets.map((asset) => (
                          <div
                            key={asset.id}
                            className="flex flex-col justify-between gap-3 rounded-lg border p-3 sm:flex-row sm:items-center"
                          >
                            <div className="min-w-0 space-y-0.5">
                              <p className="truncate text-sm font-medium">
                                {asset.title ?? 'Lecture Revision Notes PDF'}
                              </p>
                              <p className="truncate font-mono text-xs text-muted-foreground">
                                {asset.provider_ref}
                              </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                              {!decision.isPreview ? (
                                <>
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    onClick={() => setSignedUrlSeconds(0)}
                                  >
                                    Simulate Expiry
                                  </Button>
                                  {signedUrlSeconds === 0 ? (
                                    <Button
                                      type="button"
                                      size="sm"
                                      onClick={() => setSignedUrlSeconds(300)}
                                    >
                                      <RefreshIcon className="h-3.5 w-3.5" />
                                      {learnMessages.lesson.refreshSignedUrl}
                                    </Button>
                                  ) : (
                                    <Button
                                      type="button"
                                      size="sm"
                                      onClick={() =>
                                        setOpenedNoteTitle(asset.title ?? asset.provider_ref)
                                      }
                                    >
                                      <DownloadIcon className="h-3.5 w-3.5" />
                                      {learnMessages.lesson.openPdfNotes}
                                    </Button>
                                  )}
                                </>
                              ) : (
                                <Badge variant="outline">Enrol to unlock</Badge>
                              )}
                            </div>
                          </div>
                        ))
                      )}
                      {openedNoteTitle ? (
                        <div
                          className="rounded-md border border-primary/30 bg-primary/5 p-3 text-xs"
                          role="status"
                        >
                          Signed PDF viewer opened for <strong>{openedNoteTitle}</strong> (valid for{' '}
                          {formatDurationSeconds(signedUrlSeconds)}).
                        </div>
                      ) : null}
                    </CardContent>
                  </Card>
                ) : null}

                {activeTab === 'summary' && featureFlags.aiSummaryEnabled ? (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base">
                        {learnMessages.lesson.ai.summaryHeading}
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      {summaryBullets.length > 0 ? (
                        <ul className="list-disc space-y-2 pl-5 text-sm">
                          {summaryBullets.map((bullet) => (
                            <li key={bullet}>{bullet}</li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-sm text-muted-foreground">
                          {learnMessages.lesson.ai.pendingNotice}
                        </p>
                      )}
                    </CardContent>
                  </Card>
                ) : null}

                {activeTab === 'ai_notes' && featureFlags.aiNotesEnabled ? (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base">
                        {learnMessages.lesson.ai.notesHeading}
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {noteSections.length > 0 ? (
                        noteSections.map((section) => (
                          <div key={section.heading} className="space-y-1 rounded-md border p-3">
                            <p className="text-sm font-semibold">{section.heading}</p>
                            <p className="text-sm text-muted-foreground">{section.body}</p>
                          </div>
                        ))
                      ) : (
                        <p className="text-sm text-muted-foreground">
                          {learnMessages.lesson.ai.pendingNotice}
                        </p>
                      )}
                    </CardContent>
                  </Card>
                ) : null}
              </section>
            ) : null}
          </div>

          {/* Collapsible Lecture Outline & View Limits */}
          {chaptersOpen ? (
            <aside className="space-y-3 lg:sticky lg:top-20 lg:self-start">
              <Card>
                <CardHeader className="border-b py-3.5">
                  <CardTitle className="text-base">{learnMessages.lesson.chaptersToggle}</CardTitle>
                  <CardDescription>
                    {completedIds.filter((id) => flatLessons.some((l) => l.id === id)).length} /{' '}
                    {flatLessons.length} {learnMessages.courseDetail.lessonsUnit}
                  </CardDescription>
                </CardHeader>
                <CardContent className="max-h-[32rem] space-y-4 overflow-y-auto p-3">
                  {chaptersWithLessons.map(({ chapter, lessons }) => (
                    <div key={chapter.id} className="space-y-1.5">
                      <p className="px-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        {chapter.title}
                      </p>
                      <div className="space-y-1">
                        {lessons.map((item) => {
                          const isCurrent = item.id === lesson.id;
                          const isCompleted = completedIds.includes(item.id);
                          const viewsUsed = getMockLessonViewsUsed(item.id);
                          const viewLimit = decision.viewLimit;

                          return (
                            <Link
                              key={item.id}
                              href={`/courses/${course.id}/lessons/${item.id}`}
                              className={cn(
                                'flex items-start justify-between gap-2 rounded-md px-2.5 py-2 text-xs transition-colors',
                                isCurrent
                                  ? 'bg-primary text-primary-foreground'
                                  : 'hover:bg-secondary',
                              )}
                            >
                              <div className="flex min-w-0 items-start gap-2">
                                {isCompleted ? (
                                  <CheckCircleIcon className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                                ) : (
                                  <PlayIcon className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                                )}
                                <div className="min-w-0">
                                  <p className="font-medium leading-snug">{item.title}</p>
                                  {viewLimit !== null && !item.is_preview ? (
                                    <p
                                      className={cn(
                                        'mt-0.5 text-[11px]',
                                        isCurrent
                                          ? 'text-primary-foreground/80'
                                          : 'text-muted-foreground',
                                      )}
                                    >
                                      {viewsUsed}/{viewLimit}{' '}
                                      {learnMessages.courseDetail.viewsUsedLabel}
                                    </p>
                                  ) : null}
                                </div>
                              </div>
                              {item.is_preview ? (
                                <Badge
                                  variant={isCurrent ? 'secondary' : 'accent'}
                                  className="shrink-0 text-[10px]"
                                >
                                  Preview
                                </Badge>
                              ) : null}
                            </Link>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </aside>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
