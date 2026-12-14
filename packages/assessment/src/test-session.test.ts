import { describe, expect, it, vi } from 'vitest';
import {
  saveTestAnswers,
  startTestSession,
  submitTestSession,
  type TestSessionRepository,
} from './test-session.js';

const now = new Date('2026-12-15T10:00:00Z');
function repository(): TestSessionRepository {
  return {
    getTest: vi.fn(async () => ({
      id: 'quiz',
      published: true,
      startsAt: new Date('2026-12-15T09:00:00Z'),
      endsAt: new Date('2026-12-15T11:00:00Z'),
      durationSeconds: 1800,
      maxAttempts: 2,
    })),
    hasActiveEnrollment: vi.fn(async () => true),
    startOrResume: vi.fn(async () => ({
      id: 'attempt',
      quizId: 'quiz',
      studentId: 'student',
      startedAt: now,
      status: 'in_progress' as const,
      attemptNumber: 1,
    })),
    getAttempt: vi.fn(async () => ({
      id: 'attempt',
      quizId: 'quiz',
      studentId: 'student',
      startedAt: now,
      status: 'in_progress' as const,
      attemptNumber: 1,
    })),
    listAllowedOptions: vi.fn(async () => [{ questionId: 'q1', optionIds: ['a', 'b'] }]),
    upsertAnswers: vi.fn(async () => undefined),
    markSubmitted: vi.fn(async () => undefined),
  };
}

describe('test sessions', () => {
  it('uses server time and the shorter duration deadline', async () => {
    const repo = repository();
    await expect(startTestSession(repo, 'student', 'quiz', now)).resolves.toMatchObject({
      serverTime: '2026-12-15T10:00:00.000Z',
      deadline: '2026-12-15T10:30:00.000Z',
    });
  });

  it('blocks unenrolled learners, late starts and the attempt limit', async () => {
    const repo = repository();
    repo.hasActiveEnrollment = vi.fn(async () => false);
    await expect(startTestSession(repo, 'student', 'quiz', now)).rejects.toThrow('not-enrolled');
    repo.hasActiveEnrollment = vi.fn(async () => true);
    repo.startOrResume = vi.fn(async () => null);
    await expect(startTestSession(repo, 'student', 'quiz', now)).rejects.toThrow('attempt-limit');
    await expect(
      startTestSession(repo, 'student', 'quiz', new Date('2026-12-15T11:00:00Z')),
    ).rejects.toThrow('test-closed');
  });

  it('rejects forged options and late autosaves before storage', async () => {
    const repo = repository();
    await expect(
      saveTestAnswers(
        repo,
        'student',
        'attempt',
        [{ questionId: 'q1', selectedOptionIds: ['x'] }],
        now,
      ),
    ).rejects.toThrow('invalid-answer');
    await expect(
      saveTestAnswers(
        repo,
        'student',
        'attempt',
        [{ questionId: 'q1', selectedOptionIds: ['a'] }],
        new Date('2026-12-15T10:30:00Z'),
      ),
    ).rejects.toThrow('test-closed');
    expect(repo.upsertAnswers).not.toHaveBeenCalled();
  });

  it('blocks answer writes after enrolment is revoked', async () => {
    const repo = repository();
    repo.hasActiveEnrollment = vi.fn(async () => false);
    await expect(
      saveTestAnswers(
        repo,
        'student',
        'attempt',
        [{ questionId: 'q1', selectedOptionIds: ['a'] }],
        now,
      ),
    ).rejects.toThrow('not-enrolled');
    expect(repo.upsertAnswers).not.toHaveBeenCalled();
  });

  it('submits once and leaves grading to the worker', async () => {
    const repo = repository();
    await expect(submitTestSession(repo, 'student', 'attempt', now)).resolves.toBe('submitted');
    expect(repo.markSubmitted).toHaveBeenCalledOnce();
    repo.getAttempt = vi.fn(async () => ({
      id: 'attempt',
      quizId: 'quiz',
      studentId: 'student',
      startedAt: now,
      status: 'submitted',
      attemptNumber: 1,
    }));
    await expect(submitTestSession(repo, 'student', 'attempt', now)).resolves.toBe(
      'already-submitted',
    );
    expect(repo.markSubmitted).toHaveBeenCalledOnce();
  });
});
