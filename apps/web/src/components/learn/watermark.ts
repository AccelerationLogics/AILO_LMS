import type { ProfilesRow } from './contracts';

export const WATERMARK_BOUNDS = {
  minLeft: 8,
  maxLeft: 68,
  minTop: 10,
  maxTop: 76,
} as const;

export interface WatermarkPayload {
  readonly studentId: string;
  readonly studentName: string;
  readonly phoneDisplay: string;
  readonly sessionRef: string;
  readonly label: string;
}

export interface WatermarkPosition {
  readonly leftPercent: number;
  readonly topPercent: number;
  readonly rotationDeg: number;
}

/**
 * Builds the student-identifying DRM watermark payload from profile fields.
 */
export function buildWatermarkPayload(
  profile: Pick<ProfilesRow, 'id' | 'name' | 'phone'>,
  sessionRef: string = 'drm-session',
): WatermarkPayload {
  const studentName = profile.name.trim() || 'Student';
  const phoneDisplay = profile.phone?.trim() || 'Verified Student';
  return {
    studentId: profile.id,
    studentName,
    phoneDisplay,
    sessionRef,
    label: `${studentName} • ${phoneDisplay}`,
  };
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/**
 * Computes deterministic, bounded coordinates so the moving watermark never clips outside the player.
 */
export function computeWatermarkPosition(step: number): WatermarkPosition {
  const safeStep = Math.max(0, Math.trunc(step));
  const leftSpan = WATERMARK_BOUNDS.maxLeft - WATERMARK_BOUNDS.minLeft;
  const topSpan = WATERMARK_BOUNDS.maxTop - WATERMARK_BOUNDS.minTop;

  const leftRatio = (Math.sin(safeStep * 1.37 + 0.5) + 1) / 2;
  const topRatio = (Math.cos(safeStep * 0.91 + 1.1) + 1) / 2;

  const leftPercent = clamp(
    Math.round((WATERMARK_BOUNDS.minLeft + leftRatio * leftSpan) * 10) / 10,
    WATERMARK_BOUNDS.minLeft,
    WATERMARK_BOUNDS.maxLeft,
  );
  const topPercent = clamp(
    Math.round((WATERMARK_BOUNDS.minTop + topRatio * topSpan) * 10) / 10,
    WATERMARK_BOUNDS.minTop,
    WATERMARK_BOUNDS.maxTop,
  );

  const rotationDeg = ((safeStep % 5) - 2) * 2;

  return {
    leftPercent,
    topPercent,
    rotationDeg,
  };
}

export interface WatermarkStyleSnapshot {
  readonly display?: string;
  readonly visibility?: string;
  readonly opacity?: string;
  readonly pointerEvents?: string;
}

/**
 * Detects inline or computed CSS attempts to hide the moving watermark overlay.
 */
export function isWatermarkStyleTampered(style: WatermarkStyleSnapshot): boolean {
  if (style.display && style.display.trim().toLowerCase() === 'none') {
    return true;
  }
  const visibility = style.visibility?.trim().toLowerCase();
  if (visibility === 'hidden' || visibility === 'collapse') {
    return true;
  }
  if (style.opacity !== undefined && style.opacity.trim() !== '') {
    const parsedOpacity = Number.parseFloat(style.opacity);
    if (Number.isNaN(parsedOpacity) || parsedOpacity < 0.15) {
      return true;
    }
  }
  return false;
}
