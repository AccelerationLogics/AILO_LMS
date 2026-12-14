import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import {
  AUTOSAVE_INTERVAL_MS,
  buildAttemptStorageKey,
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
  sanitizeAttemptQuestions,
  saveAttemptSnapshotToStorage,
  shouldTriggerAutoSubmitOnViolation,
  transitionAttemptStatus,
  type AttemptSnapshot,
  type BroadcastChannelLike,
  type StorageLike,
} from '../attempt-engine';

class MemoryStorage implements StorageLike {
  private readonly store = new Map<string, string>();

  getItem(key: string): string | null {
    return this.store.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    this.store.set(key, value);
  }

  removeItem(key: string): void {
    this.store.delete(key);
  }
}

class InMemoryBroadcastHub {
  private readonly channels = new Set<InMemoryBroadcastChannel>();

  register(channel: InMemoryBroadcastChannel): void {
    this.channels.add(channel);
  }

  unregister(channel: InMemoryBroadcastChannel): void {
    this.channels.delete(channel);
  }

  dispatch(sender: InMemoryBroadcastChannel, data: unknown): void {
    for (const channel of this.channels) {
      if (channel !== sender && channel.name === sender.name) {
        channel.emit(data);
      }
    }
  }
}

class InMemoryBroadcastChannel implements BroadcastChannelLike {
  readonly name: string;
  private readonly hub: InMemoryBroadcastHub;
  private readonly listeners = new Set<(event: { readonly data: unknown }) => void>();

  constructor(name: string, hub: InMemoryBroadcastHub) {
    this.name = name;
    this.hub = hub;
    this.hub.register(this);
  }

  postMessage(message: unknown): void {
    this.hub.dispatch(this, message);
  }

  addEventListener(_type: 'message', listener: (event: { readonly data: unknown }) => void): void {
    this.listeners.add(listener);
  }

  removeEventListener(
    _type: 'message',
    listener: (event: { readonly data: unknown }) => void,
  ): void {
    this.listeners.delete(listener);
  }

  emit(data: unknown): void {
    for (const listener of this.listeners) {
      listener({ data });
    }
  }

  close(): void {
    this.listeners.clear();
    this.hub.unregister(this);
  }
}

describe('attempt state machine', () => {
  it('transitions along valid lifecycle not_started -> in_progress -> submitted -> graded', () => {
    expect(transitionAttemptStatus('not_started', 'START')).toEqual({
      ok: true,
      nextStatus: 'in_progress',
    });
    expect(transitionAttemptStatus('in_progress', 'SUBMIT')).toEqual({
      ok: true,
      nextStatus: 'submitted',
    });
    expect(transitionAttemptStatus('submitted', 'GRADE')).toEqual({
      ok: true,
      nextStatus: 'graded',
    });
  });

  it('rejects invalid transitions such as submitting before start or restarting after submit', () => {
    const submitBeforeStart = transitionAttemptStatus('not_started', 'SUBMIT');
    expect(submitBeforeStart.ok).toBe(false);

    const restartSubmitted = transitionAttemptStatus('submitted', 'START');
    expect(restartSubmitted.ok).toBe(false);

    const resubmitGraded = transitionAttemptStatus('graded', 'SUBMIT');
    expect(resubmitGraded.ok).toBe(false);
  });

  it('derives accurate question palette states', () => {
    expect(
      deriveQuestionPaletteState({
        questionId: 'q1',
        answersByQuestionId: {},
        markedForReviewIds: [],
        visitedQuestionIds: [],
      }),
    ).toBe('unvisited');

    expect(
      deriveQuestionPaletteState({
        questionId: 'q1',
        answersByQuestionId: {},
        markedForReviewIds: [],
        visitedQuestionIds: ['q1'],
      }),
    ).toBe('visited_unanswered');

    expect(
      deriveQuestionPaletteState({
        questionId: 'q1',
        answersByQuestionId: { q1: ['opt-a'] },
        markedForReviewIds: [],
        visitedQuestionIds: ['q1'],
      }),
    ).toBe('answered');

    expect(
      deriveQuestionPaletteState({
        questionId: 'q1',
        answersByQuestionId: {},
        markedForReviewIds: ['q1'],
        visitedQuestionIds: ['q1'],
      }),
    ).toBe('marked_for_review');

    expect(
      deriveQuestionPaletteState({
        questionId: 'q1',
        answersByQuestionId: { q1: ['opt-a'] },
        markedForReviewIds: ['q1'],
        visitedQuestionIds: ['q1'],
      }),
    ).toBe('answered_marked');
  });
});

