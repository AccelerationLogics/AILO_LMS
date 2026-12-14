'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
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
  cn,
} from '@ca/ui';
import {
  AUTOSAVE_INTERVAL_MS,
  FULLSCREEN_EXIT_GRACE_MS,
  TAB_LOCK_HEARTBEAT_MS,
  buildActiveAttemptPointerKey,
  buildAttemptStorageKey,
  clearAttemptSnapshotFromStorage,
  computeRemainingSeconds,
  computeServerClockOffsetMs,
  createAttemptTabLock,
  createAutosaveCoordinator,
  createSubmitGuard,
  deriveQuestionPaletteState,
  formatCountdown,
  getSynchronizedNowMs,
  getTimerUrgency,
  mergeServerAndLocalAnswers,
  restoreAttemptSnapshotFromStorage,
  saveAttemptSnapshotToStorage,
  shouldTriggerAutoSubmitOnViolation,
  transitionAttemptStatus,
  type AttemptSnapshot,
  type AttemptTabLock,
  type AutosaveCoordinator,
  type AutosaveState,
  type BroadcastChannelLike,
  type SubmitGuard,
  type TabLockState,
} from './attempt-engine';
import type {
  ActiveAttemptPayload,
  AttemptResultPayload,
  SubmissionReason,
  UiAttemptStatus,
  ViolationEventType,
  ViolationsRow,
} from './contracts';
import {
  AlertTriangleIcon,
  ChevronLeftIcon,
  ClockIcon,
  FlagIcon,
  LockIcon,
  MaximizeIcon,
} from './icons';
import { examMessages } from './messages';
import {
  MOCK_CURRENT_STUDENT,
  getQuizMeta,
  saveMockAttemptAnswers,
  startOrResumeMockAttempt,
  submitAndGradeMockAttempt,
} from './mock-data';
import { ExamSectionTabs } from './section-tabs';
import { formatMinutesLabel, getAssessmentScheduleState } from './support-utils';

interface ExamPlayerClientProps {
  readonly quizId: string;
}

