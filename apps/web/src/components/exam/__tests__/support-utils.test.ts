import { describe, expect, it } from 'vitest';
import {
  MEET_EARLY_ACCESS_MS,
  canUnlockAnswerReview,
  getLiveClassAccessState,
  rankLeaderboardEntries,
  validateAssignmentFile,
} from '../support-utils';

describe('live class Meet link window visibility', () => {
  const startsAtIso = '2026-12-14T14:00:00.000Z';
  const endsAtIso = '2026-12-14T15:30:00.000Z';
  const meetUrl = 'https://meet.google.com/ca-inter-tax';

  it('hides Meet URL for unenrolled students even during the live window', () => {
    const state = getLiveClassAccessState({
      isEnrolled: false,
      startsAtIso,
      endsAtIso,
      meetUrl,
      nowMs: Date.parse('2026-12-14T14:10:00.000Z'),
    });

    expect(state.status).toBe('not_enrolled');
    expect(state.canJoin).toBe(false);
    expect(state.visibleMeetUrl).toBeNull();
  });

  it('keeps Meet URL locked before the 15-minute pre-start window', () => {
    const nowMs = Date.parse(startsAtIso) - MEET_EARLY_ACCESS_MS - 1000;
    const state = getLiveClassAccessState({
      isEnrolled: true,
      startsAtIso,
      endsAtIso,
      meetUrl,
      nowMs,
    });

    expect(state.status).toBe('upcoming_locked');
    expect(state.canJoin).toBe(false);
    expect(state.visibleMeetUrl).toBeNull();
    expect(state.minutesUntilOpen).toBe(1);
  });

  it('reveals Meet URL exactly 15 minutes before start through class end', () => {
    const openBoundary = getLiveClassAccessState({
      isEnrolled: true,
      startsAtIso,
      endsAtIso,
      meetUrl,
      nowMs: Date.parse(startsAtIso) - MEET_EARLY_ACCESS_MS,
    });
    expect(openBoundary.status).toBe('live_open');
    expect(openBoundary.canJoin).toBe(true);
    expect(openBoundary.visibleMeetUrl).toBe(meetUrl);

    const endBoundary = getLiveClassAccessState({
      isEnrolled: true,
      startsAtIso,
      endsAtIso,
      meetUrl,
      nowMs: Date.parse(endsAtIso),
    });
    expect(endBoundary.status).toBe('live_open');
    expect(endBoundary.canJoin).toBe(true);
    expect(endBoundary.visibleMeetUrl).toBe(meetUrl);
  });

  it('hides Meet URL once class has ended', () => {
    const state = getLiveClassAccessState({
      isEnrolled: true,
      startsAtIso,
      endsAtIso,
      meetUrl,
      nowMs: Date.parse(endsAtIso) + 1,
    });

    expect(state.status).toBe('ended');
    expect(state.canJoin).toBe(false);
    expect(state.visibleMeetUrl).toBeNull();
  });
});

describe('leaderboard tie ranking & post-close answer review gating', () => {
  it('assigns identical ranks to ties and skips subsequent ranks cleanly', () => {
    const ranked = rankLeaderboardEntries([
      { studentId: 's1', studentName: 'Aarav', score: 92, attemptDurationSeconds: 1800 },
      { studentId: 's2', studentName: 'Diya', score: 88, attemptDurationSeconds: 1700 },
      { studentId: 's3', studentName: 'Rohan', score: 88, attemptDurationSeconds: 1900 },
      { studentId: 's4', studentName: 'Meera', score: 80, attemptDurationSeconds: 1500 },
    ]);

    expect(ranked.map((r) => [r.studentName, r.rank])).toEqual([
      ['Aarav', 1],
      ['Diya', 2],
      ['Rohan', 2],
      ['Meera', 4],
    ]);
  });

  it('unlocks explanations only when show_answers_after_close is true and exam is closed', () => {
    const openEnd = '2026-12-14T16:00:00.000Z';
    const nowBeforeClose = Date.parse('2026-12-14T15:00:00.000Z');
    const nowAfterClose = Date.parse('2026-12-14T16:05:00.000Z');

    expect(
      canUnlockAnswerReview({
        showAnswersAfterClose: true,
        attemptStatus: 'graded',
        quizEndsAtIso: openEnd,
        nowMs: nowBeforeClose,
      }),
    ).toEqual({ unlocked: false, lockReason: 'quiz_still_open' });

    expect(
      canUnlockAnswerReview({
        showAnswersAfterClose: false,
        attemptStatus: 'graded',
        quizEndsAtIso: openEnd,
        nowMs: nowAfterClose,
      }),
    ).toEqual({ unlocked: false, lockReason: 'answers_hidden' });

    expect(
      canUnlockAnswerReview({
        showAnswersAfterClose: true,
        attemptStatus: 'graded',
        quizEndsAtIso: openEnd,
        nowMs: nowAfterClose,
      }),
    ).toEqual({ unlocked: true, lockReason: null });
  });
});

describe('descriptive assignment upload validation', () => {
  it('accepts PDF and raster image sheets up to 15 MB and rejects unsafe formats', () => {
    expect(validateAssignmentFile({ type: 'application/pdf', size: 2_000_000 })).toEqual({
      valid: true,
      fileKind: 'pdf',
    });
    expect(validateAssignmentFile({ type: 'image/jpeg', size: 1_500_000 })).toEqual({
      valid: true,
      fileKind: 'image',
    });

    const invalidType = validateAssignmentFile({ type: 'text/html', size: 1024 });
    expect(invalidType.valid).toBe(false);

    const tooLarge = validateAssignmentFile({ type: 'application/pdf', size: 20 * 1024 * 1024 });
    expect(tooLarge.valid).toBe(false);
  });
});