describe('server-clock remaining time calculation', () => {
  it('compensates for positive and negative client clock drift', () => {
    const serverTimeIso = '2026-12-14T10:00:00.000Z';
    const skewedFastClientNowMs = Date.parse('2026-12-14T10:05:00.000Z'); // +5 min fast
    const offsetMs = computeServerClockOffsetMs(serverTimeIso, skewedFastClientNowMs);

    expect(offsetMs).toBe(-5 * 60 * 1000);
    expect(getSynchronizedNowMs(skewedFastClientNowMs, offsetMs)).toBe(Date.parse(serverTimeIso));

    const remaining = computeRemainingSeconds({
      startedAtIso: '2026-12-14T09:50:00.000Z',
      durationSeconds: 3600,
      endsAtIso: null,
      synchronizedNowMs: getSynchronizedNowMs(skewedFastClientNowMs, offsetMs),
    });
    // Server time is 10:00, started at 09:50, duration 60m -> 50m (3000s) left despite fast local clock
    expect(remaining).toBe(3000);
  });

  it('clamps remaining time to scheduled quiz ends_at when earlier than attempt duration', () => {
    const remaining = computeRemainingSeconds({
      startedAtIso: '2026-12-14T11:50:00.000Z',
      durationSeconds: 3600, // would run until 12:50
      endsAtIso: '2026-12-14T12:00:00.000Z', // exam window closes at 12:00
      synchronizedNowMs: Date.parse('2026-12-14T11:55:00.000Z'),
    });

    expect(remaining).toBe(300);
  });

  it('clamps expired attempts to zero and returns null for untimed unscheduled quizzes', () => {
    expect(
      computeRemainingSeconds({
        startedAtIso: '2026-12-14T09:00:00.000Z',
        durationSeconds: 1800,
        endsAtIso: null,
        synchronizedNowMs: Date.parse('2026-12-14T09:45:00.000Z'),
      }),
    ).toBe(0);

    expect(
      computeRemainingSeconds({
        startedAtIso: '2026-12-14T09:00:00.000Z',
        durationSeconds: null,
        endsAtIso: null,
        synchronizedNowMs: Date.parse('2026-12-14T09:45:00.000Z'),
      }),
    ).toBeNull();
  });

  it('formats countdowns and derives urgency levels cleanly', () => {
    expect(formatCountdown(3665)).toBe('01:01:05');
    expect(formatCountdown(75)).toBe('01:15');
    expect(formatCountdown(-5)).toBe('00:00');
    expect(getTimerUrgency(600, 1000)).toBe('normal');
    expect(getTimerUrgency(200, 1000)).toBe('warning');
    expect(getTimerUrgency(90, 1000)).toBe('critical');
  });
});

