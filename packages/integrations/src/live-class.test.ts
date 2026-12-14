import { describe, expect, it } from 'vitest';
import { getMeetLink, type LiveClassRepository } from './live-class.js';

const startsAt = new Date('2026-12-14T10:00:00Z');
const endsAt = new Date('2026-12-14T11:00:00Z');
const student = { id: 'student', role: 'student' as const };
const url = 'https://meet.example.invalid/class';

function repository(overrides: Partial<LiveClassRepository> = {}): LiveClassRepository {
  return {
    getLiveClass: async () => ({ id: 'class', batchId: 'batch', startsAt, endsAt, meetUrl: url }),
    listBatchEnrollments: async () => [{ validUntil: null, revokedAt: null }],
    teachesBatch: async () => false,
    ...overrides,
  };
}

describe('batch-scoped Meet link access', () => {
  it('hides a link from anonymous and unenrolled students', async () => {
    expect(await getMeetLink(repository(), null, 'class', startsAt)).toBeNull();
    expect(
      await getMeetLink(
        repository({ listBatchEnrollments: async () => [] }),
        student,
        'class',
        startsAt,
      ),
    ).toBeNull();
  });

  it('opens fifteen minutes before class and closes after its end', async () => {
    expect(
      await getMeetLink(repository(), student, 'class', new Date('2026-12-14T09:44:59Z')),
    ).toBeNull();
    expect(
      await getMeetLink(repository(), student, 'class', new Date('2026-12-14T09:45:00Z')),
    ).toBe(url);
    expect(await getMeetLink(repository(), student, 'class', endsAt)).toBe(url);
    expect(
      await getMeetLink(repository(), student, 'class', new Date('2026-12-14T11:00:01Z')),
    ).toBeNull();
  });

  it('rejects revoked or expired batch membership', async () => {
    const revoked = repository({
      listBatchEnrollments: async () => [{ validUntil: null, revokedAt: startsAt }],
    });
    const expired = repository({
      listBatchEnrollments: async () => [{ validUntil: startsAt, revokedAt: null }],
    });
    expect(await getMeetLink(revoked, student, 'class', startsAt)).toBeNull();
    expect(await getMeetLink(expired, student, 'class', startsAt)).toBeNull();
  });

  it('permits assigned faculty and denies unassigned faculty', async () => {
    const faculty = { id: 'faculty', role: 'faculty' as const };
    expect(await getMeetLink(repository(), faculty, 'class', startsAt)).toBeNull();
    expect(
      await getMeetLink(repository({ teachesBatch: async () => true }), faculty, 'class', startsAt),
    ).toBe(url);
  });
});
