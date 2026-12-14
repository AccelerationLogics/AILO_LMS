import { describe, expect, it } from 'vitest';
import {
  WATERMARK_BOUNDS,
  buildWatermarkPayload,
  computeWatermarkPosition,
  isWatermarkStyleTampered,
} from '../watermark';

describe('DRM watermark payload, bounds, and tamper detection', () => {
  it('builds watermark payload containing student name and phone', () => {
    const payload = buildWatermarkPayload(
      {
        id: '00000000-0000-4000-8000-000000000003',
        name: 'Aarav Mehta',
        phone: '+91 98201 44510',
      },
      'sess-abc',
    );

    expect(payload.studentName).toBe('Aarav Mehta');
    expect(payload.phoneDisplay).toBe('+91 98201 44510');
    expect(payload.label).toContain('Aarav Mehta');
    expect(payload.label).toContain('+91 98201 44510');
    expect(payload.sessionRef).toBe('sess-abc');
  });

  it('provides safe fallback when phone is null', () => {
    const payload = buildWatermarkPayload({
      id: 'student-2',
      name: 'Demo Student',
      phone: null,
    });

    expect(payload.label).toContain('Demo Student');
    expect(payload.phoneDisplay).toBe('Verified Student');
  });

  it('keeps moving watermark coordinates strictly inside safe bounds across steps', () => {
    const seen = new Set<string>();
    for (let step = 0; step < 30; step += 1) {
      const pos = computeWatermarkPosition(step);
      expect(pos.leftPercent).toBeGreaterThanOrEqual(WATERMARK_BOUNDS.minLeft);
      expect(pos.leftPercent).toBeLessThanOrEqual(WATERMARK_BOUNDS.maxLeft);
      expect(pos.topPercent).toBeGreaterThanOrEqual(WATERMARK_BOUNDS.minTop);
      expect(pos.topPercent).toBeLessThanOrEqual(WATERMARK_BOUNDS.maxTop);
      expect(pos.rotationDeg).toBeGreaterThanOrEqual(-6);
      expect(pos.rotationDeg).toBeLessThanOrEqual(6);
      seen.add(`${pos.leftPercent},${pos.topPercent}`);
    }
    expect(seen.size).toBeGreaterThan(5);
  });

  it('detects CSS tampering attempts on watermark style', () => {
    expect(
      isWatermarkStyleTampered({
        display: 'flex',
        visibility: 'visible',
        opacity: '0.55',
      }),
    ).toBe(false);

    expect(isWatermarkStyleTampered({ display: 'none' })).toBe(true);
    expect(isWatermarkStyleTampered({ visibility: 'hidden' })).toBe(true);
    expect(isWatermarkStyleTampered({ visibility: 'collapse' })).toBe(true);
    expect(isWatermarkStyleTampered({ opacity: '0' })).toBe(true);
    expect(isWatermarkStyleTampered({ opacity: '0.05' })).toBe(true);
  });
});
