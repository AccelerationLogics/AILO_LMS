import type {
  AnswersRow,
  AttemptQuestionView,
  QuestionKind,
  UiAttemptStatus,
  ViolationsRow,
} from './contracts';

export const AUTOSAVE_INTERVAL_MS = 30_000;
export const TAB_LOCK_TTL_MS = 10_000;
export const TAB_LOCK_HEARTBEAT_MS = 3_000;
export const FULLSCREEN_EXIT_GRACE_MS = 2_500;

export type AttemptTransitionEvent = 'START' | 'SUBMIT' | 'GRADE';

export interface AttemptTransitionResult {
  readonly ok: boolean;
  readonly nextStatus: UiAttemptStatus;
  readonly reason?: string;
}

const VALID_TRANSITIONS: Record<
  UiAttemptStatus,
  Partial<Record<AttemptTransitionEvent, UiAttemptStatus>>
> = {
  not_started: { START: 'in_progress' },
  in_progress: { SUBMIT: 'submitted' },
  submitted: { GRADE: 'graded' },
  graded: {},
};

/**
 * Pure state machine enforcing valid student attempt lifecycle transitions.
 */
export function transitionAttemptStatus(
  current: UiAttemptStatus,
  event: AttemptTransitionEvent,
): AttemptTransitionResult {
  const nextStatus = VALID_TRANSITIONS[current][event];
  if (!nextStatus) {
    return {
      ok: false,
      nextStatus: current,
      reason: `Cannot transition attempt from '${current}' on '${event}'.`,
    };
  }
  return { ok: true, nextStatus };
}

export type QuestionPaletteState =
  'unvisited' | 'visited_unanswered' | 'answered' | 'marked_for_review' | 'answered_marked';

export interface DerivePaletteStateInput {
  readonly questionId: string;
  readonly answersByQuestionId: Readonly<Record<string, readonly string[]>>;
  readonly markedForReviewIds: readonly string[];
  readonly visitedQuestionIds: readonly string[];
}

/**
 * Derives palette indicator state for a single question.
 */
export function deriveQuestionPaletteState({
  questionId,
  answersByQuestionId,
  markedForReviewIds,
  visitedQuestionIds,
}: DerivePaletteStateInput): QuestionPaletteState {
  const hasAnswer = (answersByQuestionId[questionId]?.length ?? 0) > 0;
  const isMarked = markedForReviewIds.includes(questionId);
  const isVisited = visitedQuestionIds.includes(questionId);

  if (hasAnswer && isMarked) return 'answered_marked';
  if (isMarked) return 'marked_for_review';
  if (hasAnswer) return 'answered';
  if (isVisited) return 'visited_unanswered';
  return 'unvisited';
}

// ---------------------------------------------------------------------------
// Server-Clock Synchronization & Remaining Time
// ---------------------------------------------------------------------------

/**
 * Computes offset to add to `Date.now()` so timers stay anchored to server UTC time.
 */
export function computeServerClockOffsetMs(serverTimeIso: string, clientNowMs: number): number {
  const serverMs = Date.parse(serverTimeIso);
  if (Number.isNaN(serverMs)) return 0;
  return serverMs - clientNowMs;
}

export function getSynchronizedNowMs(clientNowMs: number, offsetMs: number): number {
  return clientNowMs + offsetMs;
}

export interface RemainingSecondsInput {
  readonly startedAtIso: string;
  readonly durationSeconds: number | null;
  readonly endsAtIso: string | null;
  readonly synchronizedNowMs: number;
}

/**
 * Computes true remaining seconds from attempt start + duration, clamped by scheduled exam end.
 * Returns `null` when both duration and scheduled close are unset.
 */
export function computeRemainingSeconds({
  startedAtIso,
  durationSeconds,
  endsAtIso,
  synchronizedNowMs,
}: RemainingSecondsInput): number | null {
  const startedMs = Date.parse(startedAtIso);
  const attemptDeadlineMs =
    durationSeconds !== null && !Number.isNaN(startedMs)
      ? startedMs + durationSeconds * 1000
      : null;

  const windowDeadlineMs =
    endsAtIso !== null && !Number.isNaN(Date.parse(endsAtIso)) ? Date.parse(endsAtIso) : null;

  let effectiveDeadlineMs: number | null = null;
  if (attemptDeadlineMs !== null && windowDeadlineMs !== null) {
    effectiveDeadlineMs = Math.min(attemptDeadlineMs, windowDeadlineMs);
  } else {
    effectiveDeadlineMs = attemptDeadlineMs ?? windowDeadlineMs;
  }

  if (effectiveDeadlineMs === null) return null;
  return Math.max(0, Math.floor((effectiveDeadlineMs - synchronizedNowMs) / 1000));
}

