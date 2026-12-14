import type { LeaderboardRowView, StoredAttemptStatus } from './contracts';

export const MEET_EARLY_ACCESS_MS = 15 * 60 * 1000;
export const MAX_ASSIGNMENT_FILE_BYTES = 15 * 1024 * 1024;
export const ALLOWED_ASSIGNMENT_MIME_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
] as const;

// ---------------------------------------------------------------------------
// Live Class Meet Link Window Visibility (Enrolled + [starts_at - 15m, ends_at])
// ---------------------------------------------------------------------------

export type LiveClassAccessStatus = 'not_enrolled' | 'upcoming_locked' | 'live_open' | 'ended';

export interface LiveClassAccessInput {
  readonly isEnrolled: boolean;
  readonly startsAtIso: string;
  readonly endsAtIso: string;
  readonly meetUrl: string;
  readonly nowMs: number;
}

export interface LiveClassAccessState {
  readonly status: LiveClassAccessStatus;
  readonly canJoin: boolean;
  readonly visibleMeetUrl: string | null;
  readonly opensAtIso: string;
  readonly minutesUntilOpen: number | null;
}

/**
 * Enforces the C5 / RLS Meet URL rule:
 * only enrolled students inside `[starts_at - 15 minutes, ends_at]` receive the active Meet URL.
 */
export function getLiveClassAccessState({
  isEnrolled,
  startsAtIso,
  endsAtIso,
  meetUrl,
  nowMs,
}: LiveClassAccessInput): LiveClassAccessState {
  const startsAtMs = Date.parse(startsAtIso);
  const endsAtMs = Date.parse(endsAtIso);
  const opensAtMs = startsAtMs - MEET_EARLY_ACCESS_MS;
  const opensAtIso = Number.isNaN(opensAtMs) ? startsAtIso : new Date(opensAtMs).toISOString();

  if (!isEnrolled) {
    return {
      status: 'not_enrolled',
      canJoin: false,
      visibleMeetUrl: null,
      opensAtIso,
      minutesUntilOpen: null,
    };
  }

  if (Number.isNaN(startsAtMs) || Number.isNaN(endsAtMs)) {
    return {
      status: 'upcoming_locked',
      canJoin: false,
      visibleMeetUrl: null,
      opensAtIso,
      minutesUntilOpen: null,
    };
  }

  if (nowMs < opensAtMs) {
    const minutesUntilOpen = Math.max(1, Math.ceil((opensAtMs - nowMs) / 60_000));
    return {
      status: 'upcoming_locked',
      canJoin: false,
      visibleMeetUrl: null,
      opensAtIso,
      minutesUntilOpen,
    };
  }

  if (nowMs > endsAtMs) {
    return {
      status: 'ended',
      canJoin: false,
      visibleMeetUrl: null,
      opensAtIso,
      minutesUntilOpen: null,
    };
  }

  return {
    status: 'live_open',
    canJoin: true,
    visibleMeetUrl: meetUrl,
    opensAtIso,
    minutesUntilOpen: 0,
  };
}

// ---------------------------------------------------------------------------
// Leaderboard Tie-Aware Ranking
// ---------------------------------------------------------------------------

export interface UnrankedLeaderboardEntry {
  readonly studentId: string;
  readonly studentName: string;
  readonly score: number;
  readonly attemptDurationSeconds: number;
}

/**
 * Sorts scores descending (breaking display order ties by faster completion time)
 * while assigning identical competition ranks (1, 2, 2, 4) to tied scores.
 */
export function rankLeaderboardEntries(
  entries: readonly UnrankedLeaderboardEntry[],
  options?: {
    readonly quizId?: string;
    readonly maxScore?: number;
    readonly currentStudentId?: string;
  },
): readonly LeaderboardRowView[] {
  const sorted = [...entries].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (a.attemptDurationSeconds !== b.attemptDurationSeconds) {
      return a.attemptDurationSeconds - b.attemptDurationSeconds;
    }
    return a.studentName.localeCompare(b.studentName);
  });

  let previousScore: number | null = null;
  let currentRank = 0;

  return sorted.map((entry, index) => {
    if (previousScore === null || entry.score !== previousScore) {
      currentRank = index + 1;
      previousScore = entry.score;
    }

    return {
      quiz_id: options?.quizId ?? '',
      student_id: entry.studentId,
      studentName: entry.studentName,
      rank: currentRank,
      score: entry.score,
      attemptDurationSeconds: entry.attemptDurationSeconds,
      maxScore: options?.maxScore ?? 100,
      isCurrentStudent: entry.studentId === options?.currentStudentId,
    };
  });
}

