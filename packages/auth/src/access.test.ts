import { describe, expect, it } from 'vitest';
import { checkAccess, type AccessRepository, type Enrollment } from './access.js';

const now = new Date('2026-12-14T00:00:00Z');
const active: Enrollment = { validUntil: new Date('2026-12-15T00:00:00Z'), revokedAt: null };

function repository(overrides: Partial<AccessRepository> = {}): AccessRepository {
  return {
    getActor: async (id) => ({ role: id === 'faculty' ? 'faculty' : 'student', blocked: false }),
    getCourse: async () => ({ published: true }),
    getBatch: async () => ({ published: false }),
    getLesson: async () => ({ courseId: 'stored-course', published: true, isPreview: false }),
    getQuiz: async () => ({ courseId: 'stored-course', published: true }),
    listCourseEntitlements: async (id, courseId) =>
      id === 'student' && courseId === 'stored-course' ? [active] : [],
    listBatchEnrollments: async () => [],
    teachesCourse: async (id, courseId) => id === 'faculty' && courseId === 'stored-course',
    teachesBatch: async () => false,
    ...overrides,
  };
}

describe('Frappe-derived membership decisions', () => {
  it('keeps published course metadata and preview lessons public', async () => {
    const repo = repository({
      getLesson: async () => ({ courseId: 'stored-course', published: true, isPreview: true }),
    });
    expect(
      await checkAccess(repo, null, { kind: 'course', courseId: 'stored-course' }, now),
    ).toEqual({
      allowed: true,
      reason: 'public',
    });
    expect(await checkAccess(repo, null, { kind: 'lesson', lessonId: 'preview' }, now)).toEqual({
      allowed: true,
      reason: 'public',
    });
    expect(await checkAccess(repo, null, { kind: 'notes', lessonId: 'preview' }, now)).toEqual({
      allowed: false,
      reason: 'auth-required',
    });
  });

  it('derives a lesson course from stored data and requires active enrolment', async () => {
    const repo = repository();
    expect(
      await checkAccess(repo, 'student', { kind: 'playback', lessonId: 'lesson' }, now),
    ).toEqual({
      allowed: true,
      reason: 'enrolled',
    });
    expect(await checkAccess(repo, 'other', { kind: 'lesson', lessonId: 'lesson' }, now)).toEqual({
      allowed: false,
      reason: 'not-enrolled',
    });
    expect(await checkAccess(repo, 'student', { kind: 'quiz', quizId: 'quiz' }, now)).toEqual({
      allowed: true,
      reason: 'enrolled',
    });
  });

  it('denies expired and revoked enrolments at server time', async () => {
    const expired = repository({
      listCourseEntitlements: async () => [{ validUntil: now, revokedAt: null }],
    });
    const revoked = repository({
      listCourseEntitlements: async () => [{ validUntil: null, revokedAt: now }],
    });
    for (const repo of [expired, revoked]) {
      expect(
        await checkAccess(repo, 'student', { kind: 'progress', lessonId: 'lesson' }, now),
      ).toEqual({
        allowed: false,
        reason: 'not-enrolled',
      });
    }
  });

  it('limits faculty to assigned courses and hides unpublished resources', async () => {
    const repo = repository();
    expect(await checkAccess(repo, 'faculty', { kind: 'quiz', quizId: 'quiz' }, now)).toEqual({
      allowed: true,
      reason: 'faculty',
    });
    expect(
      await checkAccess(
        repository({ teachesCourse: async () => false }),
        'faculty',
        { kind: 'quiz', quizId: 'quiz' },
        now,
      ),
    ).toEqual({ allowed: false, reason: 'not-enrolled' });
    const draft = repository({
      getLesson: async () => ({ courseId: 'stored-course', published: false, isPreview: false }),
    });
    expect(await checkAccess(draft, 'student', { kind: 'lesson', lessonId: 'draft' }, now)).toEqual(
      {
        allowed: false,
        reason: 'not-found',
      },
    );
    expect(await checkAccess(draft, 'faculty', { kind: 'lesson', lessonId: 'draft' }, now)).toEqual(
      {
        allowed: true,
        reason: 'faculty',
      },
    );
  });

  it('blocks suspended accounts and expires batch membership', async () => {
    const blocked = repository({
      getActor: async () => ({ role: 'student', blocked: true }),
    });
    expect(
      await checkAccess(blocked, 'student', { kind: 'lesson', lessonId: 'lesson' }, now),
    ).toEqual({
      allowed: false,
      reason: 'blocked',
    });
    const batch = repository({
      listBatchEnrollments: async () => [{ validUntil: now, revokedAt: null }],
    });
    expect(await checkAccess(batch, 'student', { kind: 'batch', batchId: 'batch' }, now)).toEqual({
      allowed: false,
      reason: 'not-found',
    });
    expect(
      await checkAccess(
        repository({ getActor: async () => ({ role: 'admin', blocked: false }) }),
        'admin',
        { kind: 'batch', batchId: 'batch' },
        now,
      ),
    ).toEqual({ allowed: true, reason: 'admin' });
  });
});