export function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;

  const mm = String(mins).padStart(2, '0');
  const ss = String(secs).padStart(2, '0');
  if (hrs > 0) {
    const hh = String(hrs).padStart(2, '0');
    return `${hh}:${mm}:${ss}`;
  }
  return `${mm}:${ss}`;
}

export type TimerUrgency = 'normal' | 'warning' | 'critical';

export function getTimerUrgency(
  remainingSeconds: number | null,
  durationSeconds: number | null,
): TimerUrgency {
  if (remainingSeconds === null) return 'normal';
  if (remainingSeconds <= 120) return 'critical';
  if (durationSeconds !== null && durationSeconds > 0) {
    const ratio = remainingSeconds / durationSeconds;
    if (ratio <= 0.1) return 'critical';
    if (ratio <= 0.25) return 'warning';
  }
  if (remainingSeconds <= 300) return 'warning';
  return 'normal';
}

// ---------------------------------------------------------------------------
// LocalStorage Snapshot Persistence & Mid-Test Refresh Restore
// ---------------------------------------------------------------------------

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface StoredAnswerEntry {
  readonly selectedOptionIds: readonly string[];
  readonly savedAt: string;
}

export interface AttemptSnapshot {
  readonly attemptId: string;
  readonly quizId: string;
  readonly studentId: string;
  readonly startedAtIso: string;
  readonly serverClockOffsetMs: number;
  readonly activeQuestionIndex: number;
  readonly answersByQuestionId: Readonly<Record<string, StoredAnswerEntry>>;
  readonly markedForReviewIds: readonly string[];
  readonly visitedQuestionIds: readonly string[];
  readonly pendingQuestionIds: readonly string[];
  readonly violations: readonly ViolationsRow[];
  readonly updatedAtIso: string;
}

export function buildAttemptStorageKey(
  studentId: string,
  quizId: string,
  attemptId: string,
): string {
  return `ca:exam:attempt:${studentId}:${quizId}:${attemptId}`;
}

export function buildActiveAttemptPointerKey(studentId: string, quizId: string): string {
  return `ca:exam:active:${studentId}:${quizId}`;
}

