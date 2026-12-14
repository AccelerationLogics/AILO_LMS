import { describe, expect, it, vi } from 'vitest';
import {
  attachLiveClassRecording,
  scheduleLiveClass,
  type LiveClassWriteRepository,
} from './manage-live-class.js';

const start = new Date('2026-12-15T10:00:00Z');
const end = new Date('2026-12-15T11:00:00Z');
const admin = { id: 'admin', role: 'admin' as const };
const faculty = { id: 'faculty', role: 'faculty' as const };

function repository(): LiveClassWriteRepository {
  return {
    teachesBatch: vi.fn(async () => false),
    createClass: vi.fn(async () => ({ id: 'class-1' })),
    getClass: vi.fn(async () => ({ batchId: 'batch-1', endsAt: end })),
    hasProtectedRecording: vi.fn(async () => true),
    attachRecording: vi.fn(async () => undefined),
  };
}

describe('live class management', () => {
  it('schedules an admin class with a Google Meet URL', async () => {
    const repo = repository();
    await expect(
      scheduleLiveClass(repo, admin, {
        batchId: 'batch-1',
        title: '  Revision  ',
        startsAt: start,
        endsAt: end,
        meetUrl: 'https://meet.google.com/abc-defg-hij',
      }),
    ).resolves.toEqual({ id: 'class-1' });
    expect(repo.createClass).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Revision', actorId: 'admin' }),
    );
  });

  it('denies unassigned faculty and non-Meet URLs', async () => {
    const repo = repository();
    const input = {
      batchId: 'batch-1',
      title: 'Revision',
      startsAt: start,
      endsAt: end,
      meetUrl: 'https://meet.google.com/abc-defg-hij',
    };
    await expect(scheduleLiveClass(repo, faculty, input)).rejects.toThrow('forbidden');
    await expect(
      scheduleLiveClass(repo, admin, { ...input, meetUrl: 'https://example.com/steal' }),
    ).rejects.toThrow('invalid-meet-url');
    expect(repo.createClass).not.toHaveBeenCalled();
  });

  it('attaches only a protected recording after class ends', async () => {
    const repo = repository();
    await expect(
      attachLiveClassRecording(repo, admin, 'class-1', 'lesson-1', start),
    ).rejects.toThrow('class-not-ended');
    await attachLiveClassRecording(repo, admin, 'class-1', 'lesson-1', end);
    expect(repo.attachRecording).toHaveBeenCalledWith('class-1', 'lesson-1', 'admin');
    repo.hasProtectedRecording = vi.fn(async () => false);
    await expect(
      attachLiveClassRecording(repo, admin, 'class-1', 'other-lesson', end),
    ).rejects.toThrow('invalid-recording');
  });
});