describe('30s autosave, offline queue, and localStorage refresh restore', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('persists snapshots immediately and restores mid-test answers, review flags, and violations on refresh', () => {
    const storage = new MemoryStorage();
    const key = buildAttemptStorageKey('student-1', 'quiz-1', 'attempt-1');

    const snapshot: AttemptSnapshot = {
      attemptId: 'attempt-1',
      quizId: 'quiz-1',
      studentId: 'student-1',
      startedAtIso: '2026-12-14T10:00:00.000Z',
      serverClockOffsetMs: -2500,
      activeQuestionIndex: 2,
      answersByQuestionId: {
        q1: { selectedOptionIds: ['opt-1'], savedAt: '2026-12-14T10:01:00.000Z' },
        q2: { selectedOptionIds: ['opt-3', 'opt-4'], savedAt: '2026-12-14T10:04:00.000Z' },
      },
      markedForReviewIds: ['q2'],
      visitedQuestionIds: ['q1', 'q2', 'q3'],
      pendingQuestionIds: ['q2'],
      violations: [
        {
          id: 'v-1',
          attempt_id: 'attempt-1',
          event_type: 'tab_switch',
          occurred_at: '2026-12-14T10:02:00.000Z',
        },
      ],
      updatedAtIso: '2026-12-14T10:04:00.000Z',
    };

    saveAttemptSnapshotToStorage(storage, key, snapshot);
    const restored = restoreAttemptSnapshotFromStorage(storage, key);
    expect(restored).toEqual(snapshot);

    // Server had stale q2 answer saved at 10:02; local snapshot has newer 10:04 unsynced edit
    const merged = mergeServerAndLocalAnswers(
      [
        {
          attempt_id: 'attempt-1',
          question_id: 'q1',
          selected_option_ids: ['opt-1'],
          saved_at: '2026-12-14T10:01:00.000Z',
        },
        {
          attempt_id: 'attempt-1',
          question_id: 'q2',
          selected_option_ids: ['opt-3'],
          saved_at: '2026-12-14T10:02:00.000Z',
        },
      ],
      restored,
    );

    expect(merged.q2?.selectedOptionIds).toEqual(['opt-3', 'opt-4']);
  });

  it('flushes dirty answers every 30s and preserves offline queue on network drop until reconnect', async () => {
    const storage = new MemoryStorage();
    const key = buildAttemptStorageKey('student-1', 'quiz-1', 'attempt-1');
    let online = false;
    const flushRemote = vi.fn(async () => {
      if (!online) {
        throw new Error('Network offline');
      }
    });

    const coordinator = createAutosaveCoordinator({
      attemptId: 'attempt-1',
      storage,
      storageKey: key,
      intervalMs: AUTOSAVE_INTERVAL_MS,
      flushRemote,
      nowIso: () => '2026-12-14T10:01:00.000Z',
    });

    coordinator.start();
    coordinator.enqueueAnswer('q1', ['opt-1']);

    // Advance 30s while offline -> attempts flush, fails, preserves queue in localStorage
    await vi.advanceTimersByTimeAsync(AUTOSAVE_INTERVAL_MS);
    expect(flushRemote).toHaveBeenCalledTimes(1);
    expect(coordinator.getState().status).toBe('offline_queued');
    expect(coordinator.getState().pendingQuestionIds).toEqual(['q1']);
    const persistedDuringOutage = restoreAttemptSnapshotFromStorage(storage, key);
    expect(persistedDuringOutage?.pendingQuestionIds).toEqual(['q1']);

    // Connection returns -> reconnect flush clears the offline queue
    online = true;
    await coordinator.flushNow();
    expect(flushRemote).toHaveBeenCalledTimes(2);
    expect(coordinator.getState().status).toBe('saved');
    expect(coordinator.getState().pendingQuestionIds).toEqual([]);

    coordinator.stop();
  });
});