export function ExamPlayerClient({ quizId }: ExamPlayerClientProps): React.JSX.Element {
  const router = useRouter();
  const [quizMeta] = React.useState(() => getQuizMeta(quizId));
  const [attemptStatus, setAttemptStatus] = React.useState<UiAttemptStatus>('not_started');
  const [activePayload, setActivePayload] = React.useState<ActiveAttemptPayload | null>(null);
  const [startedAtIso, setStartedAtIso] = React.useState<string>('');
  const [serverOffsetMs, setServerOffsetMs] = React.useState<number>(0);
  const [remainingSeconds, setRemainingSeconds] = React.useState<number | null>(null);
  const [activeQuestionIndex, setActiveQuestionIndex] = React.useState<number>(0);
  const [answersByQuestionId, setAnswersByQuestionId] = React.useState<
    Readonly<Record<string, readonly string[]>>
  >({});
  const [markedForReviewIds, setMarkedForReviewIds] = React.useState<readonly string[]>([]);
  const [visitedQuestionIds, setVisitedQuestionIds] = React.useState<readonly string[]>([]);
  const [violations, setViolations] = React.useState<readonly ViolationsRow[]>([]);
  const [autosaveState, setAutosaveState] = React.useState<AutosaveState>({
    status: 'idle',
    pendingQuestionIds: [],
    lastSyncedAtIso: null,
  });
  const [tabLockState, setTabLockState] = React.useState<TabLockState>('idle');
  const [mobilePaletteOpen, setMobilePaletteOpen] = React.useState<boolean>(false);
  const [confirmSubmitOpen, setConfirmSubmitOpen] = React.useState<boolean>(false);
  const [fullscreenOverlayOpen, setFullscreenOverlayOpen] = React.useState<boolean>(false);
  const [isFullscreenActive, setIsFullscreenActive] = React.useState<boolean>(false);
  const [violationBanner, setViolationBanner] = React.useState<string | null>(null);
  const [submittedResult, setSubmittedResult] = React.useState<{
    readonly payload: AttemptResultPayload;
    readonly reason: SubmissionReason;
  } | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState<boolean>(false);
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [nowMs, setNowMs] = React.useState<number | null>(null);

  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const autosaveRef = React.useRef<AutosaveCoordinator | null>(null);
  const tabLockRef = React.useRef<AttemptTabLock | null>(null);
  const submitGuardRef = React.useRef<SubmitGuard<AttemptResultPayload | null> | null>(null);
  const latestAnswersRef = React.useRef<Readonly<Record<string, readonly string[]>>>({});
  const latestViolationsRef = React.useRef<readonly ViolationsRow[]>([]);
  const pendingSubmitReasonRef = React.useRef<SubmissionReason>('manual');
  const lastViolationAtRef = React.useRef<number>(0);
  const fullscreenGraceRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  latestAnswersRef.current = answersByQuestionId;
  latestViolationsRef.current = violations;

  const activateAttemptSession = React.useCallback(
    (payload: ActiveAttemptPayload, restoredSnapshot: AttemptSnapshot | null) => {
      const transition = transitionAttemptStatus('not_started', 'START');
      if (!transition.ok) return;

      const offsetMs = restoredSnapshot
        ? restoredSnapshot.serverClockOffsetMs
        : computeServerClockOffsetMs(payload.serverTimeIso, Date.now());
      const effectiveStartedAt = restoredSnapshot
        ? restoredSnapshot.startedAtIso
        : payload.attempt.started_at;
      const effectiveAttemptId = restoredSnapshot ? restoredSnapshot.attemptId : payload.attempt.id;

      const mergedEntries = mergeServerAndLocalAnswers(payload.savedAnswers, restoredSnapshot);
      const initialAnswers: Record<string, readonly string[]> = {};
      for (const [qId, entry] of Object.entries(mergedEntries)) {
        initialAnswers[qId] = entry.selectedOptionIds;
      }

      const firstQuestionId = payload.questions[0]?.id;
      const initialVisited = restoredSnapshot?.visitedQuestionIds.length
        ? restoredSnapshot.visitedQuestionIds
        : firstQuestionId
          ? [firstQuestionId]
          : [];
      const initialMarked = restoredSnapshot?.markedForReviewIds ?? [];
      const initialIndex =
        restoredSnapshot &&
        restoredSnapshot.activeQuestionIndex >= 0 &&
        restoredSnapshot.activeQuestionIndex < payload.questions.length
          ? restoredSnapshot.activeQuestionIndex
          : 0;
      const initialViolations = restoredSnapshot?.violations ?? payload.violations;

      const synchronizedNow = getSynchronizedNowMs(Date.now(), offsetMs);
      const initialRemaining = computeRemainingSeconds({
        startedAtIso: effectiveStartedAt,
        durationSeconds: payload.quiz.duration_seconds,
        endsAtIso: payload.quiz.ends_at,
        synchronizedNowMs: synchronizedNow,
      });

      const storageKey = buildAttemptStorageKey(
        MOCK_CURRENT_STUDENT.id,
        payload.quiz.id,
        effectiveAttemptId,
      );
      const pointerKey = buildActiveAttemptPointerKey(MOCK_CURRENT_STUDENT.id, payload.quiz.id);
      window.localStorage.setItem(pointerKey, effectiveAttemptId);

      const snapshotToSave: AttemptSnapshot = {
        attemptId: effectiveAttemptId,
        quizId: payload.quiz.id,
        studentId: MOCK_CURRENT_STUDENT.id,
        startedAtIso: effectiveStartedAt,
        serverClockOffsetMs: offsetMs,
        activeQuestionIndex: initialIndex,
        answersByQuestionId: mergedEntries,
        markedForReviewIds: initialMarked,
        visitedQuestionIds: initialVisited,
        pendingQuestionIds: restoredSnapshot?.pendingQuestionIds ?? [],
        violations: initialViolations,
        updatedAtIso: new Date().toISOString(),
      };
      saveAttemptSnapshotToStorage(window.localStorage, storageKey, snapshotToSave);

      // Tear down any previous coordinator/lock before starting fresh
      autosaveRef.current?.stop();
      tabLockRef.current?.release();
      tabLockRef.current?.destroy();

      const coordinator = createAutosaveCoordinator({
        attemptId: effectiveAttemptId,
        storage: window.localStorage,
        storageKey,
        intervalMs: AUTOSAVE_INTERVAL_MS,
        initialSnapshot: snapshotToSave,
        flushRemote: async (batch) => {
          if (typeof navigator !== 'undefined' && navigator.onLine === false) {
            throw new Error('Offline');
          }
          saveMockAttemptAnswers(effectiveAttemptId, batch);
        },
        onStateChange: setAutosaveState,
      });
      coordinator.start();
      autosaveRef.current = coordinator;

      const channel: BroadcastChannelLike | null =
        typeof BroadcastChannel !== 'undefined'
          ? new BroadcastChannel('ca-exam-attempt-lock')
          : null;
      const tabId = `tab-${Math.random().toString(36).slice(2, 10)}`;
      const lock = createAttemptTabLock({
        attemptId: effectiveAttemptId,
        tabId,
        channel,
        storage: window.localStorage,
        onStateChange: setTabLockState,
      });
      const initialLock = lock.acquire();
      setTabLockState(initialLock);
      tabLockRef.current = lock;

      submitGuardRef.current = createSubmitGuard(async () => {
        setIsSubmitting(true);
        setSubmitError(null);
        try {
          await autosaveRef.current?.flushNow().catch(() => false);
          const resultPayload = submitAndGradeMockAttempt({
            attemptId: effectiveAttemptId,
            quizId: payload.quiz.id,
            finalAnswers: latestAnswersRef.current,
            violations: latestViolationsRef.current,
            reason: pendingSubmitReasonRef.current,
            storage: window.localStorage,
          });
          if (resultPayload) {
            clearAttemptSnapshotFromStorage(window.localStorage, storageKey);
            clearAttemptSnapshotFromStorage(window.localStorage, pointerKey);
            autosaveRef.current?.stop();
            tabLockRef.current?.release();
            if (document.fullscreenElement) {
              void document.exitFullscreen().catch(() => undefined);
            }
            setAttemptStatus('graded');
            setSubmittedResult({
              payload: resultPayload,
              reason: pendingSubmitReasonRef.current,
            });
            setConfirmSubmitOpen(false);
            setFullscreenOverlayOpen(false);
            router.push(`/exams/${payload.quiz.id}/results/${resultPayload.attempt.id}`);
          }
          return resultPayload;
        } catch (err) {
          setSubmitError(err instanceof Error ? err.message : 'Unable to submit attempt.');
          throw err;
        } finally {
          setIsSubmitting(false);
        }
      });

      setActivePayload({
        ...payload,
        attempt: {
          ...payload.attempt,
          id: effectiveAttemptId,
          started_at: effectiveStartedAt,
        },
      });
      setStartedAtIso(effectiveStartedAt);
      setServerOffsetMs(offsetMs);
      setRemainingSeconds(initialRemaining);
      setAnswersByQuestionId(initialAnswers);
      setMarkedForReviewIds(initialMarked);
      setVisitedQuestionIds(initialVisited);
      setActiveQuestionIndex(initialIndex);
      setViolations(initialViolations);
      setAutosaveState(coordinator.getState());
      setAttemptStatus('in_progress');
    },
    [router],
  );

  // Mid-test refresh restore on client mount
  React.useEffect(() => {
    setNowMs(Date.now());
    const pointerKey = buildActiveAttemptPointerKey(MOCK_CURRENT_STUDENT.id, quizId);
    const activeAttemptId = window.localStorage.getItem(pointerKey);
    if (!activeAttemptId) return;

    const storageKey = buildAttemptStorageKey(MOCK_CURRENT_STUDENT.id, quizId, activeAttemptId);
    const snapshot = restoreAttemptSnapshotFromStorage(window.localStorage, storageKey);
    if (!snapshot) return;

    const resumedPayload = startOrResumeMockAttempt(quizId);
    if (!resumedPayload) return;

    activateAttemptSession(resumedPayload, snapshot);
  }, [quizId, activateAttemptSession]);

  const triggerSubmit = React.useCallback((reason: SubmissionReason) => {
    if (!submitGuardRef.current) return;
    pendingSubmitReasonRef.current = reason;
    void submitGuardRef.current.submit();
  }, []);

  // Countdown tick anchored to server clock offset
  React.useEffect(() => {
    if (attemptStatus !== 'in_progress' || !activePayload) return;

    const tick = (): void => {
      const nextRemaining = computeRemainingSeconds({
        startedAtIso,
        durationSeconds: activePayload.quiz.duration_seconds,
        endsAtIso: activePayload.quiz.ends_at,
        synchronizedNowMs: getSynchronizedNowMs(Date.now(), serverOffsetMs),
      });
      setRemainingSeconds(nextRemaining);
      if (nextRemaining !== null && nextRemaining <= 0) {
        triggerSubmit('timer_expired');
      }
    };

    tick();
    const timerHandle = setInterval(tick, 1000);
    return () => clearInterval(timerHandle);
  }, [attemptStatus, activePayload, startedAtIso, serverOffsetMs, triggerSubmit]);

  // Tab lock heartbeat & online reconnect autosave flush
  React.useEffect(() => {
    if (attemptStatus !== 'in_progress') return;
    const heartbeatHandle = setInterval(() => {
      tabLockRef.current?.heartbeat();
    }, TAB_LOCK_HEARTBEAT_MS);

    const handleOnline = (): void => {
      void autosaveRef.current?.flushNow();
    };
    window.addEventListener('online', handleOnline);

    return () => {
      clearInterval(heartbeatHandle);
      window.removeEventListener('online', handleOnline);
    };
  }, [attemptStatus]);

  // Sync metadata into localStorage whenever UI state changes
  React.useEffect(() => {
    if (attemptStatus !== 'in_progress' || !activePayload || !autosaveRef.current) return;
    autosaveRef.current.updateMetadata({
      quizId: activePayload.quiz.id,
      studentId: MOCK_CURRENT_STUDENT.id,
      startedAtIso,
      serverClockOffsetMs: serverOffsetMs,
      activeQuestionIndex,
      markedForReviewIds,
      visitedQuestionIds,
      violations,
    });
  }, [
    attemptStatus,
    activePayload,
    startedAtIso,
    serverOffsetMs,
    activeQuestionIndex,
    markedForReviewIds,
    visitedQuestionIds,
    violations,
  ]);

  const recordViolation = React.useCallback(
    (eventType: ViolationEventType) => {
      if (attemptStatus !== 'in_progress' || !activePayload || isSubmitting) return;
      if (tabLockState === 'locked_by_other_tab') return;

      const now = Date.now();
      if (now - lastViolationAtRef.current < 800 && eventType !== 'fullscreen_exit') {
        return;
      }
      lastViolationAtRef.current = now;

      const newViolation: ViolationsRow = {
        id: `viol-${now}-${Math.random().toString(36).slice(2, 6)}`,
        attempt_id: activePayload.attempt.id,
        event_type: eventType,
        occurred_at: new Date().toISOString(),
      };

      const nextList = [...latestViolationsRef.current, newViolation];
      setViolations(nextList);
      setViolationBanner(
        `${examMessages.player.violationToastPrefix} ${examMessages.player.violationLabels[eventType]}`,
      );

      if (shouldTriggerAutoSubmitOnViolation(nextList.length, activePayload.quiz.max_violations)) {
        triggerSubmit('max_violations');
      }
    },
    [attemptStatus, activePayload, isSubmitting, tabLockState, triggerSubmit],
  );

  // Fullscreen & visibilitychange / focus loss listeners
  React.useEffect(() => {
    if (attemptStatus !== 'in_progress' || !activePayload) return;

    const handleVisibilityChange = (): void => {
      if (document.visibilityState === 'hidden') {
        recordViolation('tab_switch');
      }
    };

    const handleWindowBlur = (): void => {
      recordViolation('focus_loss');
    };

    const handleFullscreenChange = (): void => {
      const fsActive = Boolean(document.fullscreenElement);
      setIsFullscreenActive(fsActive);
      if (!activePayload.quiz.enforce_fullscreen) return;

      if (!fsActive && !isSubmitting) {
        setFullscreenOverlayOpen(true);
        if (!fullscreenGraceRef.current) {
          fullscreenGraceRef.current = setTimeout(() => {
            fullscreenGraceRef.current = null;
            if (!document.fullscreenElement) {
              recordViolation('fullscreen_exit');
            }
          }, FULLSCREEN_EXIT_GRACE_MS);
        }
      } else if (fsActive) {
        if (fullscreenGraceRef.current) {
          clearTimeout(fullscreenGraceRef.current);
          fullscreenGraceRef.current = null;
        }
        setFullscreenOverlayOpen(false);
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleWindowBlur);
    document.addEventListener('fullscreenchange', handleFullscreenChange);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleWindowBlur);
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      if (fullscreenGraceRef.current) {
        clearTimeout(fullscreenGraceRef.current);
        fullscreenGraceRef.current = null;
      }
    };
  }, [attemptStatus, activePayload, isSubmitting, recordViolation]);

  // Clean unmount teardown (preserves localStorage snapshot for refresh restore, releases tab lock)
  React.useEffect(() => {
    return () => {
      autosaveRef.current?.stop();
      tabLockRef.current?.release();
      tabLockRef.current?.destroy();
    };
  }, []);

  const requestFullscreenSafe = async (): Promise<void> => {
    try {
      const el = containerRef.current;
      if (el && typeof el.requestFullscreen === 'function' && !document.fullscreenElement) {
        await el.requestFullscreen();
        setIsFullscreenActive(true);
        setFullscreenOverlayOpen(false);
      }
    } catch {
      // Browser blocked automatic fullscreen; non-fatal fallback keeps overlay toggle available
    }
  };

  const handleStartExam = async (): Promise<void> => {
    const payload = startOrResumeMockAttempt(quizId);
    if (!payload) return;
    if (payload.quiz.enforce_fullscreen) {
      await requestFullscreenSafe();
    }
    activateAttemptSession(payload, null);
  };

  const selectQuestion = (nextIndex: number): void => {
    if (!activePayload) return;
    const target = activePayload.questions[nextIndex];
    if (!target) return;
    setActiveQuestionIndex(nextIndex);
    setVisitedQuestionIds((prev) => (prev.includes(target.id) ? prev : [...prev, target.id]));
    setMobilePaletteOpen(false);
  };

  const handleOptionToggle = (questionId: string, optionId: string, isMultiple: boolean): void => {
    if (tabLockState === 'locked_by_other_tab' || isSubmitting) return;
    const current = answersByQuestionId[questionId] ?? [];
    let nextSelected: string[];
    if (isMultiple) {
      nextSelected = current.includes(optionId)
        ? current.filter((id) => id !== optionId)
        : [...current, optionId];
    } else {
      nextSelected = [optionId];
    }
    setAnswersByQuestionId((prev) => ({ ...prev, [questionId]: nextSelected }));
    autosaveRef.current?.enqueueAnswer(questionId, nextSelected);
  };

  const handleClearResponse = (questionId: string): void => {
    if (tabLockState === 'locked_by_other_tab' || isSubmitting) return;
    setAnswersByQuestionId((prev) => ({ ...prev, [questionId]: [] }));
    autosaveRef.current?.enqueueAnswer(questionId, []);
  };

  const handleToggleMarkReview = (questionId: string): void => {
    if (tabLockState === 'locked_by_other_tab' || isSubmitting) return;
    setMarkedForReviewIds((prev) =>
      prev.includes(questionId) ? prev.filter((id) => id !== questionId) : [...prev, questionId],
    );
  };

  if (!quizMeta) {
    return (
      <div className="space-y-6">
        <ExamSectionTabs currentPath={`/exams/${quizId}`} />
        <EmptyState
          title={examMessages.player.notFoundTitle}
          description={examMessages.player.notFoundDescription}
          action={
            <Button asChild size="sm">
              <Link href="/exams">{examMessages.common.backToExams}</Link>
            </Button>
          }
        />
      </div>
    );
  }

  if (submittedResult) {
    return (
      <Card>
        <CardHeader>
          <Badge variant="default" className="w-fit">
            {examMessages.common.saved}
          </Badge>
          <CardTitle className="mt-2">{quizMeta.quiz.title}</CardTitle>
          <CardDescription>
            {examMessages.player.submittedNotice[submittedResult.reason]}
          </CardDescription>
        </CardHeader>
        <CardFooter className="flex flex-wrap gap-2">
          <Button asChild size="sm">
            <Link href={`/exams/${quizId}/results/${submittedResult.payload.attempt.id}`}>
              {examMessages.hub.card.viewResult}
            </Link>
          </Button>
          <Button asChild size="sm" variant="outline">
            <Link href="/exams">{examMessages.common.backToExams}</Link>
          </Button>
        </CardFooter>
      </Card>
    );
  }

  // Pre-Start Briefing Screen
  if (attemptStatus === 'not_started' || !activePayload) {
    const effectiveNowMs = nowMs ?? Date.parse('2026-12-14T06:00:00.000Z');
    const scheduleState = getAssessmentScheduleState(
      quizMeta.quiz.starts_at,
      quizMeta.quiz.ends_at,
      effectiveNowMs,
    );
    const scheduleBlocked = scheduleState === 'upcoming' || scheduleState === 'closed';
    const attemptsLeft = Math.max(0, quizMeta.quiz.max_attempts - quizMeta.attemptsUsed);
    const attemptsExhausted = attemptsLeft <= 0;

    return (
      <div ref={containerRef} className="space-y-6">
        <ExamSectionTabs currentPath={`/exams/${quizId}`} />

        <Button asChild variant="ghost" size="sm">
          <Link href="/exams">
            <ChevronLeftIcon className="h-4 w-4" />
            <span>{examMessages.common.backToExams}</span>
          </Link>
        </Button>

        <Card>
          <CardHeader className="space-y-2">
            <Badge variant="accent" className="w-fit">
              {examMessages.player.preStart.badge}
            </Badge>
            <CardTitle className="text-xl sm:text-2xl">{quizMeta.quiz.title}</CardTitle>
            <CardDescription>
              {quizMeta.levelLabel} · {quizMeta.courseTitle}
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-5">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              <div className="rounded-lg border p-3">
                <div className="text-xs text-muted-foreground">
                  {examMessages.player.preStart.questionsCount}
                </div>
                <div className="mt-1 font-semibold">{quizMeta.questionCount}</div>
              </div>
              <div className="rounded-lg border p-3">
                <div className="text-xs text-muted-foreground">
                  {examMessages.player.preStart.duration}
                </div>
                <div className="mt-1 font-semibold">
                  {formatMinutesLabel(quizMeta.quiz.duration_seconds)}
                </div>
              </div>
              <div className="rounded-lg border p-3">
                <div className="text-xs text-muted-foreground">
                  {examMessages.player.preStart.passMark}
                </div>
                <div className="mt-1 font-semibold">{quizMeta.quiz.passing_percent}%</div>
              </div>
              <div className="rounded-lg border p-3">
                <div className="text-xs text-muted-foreground">
                  {examMessages.player.preStart.negativeMarking}
                </div>
                <div className="mt-1 text-sm font-semibold">
                  {quizMeta.quiz.negative_marks > 0
                    ? `-${quizMeta.quiz.negative_marks} / wrong`
                    : 'None'}
                </div>
              </div>
              <div className="col-span-2 rounded-lg border p-3 sm:col-span-1">
                <div className="text-xs text-muted-foreground">
                  {examMessages.player.preStart.attemptsRemaining}
                </div>
                <div className="mt-1 font-semibold">{attemptsLeft}</div>
              </div>
            </div>

            {scheduleBlocked ? (
              <div className="flex items-start gap-2.5 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
                <LockIcon className="mt-0.5 h-4 w-4 shrink-0" />
                <p>
                  {scheduleState === 'upcoming'
                    ? examMessages.player.preStart.scheduleBlockedUpcoming
                    : examMessages.player.preStart.scheduleBlockedClosed}
                </p>
              </div>
            ) : null}

            {attemptsExhausted && !scheduleBlocked ? (
              <div className="flex items-start gap-2.5 rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
                <AlertTriangleIcon className="mt-0.5 h-4 w-4 shrink-0" />
                <div>
                  <p className="font-semibold">
                    {examMessages.player.preStart.attemptsExhaustedTitle}
                  </p>
                  <p className="mt-0.5">
                    {examMessages.player.preStart.attemptsExhaustedDescription}
                  </p>
                </div>
              </div>
            ) : null}

            <div className="space-y-2">
              <h3 className="text-sm font-semibold">
                {examMessages.player.preStart.instructionsTitle}
              </h3>
              <ul className="space-y-2 text-sm text-muted-foreground">
                {examMessages.player.preStart.rules.map((rule) => (
                  <li key={rule} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                    <span>{rule}</span>
                  </li>
                ))}
                {quizMeta.quiz.enforce_fullscreen && quizMeta.quiz.max_violations !== null ? (
                  <li className="flex items-start gap-2 font-medium text-foreground">
                    <MaximizeIcon className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    <span>
                      {examMessages.player.preStart.proctoringNotice(quizMeta.quiz.max_violations)}
                    </span>
                  </li>
                ) : null}
              </ul>
            </div>
          </CardContent>

          <CardFooter className="flex flex-wrap gap-3">
            {!scheduleBlocked && !attemptsExhausted ? (
              <Button onClick={() => void handleStartExam()}>
                {examMessages.player.preStart.startButton}
              </Button>
            ) : null}
            {quizMeta.latestCompletedAttemptId ? (
              <Button asChild variant="outline">
                <Link href={`/exams/${quizId}/results/${quizMeta.latestCompletedAttemptId}`}>
                  {examMessages.player.preStart.viewLatestResult}
                </Link>
              </Button>
            ) : null}
          </CardFooter>
        </Card>
      </div>
    );
  }

  // Active Exam Runner View
  const currentQuestion = activePayload.questions[activeQuestionIndex];
  const currentAnswers = currentQuestion ? (answersByQuestionId[currentQuestion.id] ?? []) : [];
  const totalQuestions = activePayload.questions.length;

  let answeredCount = 0;
  let markedCount = 0;
  let unvisitedCount = 0;

  for (const question of activePayload.questions) {
    const state = deriveQuestionPaletteState({
      questionId: question.id,
      answersByQuestionId,
      markedForReviewIds,
      visitedQuestionIds,
    });
    if (state === 'answered' || state === 'answered_marked') answeredCount++;
    if (state === 'marked_for_review' || state === 'answered_marked') markedCount++;
    if (state === 'unvisited') unvisitedCount++;
  }

  const unansweredCount = totalQuestions - answeredCount;
  const urgency = getTimerUrgency(remainingSeconds, activePayload.quiz.duration_seconds);
  const timerBadgeVariant =
    urgency === 'critical' ? 'destructive' : urgency === 'warning' ? 'accent' : 'secondary';
  const isLockedByOtherTab = tabLockState === 'locked_by_other_tab';

  const autosaveLabel =
    autosaveState.status === 'saving'
      ? examMessages.player.header.autosaveSaving
      : autosaveState.status === 'offline_queued'
        ? examMessages.player.header.autosaveOffline(autosaveState.pendingQuestionIds.length)
        : autosaveState.status === 'saved'
          ? examMessages.player.header.autosaveSaved
          : examMessages.player.header.autosaveIdle;

  const renderPaletteGrid = (): React.JSX.Element => (
    <div className="space-y-4">
      <div className="grid grid-cols-5 gap-2">
        {activePayload.questions.map((question, idx) => {
          const state = deriveQuestionPaletteState({
            questionId: question.id,
            answersByQuestionId,
            markedForReviewIds,
            visitedQuestionIds,
          });
          const isCurrent = idx === activeQuestionIndex;
          return (
            <button
              key={question.id}
              type="button"
              onClick={() => selectQuestion(idx)}
              aria-current={isCurrent ? 'step' : undefined}
              aria-label={`Question ${idx + 1}, ${state.replace(/_/g, ' ')}`}
              className={cn(
                'relative flex h-10 items-center justify-center rounded-md border text-sm font-semibold transition-colors',
                state === 'answered' && 'border-primary bg-primary text-primary-foreground',
                state === 'marked_for_review' && 'border-amber-500 bg-amber-100 text-amber-950',
                state === 'answered_marked' &&
                  'border-emerald-600 bg-emerald-600 text-white ring-2 ring-amber-400',
                state === 'visited_unanswered' &&
                  'border-destructive/50 bg-destructive/10 text-destructive',
                state === 'unvisited' && 'border-border bg-background text-foreground',
                isCurrent && 'ring-2 ring-ring ring-offset-2',
              )}
            >
              <span>{idx + 1}</span>
              {state === 'marked_for_review' || state === 'answered_marked' ? (
                <span
                  aria-hidden="true"
                  className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-amber-500"
                />
              ) : null}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-2 gap-2 border-t pt-3 text-xs text-muted-foreground">
        <div className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-sm bg-primary" />
          <span>{examMessages.player.palette.legendAnswered}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-sm border border-amber-500 bg-amber-100" />
          <span>{examMessages.player.palette.legendMarked}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-sm bg-emerald-600 ring-2 ring-amber-400" />
          <span>{examMessages.player.palette.legendAnsweredMarked}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-sm border border-destructive/50 bg-destructive/10" />
          <span>{examMessages.player.palette.legendVisitedUnanswered}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-sm border border-border bg-background" />
          <span>{examMessages.player.palette.legendUnvisited}</span>
        </div>
      </div>

      <p className="text-xs font-medium text-muted-foreground">
        {examMessages.player.palette.summaryCounts(answeredCount, markedCount, unvisitedCount)}
      </p>
    </div>
  );

  return (
    <div
      ref={containerRef}
      className={cn(
        'relative space-y-4',
        isFullscreenActive && 'min-h-screen overflow-y-auto bg-background p-4 sm:p-6',
      )}
    >
      {/* Top Sticky Exam Bar */}
      <header className="sticky top-0 z-20 rounded-xl border bg-card/95 p-3 shadow-sm backdrop-blur sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h2 className="truncate font-heading text-base font-semibold sm:text-lg">
              {activePayload.quiz.title}
            </h2>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
              <Badge variant={autosaveState.status === 'offline_queued' ? 'accent' : 'outline'}>
                {autosaveLabel}
              </Badge>
              {activePayload.quiz.enforce_fullscreen ||
              activePayload.quiz.max_violations !== null ? (
                <Badge variant={violations.length > 0 ? 'destructive' : 'secondary'}>
                  {examMessages.player.header.violationsLabel(
                    violations.length,
                    activePayload.quiz.max_violations,
                  )}
                </Badge>
              ) : null}
              {!isLockedByOtherTab ? (
                <span className="hidden text-muted-foreground sm:inline">
                  {examMessages.player.tabLock.activeBadge}
                </span>
              ) : null}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {remainingSeconds !== null ? (
              <Badge
                variant={timerBadgeVariant}
                className="gap-1.5 px-3 py-1 font-mono text-sm tabular-nums"
              >
                <ClockIcon className="h-4 w-4" />
                <span>{formatCountdown(remainingSeconds)}</span>
              </Badge>
            ) : null}

            {activePayload.quiz.enforce_fullscreen && !isFullscreenActive ? (
              <Button variant="outline" size="sm" onClick={() => void requestFullscreenSafe()}>
                <MaximizeIcon className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">
                  {examMessages.player.header.enterFullscreen}
                </span>
              </Button>
            ) : null}

            <Button
              variant="outline"
              size="sm"
              className="lg:hidden"
              onClick={() => setMobilePaletteOpen((open) => !open)}
            >
              {examMessages.player.palette.mobileToggle} ({answeredCount}/{totalQuestions})
            </Button>

            <Button
              size="sm"
              disabled={isLockedByOtherTab || isSubmitting}
              onClick={() => setConfirmSubmitOpen(true)}
            >
              {isSubmitting
                ? examMessages.player.header.submitting
                : examMessages.player.header.submitExam}
            </Button>
          </div>
        </div>
      </header>

      {/* Single-Tab Lock Conflict Banner */}
      {isLockedByOtherTab ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/50 bg-destructive/10 p-4 text-sm"
        >
          <div className="flex items-start gap-2.5">
            <LockIcon className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
            <div>
              <p className="font-semibold text-destructive">{examMessages.player.tabLock.title}</p>
              <p className="text-muted-foreground">{examMessages.player.tabLock.description}</p>
            </div>
          </div>
          <Button
            size="sm"
            variant="destructive"
            onClick={() => {
              const state = tabLockRef.current?.takeOver();
              if (state) setTabLockState(state);
            }}
          >
            {examMessages.player.tabLock.takeOverButton}
          </Button>
        </div>
      ) : null}

      {/* Violation Notice Banner */}
      {violationBanner ? (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-lg border border-amber-300 bg-amber-50 px-4 py-2.5 text-sm text-amber-950"
        >
          <div className="flex items-center gap-2">
            <AlertTriangleIcon className="h-4 w-4 shrink-0" />
            <span>{violationBanner}</span>
          </div>
          <button
            type="button"
            onClick={() => setViolationBanner(null)}
            className="text-xs font-medium underline"
          >
            {examMessages.common.close}
          </button>
        </div>
      ) : null}

      {submitError ? (
        <div
          role="alert"
          className="rounded-lg border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          {submitError}
        </div>
      ) : null}

      {/* Mobile Collapsible Question Palette */}
      {mobilePaletteOpen ? (
        <Card className="lg:hidden">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm">{examMessages.player.palette.title}</CardTitle>
          </CardHeader>
          <CardContent>{renderPaletteGrid()}</CardContent>
        </Card>
      ) : null}

      {/* Main Two-Column Question & Palette Layout */}
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
        {currentQuestion ? (
          <Card className={cn(isLockedByOtherTab && 'pointer-events-none opacity-60')}>
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 border-b bg-muted/30 py-3.5">
              <div className="space-y-0.5">
                <div className="text-sm font-semibold">
                  {examMessages.player.question.counter(activeQuestionIndex + 1, totalQuestions)}
                </div>
                <div className="text-xs text-muted-foreground">
                  {currentQuestion.kind === 'multiple'
                    ? examMessages.player.question.multipleChoiceHint
                    : examMessages.player.question.singleChoiceHint}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="secondary">
                  {examMessages.player.question.marksPositive(currentQuestion.marks)}
                </Badge>
                {activePayload.quiz.negative_marks > 0 ? (
                  <Badge variant="outline">
                    {examMessages.player.question.marksNegative(activePayload.quiz.negative_marks)}
                  </Badge>
                ) : null}
              </div>
            </CardHeader>

            <CardContent className="space-y-5 pt-5">
              <p className="text-base font-medium leading-relaxed text-foreground sm:text-lg">
                {currentQuestion.body}
              </p>

              <div
                role={currentQuestion.kind === 'multiple' ? 'group' : 'radiogroup'}
                aria-label={currentQuestion.body}
                className="space-y-2.5"
              >
                {currentQuestion.options.map((option, optIdx) => {
                  const isSelected = currentAnswers.includes(option.id);
                  const letter = String.fromCharCode(65 + optIdx);

                  return (
                    <label
                      key={option.id}
                      className={cn(
                        'flex cursor-pointer items-start gap-3 rounded-lg border p-3.5 text-sm transition-colors sm:text-base',
                        isSelected
                          ? 'border-primary bg-primary/5 ring-1 ring-primary'
                          : 'hover:bg-secondary/50',
                      )}
                    >
                      <input
                        type={currentQuestion.kind === 'multiple' ? 'checkbox' : 'radio'}
                        name={`question-${currentQuestion.id}`}
                        checked={isSelected}
                        disabled={isLockedByOtherTab || isSubmitting}
                        onChange={() =>
                          handleOptionToggle(
                            currentQuestion.id,
                            option.id,
                            currentQuestion.kind === 'multiple',
                          )
                        }
                        className="mt-1 h-4 w-4 accent-primary"
                      />
                      <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-semibold">
                        {letter}
                      </span>
                      <span className="flex-1 leading-relaxed">{option.body}</span>
                    </label>
                  );
                })}
              </div>
            </CardContent>

            <CardFooter className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant={
                    markedForReviewIds.includes(currentQuestion.id) ? 'secondary' : 'outline'
                  }
                  disabled={isLockedByOtherTab || isSubmitting}
                  onClick={() => handleToggleMarkReview(currentQuestion.id)}
                >
                  <FlagIcon className="h-3.5 w-3.5" />
                  <span>
                    {markedForReviewIds.includes(currentQuestion.id)
                      ? examMessages.player.question.markedForReview
                      : examMessages.player.question.markForReview}
                  </span>
                </Button>

                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  disabled={isLockedByOtherTab || isSubmitting || currentAnswers.length === 0}
                  onClick={() => handleClearResponse(currentQuestion.id)}
                >
                  {examMessages.player.question.clearResponse}
                </Button>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={activeQuestionIndex === 0 || isLockedByOtherTab || isSubmitting}
                  onClick={() => selectQuestion(activeQuestionIndex - 1)}
                >
                  {examMessages.player.question.previous}
                </Button>

                {activeQuestionIndex < totalQuestions - 1 ? (
                  <Button
                    type="button"
                    size="sm"
                    disabled={isLockedByOtherTab || isSubmitting}
                    onClick={() => selectQuestion(activeQuestionIndex + 1)}
                  >
                    {examMessages.player.question.saveAndNext}
                  </Button>
                ) : (
                  <Button
                    type="button"
                    size="sm"
                    disabled={isLockedByOtherTab || isSubmitting}
                    onClick={() => setConfirmSubmitOpen(true)}
                  >
                    {examMessages.player.question.saveAndReviewSubmit}
                  </Button>
                )}
              </div>
            </CardFooter>
          </Card>
        ) : null}

        {/* Desktop Sidebar Question Palette */}
        <aside className="hidden lg:block">
          <Card className="sticky top-24">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">{examMessages.player.palette.title}</CardTitle>
            </CardHeader>
            <CardContent>{renderPaletteGrid()}</CardContent>
          </Card>
        </aside>
      </div>

      {/* Confirmation Dialog Before Submit */}
      {confirmSubmitOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-submit-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/50 p-4 backdrop-blur-sm"
        >
          <Card className="w-full max-w-md shadow-xl">
            <CardHeader>
              <CardTitle id="confirm-submit-title">
                {examMessages.player.confirmDialog.title}
              </CardTitle>
              <CardDescription>{examMessages.player.confirmDialog.description}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-md border p-2.5">
                  <div className="text-xs text-muted-foreground">
                    {examMessages.player.confirmDialog.answeredLabel}
                  </div>
                  <div className="mt-1 text-lg font-bold text-primary">{answeredCount}</div>
                </div>
                <div className="rounded-md border p-2.5">
                  <div className="text-xs text-muted-foreground">
                    {examMessages.player.confirmDialog.markedLabel}
                  </div>
                  <div className="mt-1 text-lg font-bold text-amber-600">{markedCount}</div>
                </div>
                <div className="rounded-md border p-2.5">
                  <div className="text-xs text-muted-foreground">
                    {examMessages.player.confirmDialog.unansweredLabel}
                  </div>
                  <div className="mt-1 text-lg font-bold text-destructive">{unansweredCount}</div>
                </div>
              </div>

              {autosaveState.pendingQuestionIds.length > 0 ? (
                <p className="rounded-md bg-amber-50 p-2.5 text-xs text-amber-950">
                  {examMessages.player.confirmDialog.offlineWarning(
                    autosaveState.pendingQuestionIds.length,
                  )}
                </p>
              ) : null}
            </CardContent>
            <CardFooter className="flex justify-end gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={isSubmitting}
                onClick={() => setConfirmSubmitOpen(false)}
              >
                {examMessages.player.confirmDialog.cancelButton}
              </Button>
              <Button
                size="sm"
                disabled={isSubmitting || isLockedByOtherTab}
                onClick={() => triggerSubmit('manual')}
              >
                {isSubmitting
                  ? examMessages.player.header.submitting
                  : examMessages.player.confirmDialog.confirmButton}
              </Button>
            </CardFooter>
          </Card>
        </div>
      ) : null}

      {/* Fullscreen Exit Lock Overlay */}
      {fullscreenOverlayOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="fullscreen-lock-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/60 p-4 backdrop-blur-sm"
        >
          <Card className="w-full max-w-md shadow-xl">
            <CardHeader>
              <CardTitle id="fullscreen-lock-title">
                {examMessages.player.fullscreenOverlay.title}
              </CardTitle>
              <CardDescription>{examMessages.player.fullscreenOverlay.description}</CardDescription>
            </CardHeader>
            <CardFooter className="flex flex-col gap-2 sm:flex-row sm:justify-end">
              <Button
                variant="outline"
                size="sm"
                disabled={isSubmitting}
                onClick={() => triggerSubmit('fullscreen_leave')}
              >
                {examMessages.player.fullscreenOverlay.submitLeaveButton}
              </Button>
              <Button size="sm" onClick={() => void requestFullscreenSafe()}>
                {examMessages.player.fullscreenOverlay.returnButton}
              </Button>
            </CardFooter>
          </Card>
        </div>
      ) : null}
    </div>
  );
}
