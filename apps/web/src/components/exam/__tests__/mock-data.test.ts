import { describe, expect, it } from 'vitest';
import {
  ATTEMPT_IDS,
  QUIZ_IDS,
  getAttemptResultPayload,
  getMockLiveClasses,
  startOrResumeMockAttempt,
  submitAndGradeMockAttempt,
} from '../mock-data';

describe('mock data no-answer-leak and live-class security invariants', () => {
  it('never leaks isCorrect, is_correct, or explanation inside active attempt payload', () => {
    const active = startOrResumeMockAttempt(QUIZ_IDS.INTER_ACC_MOCK);
    expect(active).not.toBeNull();

    const json = JSON.stringify(active);
    expect(json).not.toContain('isCorrect');
    expect(json).not.toContain('is_correct');
    expect(json).not.toContain('explanation');
    expect(active?.questions.length).toBeGreaterThan(0);
    expect(active?.questions[0]?.options.length).toBeGreaterThan(0);
  });

  it('unlocks review explanations for closed quiz and withholds them while scheduled quiz is still open', () => {
    const closedResult = getAttemptResultPayload(
      QUIZ_IDS.FOUNDATION_LAW_QUIZ,
      ATTEMPT_IDS.LAW_COMPLETED,
    );
    expect(closedResult).not.toBeNull();
    expect(closedResult?.answersUnlocked).toBe(true);
    expect(closedResult?.reviewItems?.length).toBe(4);
    expect(closedResult?.breakdown.negativeDeducted).toBe(1);
    expect(closedResult?.result.score).toBe(9);

    const openMock = startOrResumeMockAttempt(QUIZ_IDS.INTER_TAX_SCHEDULED);
    expect(openMock).not.toBeNull();
    const submittedOpenResult = submitAndGradeMockAttempt({
      attemptId: openMock!.attempt.id,
      quizId: QUIZ_IDS.INTER_TAX_SCHEDULED,
      finalAnswers: { 'q-tax-01': ['q-tax-01-b'] },
      violations: [],
      reason: 'manual',
    });
    expect(submittedOpenResult?.answersUnlocked).toBe(false);
    expect(submittedOpenResult?.lockReason).toBe('quiz_still_open');
    expect(submittedOpenResult?.reviewItems).toBeNull();
  });

  it('exposes Google Meet URL only on enrolled classes within the active 15m-before window', () => {
    const anchor = Date.parse('2026-12-14T10:00:00.000Z');
    const classes = getMockLiveClasses(anchor);

    const enrolledOpen = classes.find((c) => c.id === 'lc-1');
    const enrolledFuture = classes.find((c) => c.id === 'lc-2');
    const unenrolledLive = classes.find((c) => c.id === 'lc-3');
    const ended = classes.find((c) => c.id === 'lc-4');

    expect(enrolledOpen?.meetUrl).toMatch(/^https:\/\/meet\.google\.com\//);
    expect(enrolledFuture?.meetUrl).toBeNull();
    expect(unenrolledLive?.meetUrl).toBeNull();
    expect(ended?.meetUrl).toBeNull();
  });
});
