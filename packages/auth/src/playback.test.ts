import { describe, expect, it, vi } from 'vitest';
import { issuePlaybackToken, type PlaybackGrantRepository } from './playback.js';

const actor = {
  id: 'student',
  name: 'Learner',
  phone: '+91 98765 43210',
  sessionHash: 'trusted-session-hash',
  deviceId: 'device',
};
const now = new Date('2026-12-15T10:00:00Z');

function repository(): PlaybackGrantRepository {
  return {
    getActor: vi.fn(async () => ({ role: 'student' as const, blocked: false })),
    getCourse: vi.fn(async () => ({ published: true })),
    getBatch: vi.fn(async () => null),
    getLesson: vi.fn(async () => ({ courseId: 'course', published: true, isPreview: false })),
    getQuiz: vi.fn(async () => null),
    listCourseEntitlements: vi.fn(async () => [{ validUntil: null, revokedAt: null }]),
    listBatchEnrollments: vi.fn(async () => []),
    teachesCourse: vi.fn(async () => false),
    teachesBatch: vi.fn(async () => false),
    getVideoAsset: vi.fn(async () => ({ providerVideoId: 'video-1' })),
    reservePlaybackGrant: vi.fn(async () => 'granted' as const),
  };
}

describe('protected video tokens', () => {
  it('reserves a view before minting a short-lived, watermarked token', async () => {
    const repo = repository();
    const provider = { createToken: vi.fn(async () => ({ token: 'token', otp: 'otp' })) };
    await expect(
      issuePlaybackToken(repo, provider, actor, 'lesson', 'retry-key', { ttlSeconds: 300 }, now),
    ).resolves.toEqual({ token: 'token', otp: 'otp', expiresAt: '2026-12-15T10:05:00.000Z' });
    expect(repo.reservePlaybackGrant).toHaveBeenCalledWith(
      expect.objectContaining({
        studentId: 'student',
        deviceId: 'device',
        idempotencyKey: 'retry-key',
      }),
    );
    expect(provider.createToken).toHaveBeenCalledWith(
      expect.objectContaining({ videoId: 'video-1', watermark: 'Learner · ••••3210' }),
    );
  });

  it('does not call the provider for an unenrolled learner or exceeded view limit', async () => {
    const repo = repository();
    const provider = { createToken: vi.fn(async () => ({ token: 'token', otp: 'otp' })) };
    repo.listCourseEntitlements = vi.fn(async () => []);
    await expect(
      issuePlaybackToken(repo, provider, actor, 'lesson', 'key', { ttlSeconds: 300 }, now),
    ).rejects.toThrow('access-denied');
    repo.listCourseEntitlements = vi.fn(async () => [{ validUntil: null, revokedAt: null }]);
    repo.reservePlaybackGrant = vi.fn(async () => 'view-limit');
    await expect(
      issuePlaybackToken(repo, provider, actor, 'lesson', 'key', { ttlSeconds: 300 }, now),
    ).rejects.toThrow('view-limit');
    expect(provider.createToken).not.toHaveBeenCalled();
  });
});