describe('idempotent submit guard', () => {
  it('prevents duplicate submissions across concurrent triggers and repeated clicks', async () => {
    let resolveSubmit!: (value: { attemptId: string; status: 'submitted' }) => void;
    const submitFn = vi.fn(
      () =>
        new Promise<{ attemptId: string; status: 'submitted' }>((resolve) => {
          resolveSubmit = resolve;
        }),
    );

    const guard = createSubmitGuard(submitFn);

    const first = guard.submit();
    const second = guard.submit();
    expect(guard.isInFlight()).toBe(true);
    expect(submitFn).toHaveBeenCalledTimes(1);

    resolveSubmit({ attemptId: 'attempt-1', status: 'submitted' });
    const [res1, res2] = await Promise.all([first, second]);
    expect(res1).toEqual({ attemptId: 'attempt-1', status: 'submitted' });
    expect(res2).toEqual({ attemptId: 'attempt-1', status: 'submitted' });
    expect(guard.hasSettled()).toBe(true);

    // Calling submit again after settled returns cached result without calling submitFn
    const third = await guard.submit();
    expect(third).toEqual({ attemptId: 'attempt-1', status: 'submitted' });
    expect(submitFn).toHaveBeenCalledTimes(1);
  });

  it('allows manual retry only if transport fails before confirmation', async () => {
    const submitFn = vi
      .fn<() => Promise<{ ok: boolean }>>()
      .mockRejectedValueOnce(new Error('Connection reset'))
      .mockResolvedValueOnce({ ok: true });

    const guard = createSubmitGuard(submitFn);

    await expect(guard.submit()).rejects.toThrow('Connection reset');
    expect(guard.hasSettled()).toBe(false);
    expect(guard.isInFlight()).toBe(false);

    const retryResult = await guard.submit();
    expect(retryResult).toEqual({ ok: true });
    expect(submitFn).toHaveBeenCalledTimes(2);
    expect(guard.hasSettled()).toBe(true);
  });
});

describe('BroadcastChannel single-tab active-attempt lock', () => {
  it('locks a second tab and supports explicit takeover without dual ownership', () => {
    const hub = new InMemoryBroadcastHub();
    const storage = new MemoryStorage();
    let clock = 1_000_000;

    const tab1 = createAttemptTabLock({
      attemptId: 'attempt-99',
      tabId: 'tab-1',
      channel: new InMemoryBroadcastChannel('ca-exam-attempt-lock', hub),
      storage,
      now: () => clock,
    });

    expect(tab1.acquire()).toBe('owner');
    expect(tab1.getState()).toBe('owner');

    clock += 1000;
    const tab2 = createAttemptTabLock({
      attemptId: 'attempt-99',
      tabId: 'tab-2',
      channel: new InMemoryBroadcastChannel('ca-exam-attempt-lock', hub),
      storage,
      now: () => clock,
    });

    expect(tab2.acquire()).toBe('locked_by_other_tab');
    expect(tab2.getState()).toBe('locked_by_other_tab');
    expect(tab1.getState()).toBe('owner');

    // Tab 2 explicitly takes control -> Tab 1 loses ownership cleanly
    tab2.takeOver();
    expect(tab2.getState()).toBe('owner');
    expect(tab1.getState()).toBe('locked_by_other_tab');

    tab2.release();
    expect(tab2.getState()).toBe('released');

    tab1.destroy();
    tab2.destroy();
  });
});

describe('proctoring & no-answer-leak guards', () => {
  it('triggers auto-submit when violations reach max_violations', () => {
    expect(shouldTriggerAutoSubmitOnViolation(2, 3)).toBe(false);
    expect(shouldTriggerAutoSubmitOnViolation(3, 3)).toBe(true);
    expect(shouldTriggerAutoSubmitOnViolation(5, null)).toBe(false);
  });

  it('strips is_correct and explanation from active attempt question payloads', () => {
    const rawQuestions = [
      {
        id: 'q1',
        body: 'Which AS governs Depreciation?',
        kind: 'single' as const,
        marks: 2,
        position: 1,
        explanation: 'AS 10 covers Property, Plant and Equipment.',
        options: [
          { id: 'o1', body: 'AS 2', position: 1, is_correct: false },
          { id: 'o2', body: 'AS 10', position: 2, is_correct: true },
        ],
      },
    ];

    const safe = sanitizeAttemptQuestions(rawQuestions);
    expect(safe).toEqual([
      {
        id: 'q1',
        body: 'Which AS governs Depreciation?',
        kind: 'single',
        marks: 2,
        position: 1,
        options: [
          { id: 'o1', body: 'AS 2', position: 1 },
          { id: 'o2', body: 'AS 10', position: 2 },
        ],
      },
    ]);
    expect('explanation' in safe[0]!).toBe(false);
    expect('is_correct' in safe[0]!.options[1]!).toBe(false);
  });
});