export function saveAttemptSnapshotToStorage(
  storage: StorageLike,
  key: string,
  snapshot: AttemptSnapshot,
): void {
  try {
    storage.setItem(key, JSON.stringify(snapshot));
  } catch {
    // Storage quota or privacy mode errors must not crash the exam player
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

function parseAnswersRecord(value: unknown): Record<string, StoredAnswerEntry> | null {
  if (!isRecord(value)) return null;
  const parsed: Record<string, StoredAnswerEntry> = {};
  for (const [qId, entry] of Object.entries(value)) {
    if (!isRecord(entry)) return null;
    if (!isStringArray(entry.selectedOptionIds) || typeof entry.savedAt !== 'string') {
      return null;
    }
    parsed[qId] = {
      selectedOptionIds: entry.selectedOptionIds,
      savedAt: entry.savedAt,
    };
  }
  return parsed;
}

function parseViolationsArray(value: unknown): ViolationsRow[] | null {
  if (!Array.isArray(value)) return null;
  const items: ViolationsRow[] = [];
  for (const row of value) {
    if (!isRecord(row)) return null;
    if (
      typeof row.id !== 'string' ||
      typeof row.attempt_id !== 'string' ||
      typeof row.occurred_at !== 'string' ||
      (row.event_type !== 'tab_switch' &&
        row.event_type !== 'focus_loss' &&
        row.event_type !== 'fullscreen_exit')
    ) {
      return null;
    }
    items.push({
      id: row.id,
      attempt_id: row.attempt_id,
      event_type: row.event_type,
      occurred_at: row.occurred_at,
    });
  }
  return items;
}

export function restoreAttemptSnapshotFromStorage(
  storage: StorageLike,
  key: string,
): AttemptSnapshot | null {
  try {
    const raw = storage.getItem(key);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) return null;

    if (
      typeof parsed.attemptId !== 'string' ||
      typeof parsed.quizId !== 'string' ||
      typeof parsed.studentId !== 'string' ||
      typeof parsed.startedAtIso !== 'string' ||
      typeof parsed.serverClockOffsetMs !== 'number' ||
      typeof parsed.activeQuestionIndex !== 'number' ||
      typeof parsed.updatedAtIso !== 'string' ||
      !isStringArray(parsed.markedForReviewIds) ||
      !isStringArray(parsed.visitedQuestionIds) ||
      !isStringArray(parsed.pendingQuestionIds)
    ) {
      return null;
    }

    const answers = parseAnswersRecord(parsed.answersByQuestionId);
    const violations = parseViolationsArray(parsed.violations);
    if (!answers || !violations) return null;

    return {
      attemptId: parsed.attemptId,
      quizId: parsed.quizId,
      studentId: parsed.studentId,
      startedAtIso: parsed.startedAtIso,
      serverClockOffsetMs: parsed.serverClockOffsetMs,
      activeQuestionIndex: parsed.activeQuestionIndex,
      answersByQuestionId: answers,
      markedForReviewIds: parsed.markedForReviewIds,
      visitedQuestionIds: parsed.visitedQuestionIds,
      pendingQuestionIds: parsed.pendingQuestionIds,
      violations,
      updatedAtIso: parsed.updatedAtIso,
    };
  } catch {
    return null;
  }
}

export function clearAttemptSnapshotFromStorage(storage: StorageLike, key: string): void {
  try {
    storage.removeItem(key);
  } catch {
    // Ignore storage removal errors
  }
}

/**
 * Merges server-persisted answers with newer unsynced localStorage edits on refresh.
 */
export function mergeServerAndLocalAnswers(
  serverAnswers: readonly AnswersRow[],
  localSnapshot: AttemptSnapshot | null,
): Readonly<Record<string, StoredAnswerEntry>> {
  const merged: Record<string, StoredAnswerEntry> = {};

  for (const row of serverAnswers) {
    merged[row.question_id] = {
      selectedOptionIds: [...row.selected_option_ids],
      savedAt: row.saved_at,
    };
  }

  if (!localSnapshot) return merged;

  for (const [questionId, localEntry] of Object.entries(localSnapshot.answersByQuestionId)) {
    const existing = merged[questionId];
    if (!existing) {
      merged[questionId] = localEntry;
      continue;
    }
    const existingMs = Date.parse(existing.savedAt);
    const localMs = Date.parse(localEntry.savedAt);
    if (Number.isNaN(existingMs) || localMs >= existingMs) {
      merged[questionId] = localEntry;
    }
  }

  return merged;
}

// ---------------------------------------------------------------------------
// 30-Second Autosave Coordinator & Offline Queue
// ---------------------------------------------------------------------------

export type AutosaveStatus = 'idle' | 'saving' | 'saved' | 'offline_queued';

export interface AutosaveState {
  readonly status: AutosaveStatus;
  readonly pendingQuestionIds: readonly string[];
  readonly lastSyncedAtIso: string | null;
}

export interface AutosaveCoordinatorOptions {
  readonly attemptId: string;
  readonly storage: StorageLike;
  readonly storageKey: string;
  readonly intervalMs?: number;
  readonly nowIso?: () => string;
  readonly initialSnapshot?: AttemptSnapshot | null;
  readonly flushRemote: (
    answers: readonly {
      readonly questionId: string;
      readonly selectedOptionIds: readonly string[];
    }[],
  ) => Promise<void>;
  readonly onStateChange?: (state: AutosaveState) => void;
}

export interface AutosaveCoordinator {
  start(): void;
  stop(): void;
  enqueueAnswer(questionId: string, selectedOptionIds: readonly string[]): void;
  updateMetadata(partial: {
    readonly quizId: string;
    readonly studentId: string;
    readonly startedAtIso: string;
    readonly serverClockOffsetMs: number;
    readonly activeQuestionIndex: number;
    readonly markedForReviewIds: readonly string[];
    readonly visitedQuestionIds: readonly string[];
    readonly violations: readonly ViolationsRow[];
  }): void;
  flushNow(): Promise<boolean>;
  getState(): AutosaveState;
  getAnswersMap(): Readonly<Record<string, readonly string[]>>;
}

/**
 * Coordinates 30s periodic remote autosave with immediate localStorage backup and offline retry queue.
 */
export function createAutosaveCoordinator(
  options: AutosaveCoordinatorOptions,
): AutosaveCoordinator {
  const intervalMs = options.intervalMs ?? AUTOSAVE_INTERVAL_MS;
  const nowIso = options.nowIso ?? (() => new Date().toISOString());

  let answersByQuestionId: Record<string, StoredAnswerEntry> = {
    ...(options.initialSnapshot?.answersByQuestionId ?? {}),
  };
  const pendingSet = new Set<string>(options.initialSnapshot?.pendingQuestionIds ?? []);
  let metadata = {
    quizId: options.initialSnapshot?.quizId ?? '',
    studentId: options.initialSnapshot?.studentId ?? '',
    startedAtIso: options.initialSnapshot?.startedAtIso ?? nowIso(),
    serverClockOffsetMs: options.initialSnapshot?.serverClockOffsetMs ?? 0,
    activeQuestionIndex: options.initialSnapshot?.activeQuestionIndex ?? 0,
    markedForReviewIds: [...(options.initialSnapshot?.markedForReviewIds ?? [])],
    visitedQuestionIds: [...(options.initialSnapshot?.visitedQuestionIds ?? [])],
    violations: [...(options.initialSnapshot?.violations ?? [])],
  };

  let status: AutosaveStatus = pendingSet.size > 0 ? 'offline_queued' : 'idle';
  let lastSyncedAtIso: string | null = null;
  let timerHandle: ReturnType<typeof setInterval> | null = null;
  let activeFlush: Promise<boolean> | null = null;

  const snapshotState = (): AutosaveState => ({
    status,
    pendingQuestionIds: Array.from(pendingSet),
    lastSyncedAtIso,
  });

  const emitState = (): void => {
    options.onStateChange?.(snapshotState());
  };

  const persistSnapshot = (): void => {
    const snap: AttemptSnapshot = {
      attemptId: options.attemptId,
      quizId: metadata.quizId,
      studentId: metadata.studentId,
      startedAtIso: metadata.startedAtIso,
      serverClockOffsetMs: metadata.serverClockOffsetMs,
      activeQuestionIndex: metadata.activeQuestionIndex,
      answersByQuestionId,
      markedForReviewIds: metadata.markedForReviewIds,
      visitedQuestionIds: metadata.visitedQuestionIds,
      pendingQuestionIds: Array.from(pendingSet),
      violations: metadata.violations,
      updatedAtIso: nowIso(),
    };
    saveAttemptSnapshotToStorage(options.storage, options.storageKey, snap);
  };

  const flushNow = async (): Promise<boolean> => {
    if (activeFlush) return activeFlush;
    if (pendingSet.size === 0) {
      status = 'saved';
      emitState();
      return true;
    }

    const questionIdsToFlush = Array.from(pendingSet);
    const payload = questionIdsToFlush.map((questionId) => ({
      questionId,
      selectedOptionIds: [...(answersByQuestionId[questionId]?.selectedOptionIds ?? [])],
    }));

    status = 'saving';
    emitState();

    activeFlush = (async () => {
      try {
        await options.flushRemote(payload);
        for (const questionId of questionIdsToFlush) {
          // Keep dirty if the student edited this question again while the request was in flight
          const flushedEntry = payload.find((item) => item.questionId === questionId);
          const currentIds = answersByQuestionId[questionId]?.selectedOptionIds ?? [];
          const unchanged =
            flushedEntry &&
            flushedEntry.selectedOptionIds.length === currentIds.length &&
            flushedEntry.selectedOptionIds.every((id, idx) => id === currentIds[idx]);
          if (unchanged) {
            pendingSet.delete(questionId);
          }
        }
        lastSyncedAtIso = nowIso();
        status = pendingSet.size > 0 ? 'offline_queued' : 'saved';
        persistSnapshot();
        emitState();
        return pendingSet.size === 0;
      } catch {
        status = 'offline_queued';
        persistSnapshot();
        emitState();
        return false;
      } finally {
        activeFlush = null;
      }
    })();

    return activeFlush;
  };

  return {
    start(): void {
      if (timerHandle !== null) return;
      timerHandle = setInterval(() => {
        if (pendingSet.size > 0) {
          void flushNow();
        }
      }, intervalMs);
    },
    stop(): void {
      if (timerHandle !== null) {
        clearInterval(timerHandle);
        timerHandle = null;
      }
    },
    enqueueAnswer(questionId: string, selectedOptionIds: readonly string[]): void {
      answersByQuestionId = {
        ...answersByQuestionId,
        [questionId]: {
          selectedOptionIds: [...selectedOptionIds],
          savedAt: nowIso(),
        },
      };
      pendingSet.add(questionId);
      persistSnapshot();
      emitState();
    },
    updateMetadata(partial): void {
      metadata = {
        quizId: partial.quizId,
        studentId: partial.studentId,
        startedAtIso: partial.startedAtIso,
        serverClockOffsetMs: partial.serverClockOffsetMs,
        activeQuestionIndex: partial.activeQuestionIndex,
        markedForReviewIds: [...partial.markedForReviewIds],
        visitedQuestionIds: [...partial.visitedQuestionIds],
        violations: [...partial.violations],
      };
      persistSnapshot();
    },
    flushNow,
    getState: snapshotState,
    getAnswersMap(): Readonly<Record<string, readonly string[]>> {
      const result: Record<string, readonly string[]> = {};
      for (const [qId, entry] of Object.entries(answersByQuestionId)) {
        result[qId] = entry.selectedOptionIds;
      }
      return result;
    },
  };
}

// ---------------------------------------------------------------------------
// Idempotent Submit Guard
// ---------------------------------------------------------------------------

export interface SubmitGuard<T> {
  submit(): Promise<T>;
  isInFlight(): boolean;
  hasSettled(): boolean;
}

/**
 * Guarantees a submission executes at most once across concurrent or repeated triggers.
 * Only clears the in-flight lock if transport rejects before server confirmation.
 */
export function createSubmitGuard<T>(submitFn: () => Promise<T>): SubmitGuard<T> {
  let inFlight: Promise<T> | null = null;
  let settled = false;
  let settledValue: T | undefined;

  return {
    submit(): Promise<T> {
      if (settled && settledValue !== undefined) {
        return Promise.resolve(settledValue);
      }
      if (inFlight) {
        return inFlight;
      }

      const promise = submitFn()
        .then((result) => {
          settled = true;
          settledValue = result;
          inFlight = null;
          return result;
        })
        .catch((error: unknown) => {
          inFlight = null;
          throw error;
        });

      inFlight = promise;
      return promise;
    },
    isInFlight: () => inFlight !== null,
    hasSettled: () => settled,
  };
}

// ---------------------------------------------------------------------------
// Single-Tab Active-Attempt Lock (BroadcastChannel + localStorage lease)
// ---------------------------------------------------------------------------

export type TabLockState = 'idle' | 'owner' | 'locked_by_other_tab' | 'released';

export interface BroadcastChannelLike {
  postMessage(message: unknown): void;
  addEventListener(type: 'message', listener: (event: { readonly data: unknown }) => void): void;
  removeEventListener(type: 'message', listener: (event: { readonly data: unknown }) => void): void;
  close(): void;
}

interface TabLockMessage {
  readonly kind: 'claim' | 'takeover' | 'release' | 'heartbeat';
  readonly attemptId: string;
  readonly tabId: string;
  readonly issuedAtMs: number;
}

interface StoredLease {
  readonly tabId: string;
  readonly expiresAtMs: number;
}

export interface AttemptTabLockOptions {
  readonly attemptId: string;
  readonly tabId: string;
  readonly channel: BroadcastChannelLike | null;
  readonly storage: StorageLike;
  readonly now?: () => number;
  readonly ttlMs?: number;
  readonly onStateChange?: (state: TabLockState) => void;
}

export interface AttemptTabLock {
  acquire(): TabLockState;
  takeOver(): TabLockState;
  heartbeat(): void;
  release(): void;
  getState(): TabLockState;
  destroy(): void;
}

function parseLease(raw: string | null): StoredLease | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) return null;
    if (typeof parsed.tabId !== 'string' || typeof parsed.expiresAtMs !== 'number') {
      return null;
    }
    return { tabId: parsed.tabId, expiresAtMs: parsed.expiresAtMs };
  } catch {
    return null;
  }
}