// ---------------------------------------------------------------------------
// Post-Close Answer Key & Explanation Gate
// ---------------------------------------------------------------------------

export interface AnswerReviewGateInput {
  readonly showAnswersAfterClose: boolean;
  readonly attemptStatus: StoredAttemptStatus;
  readonly quizEndsAtIso: string | null;
  readonly nowMs: number;
}

export interface AnswerReviewGateResult {
  readonly unlocked: boolean;
  readonly lockReason: 'answers_hidden' | 'quiz_still_open' | null;
}

/**
 * Ensures answer keys and explanations are shown ONLY when `show_answers_after_close` is enabled
 * AND both the student's attempt is completed and any scheduled quiz window has closed.
 */
export function canUnlockAnswerReview({
  showAnswersAfterClose,
  attemptStatus,
  quizEndsAtIso,
  nowMs,
}: AnswerReviewGateInput): AnswerReviewGateResult {
  if (!showAnswersAfterClose) {
    return { unlocked: false, lockReason: 'answers_hidden' };
  }

  if (attemptStatus === 'in_progress') {
    return { unlocked: false, lockReason: 'quiz_still_open' };
  }

  if (quizEndsAtIso !== null) {
    const endsMs = Date.parse(quizEndsAtIso);
    if (!Number.isNaN(endsMs) && nowMs < endsMs) {
      return { unlocked: false, lockReason: 'quiz_still_open' };
    }
  }

  return { unlocked: true, lockReason: null };
}

// ---------------------------------------------------------------------------
// Descriptive Assignment Upload Validation & Schedule Formatting
// ---------------------------------------------------------------------------

export type FileValidationResult =
  | { readonly valid: true; readonly fileKind: 'pdf' | 'image' }
  | { readonly valid: false; readonly reason: 'invalid_type' | 'too_large' };

export function validateAssignmentFile(file: {
  readonly type: string;
  readonly size: number;
}): FileValidationResult {
  if (
    !ALLOWED_ASSIGNMENT_MIME_TYPES.includes(
      file.type as (typeof ALLOWED_ASSIGNMENT_MIME_TYPES)[number],
    )
  ) {
    return { valid: false, reason: 'invalid_type' };
  }

  if (file.size <= 0 || file.size > MAX_ASSIGNMENT_FILE_BYTES) {
    return { valid: false, reason: 'too_large' };
  }

  return {
    valid: true,
    fileKind: file.type === 'application/pdf' ? 'pdf' : 'image',
  };
}

export type AssessmentScheduleState = 'upcoming' | 'open' | 'closing_soon' | 'closed';

const DAY_MS = 24 * 60 * 60 * 1000;

export function getAssessmentScheduleState(
  startsAtIso: string | null,
  endsAtIso: string | null,
  nowMs: number,
): AssessmentScheduleState {
  if (startsAtIso) {
    const startsMs = Date.parse(startsAtIso);
    if (!Number.isNaN(startsMs) && nowMs < startsMs) {
      return 'upcoming';
    }
  }

  if (endsAtIso) {
    const endsMs = Date.parse(endsAtIso);
    if (!Number.isNaN(endsMs)) {
      if (nowMs >= endsMs) return 'closed';
      if (endsMs - nowMs <= DAY_MS) return 'closing_soon';
    }
  }

  return 'open';
}

export function formatUtcDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export function formatMinutesLabel(seconds: number | null): string {
  if (seconds === null) return 'Untimed';
  const mins = Math.round(seconds / 60);
  return `${mins} min`;
}
