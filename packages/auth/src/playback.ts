import { checkAccess, type AccessRepository } from './access.js';

export interface PlaybackActor {
  id: string;
  name: string;
  phone: string | null;
  /** Hash of the verified session for this request, never a browser-supplied identity. */
  sessionHash: string;
  deviceId: string;
}

export interface PlaybackGrantRepository extends AccessRepository {
  getVideoAsset(lessonId: string): Promise<{ providerVideoId: string } | null>;
  /**
   * Atomic transaction: recheck active enrolment and device session, then count or
   * reuse the (student, lesson, idempotency key) grant under the per-lesson limit.
   */
  reservePlaybackGrant(input: {
    studentId: string;
    lessonId: string;
    deviceId: string;
    sessionHash: string;
    idempotencyKey: string;
    now: Date;
    expiresAt: Date;
  }): Promise<'granted' | 'not-enrolled' | 'device-revoked' | 'view-limit'>;
}

export interface VideoTokenProvider {
  createToken(input: {
    videoId: string;
    ttlSeconds: number;
    watermark: string;
  }): Promise<{ token: string; otp: string }>;
}

export interface PlaybackToken {
  token: string;
  otp: string;
  expiresAt: string;
}

function maskPhone(phone: string | null): string {
  if (!phone) return '';
  const digits = phone.replace(/\D/g, '');
  return digits.length >= 4 ? `••••${digits.slice(-4)}` : '••••';
}

/** A protected recording and an ordinary video use the same grant path. */
export async function issuePlaybackToken(
  repository: PlaybackGrantRepository,
  provider: VideoTokenProvider,
  actor: PlaybackActor,
  lessonId: string,
  idempotencyKey: string,
  config: { ttlSeconds: number },
  now: Date = new Date(),
): Promise<PlaybackToken> {
  if (!idempotencyKey || idempotencyKey.length > 128) throw new Error('invalid-idempotency-key');
  if (!Number.isSafeInteger(config.ttlSeconds) || config.ttlSeconds < 30 || config.ttlSeconds > 600)
    throw new Error('invalid-token-ttl');
  if (!actor.id || !actor.sessionHash || !actor.deviceId) throw new Error('unauthenticated');
  const decision = await checkAccess(repository, actor.id, { kind: 'playback', lessonId }, now);
  if (!decision.allowed || decision.reason !== 'enrolled') throw new Error('access-denied');
  const asset = await repository.getVideoAsset(lessonId);
  if (!asset?.providerVideoId) throw new Error('video-not-found');
  const expiresAt = new Date(now.getTime() + config.ttlSeconds * 1000);
  const grant = await repository.reservePlaybackGrant({
    studentId: actor.id,
    lessonId,
    deviceId: actor.deviceId,
    sessionHash: actor.sessionHash,
    idempotencyKey,
    now,
    expiresAt,
  });
  if (grant !== 'granted') throw new Error(grant);
  const watermark = [actor.name.trim(), maskPhone(actor.phone)].filter(Boolean).join(' · ');
  const token = await provider.createToken({
    videoId: asset.providerVideoId,
    ttlSeconds: config.ttlSeconds,
    watermark,
  });
  return { ...token, expiresAt: expiresAt.toISOString() };
}