function parseLockMessage(data: unknown): TabLockMessage | null {
  if (!isRecord(data)) return null;
  if (
    (data.kind !== 'claim' &&
      data.kind !== 'takeover' &&
      data.kind !== 'release' &&
      data.kind !== 'heartbeat') ||
    typeof data.attemptId !== 'string' ||
    typeof data.tabId !== 'string' ||
    typeof data.issuedAtMs !== 'number'
  ) {
    return null;
  }
  return {
    kind: data.kind,
    attemptId: data.attemptId,
    tabId: data.tabId,
    issuedAtMs: data.issuedAtMs,
  };
}

/**
 * Coordinates single-tab ownership for an active attempt across browser tabs.
 */
export function createAttemptTabLock(options: AttemptTabLockOptions): AttemptTabLock {
  const now = options.now ?? (() => Date.now());
  const ttlMs = options.ttlMs ?? TAB_LOCK_TTL_MS;
  const leaseKey = `ca:exam:lock:${options.attemptId}`;
  let state: TabLockState = 'idle';

  const setState = (next: TabLockState): TabLockState => {
    if (state !== next) {
      state = next;
      options.onStateChange?.(state);
    }
    return state;
  };

  const writeLease = (): void => {
    const lease: StoredLease = {
      tabId: options.tabId,
      expiresAtMs: now() + ttlMs,
    };
    try {
      options.storage.setItem(leaseKey, JSON.stringify(lease));
    } catch {
      // Ignore storage write errors
    }
  };

  const post = (kind: TabLockMessage['kind']): void => {
    const msg: TabLockMessage = {
      kind,
      attemptId: options.attemptId,
      tabId: options.tabId,
      issuedAtMs: now(),
    };
    options.channel?.postMessage(msg);
  };

  const onMessage = (event: { readonly data: unknown }): void => {
    const msg = parseLockMessage(event.data);
    if (!msg || msg.attemptId !== options.attemptId || msg.tabId === options.tabId) {
      return;
    }

    if (msg.kind === 'takeover' || (msg.kind === 'claim' && state !== 'owner')) {
      setState('locked_by_other_tab');
    } else if (msg.kind === 'release' && state === 'locked_by_other_tab') {
      // Another tab exited cleanly; this tab remains passive until user focuses or takes over
    }
  };

  options.channel?.addEventListener('message', onMessage);

  return {
    acquire(): TabLockState {
      const existing = parseLease(options.storage.getItem(leaseKey));
      if (existing && existing.tabId !== options.tabId && existing.expiresAtMs > now()) {
        return setState('locked_by_other_tab');
      }
      writeLease();
      post('claim');
      return setState('owner');
    },
    takeOver(): TabLockState {
      writeLease();
      post('takeover');
      return setState('owner');
    },
    heartbeat(): void {
      if (state !== 'owner') return;
      const existing = parseLease(options.storage.getItem(leaseKey));
      if (existing && existing.tabId !== options.tabId && existing.expiresAtMs > now()) {
        setState('locked_by_other_tab');
        return;
      }
      writeLease();
      post('heartbeat');
    },
    release(): void {
      if (state === 'owner') {
        const existing = parseLease(options.storage.getItem(leaseKey));
        if (existing && existing.tabId === options.tabId) {
          options.storage.removeItem(leaseKey);
        }
        post('release');
      }
      setState('released');
    },
    getState: () => state,
    destroy(): void {
      options.channel?.removeEventListener('message', onMessage);
      options.channel?.close();
    },
  };
}

// ---------------------------------------------------------------------------
// Proctoring & Answer-Leak Projection Guard
// ---------------------------------------------------------------------------

export function shouldTriggerAutoSubmitOnViolation(
  violationCount: number,
  maxViolations: number | null,
): boolean {
  if (maxViolations === null) return false;
  return violationCount >= maxViolations;
}

interface RawQuestionInput {
  readonly id: string;
  readonly body: string;
  readonly kind: QuestionKind;
  readonly marks: number;
  readonly position: number;
  readonly options: readonly {
    readonly id: string;
    readonly body: string;
    readonly position: number;
  }[];
}

/**
 * Strips any answer-key fields (such as `is_correct` or `explanation`) before rendering or storing active attempt state.
 */
export function sanitizeAttemptQuestions(
  questions: readonly RawQuestionInput[],
): readonly AttemptQuestionView[] {
  return questions.map((question) => ({
    id: question.id,
    body: question.body,
    kind: question.kind,
    marks: question.marks,
    position: question.position,
    options: question.options.map((option) => ({
      id: option.id,
      body: option.body,
      position: option.position,
    })),
  }));
}
