import {
  MAX_DEVICES_PER_STUDENT,
  type BatchCoursesRow,
  type CoursesRow,
  type DevicesRow,
  type EnrollmentsRow,
  type LessonGateReason,
  type LessonsRow,
  type WatchEventsRow,
} from './contracts';

/**
 * Returns true when an enrolment has not been revoked and has not passed its validity timestamp.
 */
export function isEnrollmentActive(
  enrollment: EnrollmentsRow,
  nowIso: string = new Date().toISOString(),
): boolean {
  if (enrollment.revoked_at !== null) {
    return false;
  }
  if (enrollment.valid_until === null) {
    return true;
  }
  const validUntilMs = Date.parse(enrollment.valid_until);
  const nowMs = Date.parse(nowIso);
  if (Number.isNaN(validUntilMs) || Number.isNaN(nowMs)) {
    return false;
  }
  return validUntilMs > nowMs;
}

/**
 * Returns true when an unrevoked enrolment has passed its `valid_until` expiry date.
 */
export function isEnrollmentExpired(
  enrollment: EnrollmentsRow,
  nowIso: string = new Date().toISOString(),
): boolean {
  if (enrollment.revoked_at !== null || enrollment.valid_until === null) {
    return false;
  }
  const validUntilMs = Date.parse(enrollment.valid_until);
  const nowMs = Date.parse(nowIso);
  if (Number.isNaN(validUntilMs) || Number.isNaN(nowMs)) {
    return false;
  }
  return validUntilMs <= nowMs;
}

/**
 * Counts currently active (unrevoked) student devices.
 */
export function countActiveDevices(devices: readonly DevicesRow[]): number {
  return devices.filter((device) => device.revoked_at === null).length;
}

export interface DeviceStatusEvaluation {
  readonly activeCount: number;
  readonly maxDevices: number;
  readonly limitReached: boolean;
  readonly isCurrentDeviceAuthorized: boolean;
}

/**
 * Evaluates whether the student has hit the 2-device limit and whether the current device is authorized.
 */
export function evaluateDeviceStatus(
  devices: readonly DevicesRow[],
  currentFingerprintHash?: string,
  maxDevices: number = MAX_DEVICES_PER_STUDENT,
): DeviceStatusEvaluation {
  const activeDevices = devices.filter((device) => device.revoked_at === null);
  const activeCount = activeDevices.length;

  const isKnownActive =
    currentFingerprintHash !== undefined
      ? activeDevices.some((device) => device.fingerprint_hash === currentFingerprintHash)
      : true;

  const limitReached = activeCount > maxDevices || (!isKnownActive && activeCount >= maxDevices);

  return {
    activeCount,
    maxDevices,
    limitReached,
    isCurrentDeviceAuthorized: !limitReached && (activeCount <= maxDevices || isKnownActive),
  };
}

/**
 * Resolves all enrolments (direct course or batch-mapped) matching a given course.
 */
export function findEnrollmentsForCourse(
  courseId: string,
  enrollments: readonly EnrollmentsRow[],
  batchCourses: readonly BatchCoursesRow[],
): readonly EnrollmentsRow[] {
  const batchIdsForCourse = new Set(
    batchCourses
      .filter((mapping) => mapping.course_id === courseId)
      .map((mapping) => mapping.batch_id),
  );

  return enrollments.filter(
    (enrollment) =>
      enrollment.course_id === courseId ||
      (enrollment.batch_id !== null && batchIdsForCourse.has(enrollment.batch_id)),
  );
}

/**
 * Counts recorded play events for a given student and lesson.
 */
export function getLessonViewCount(
  watchEvents: readonly WatchEventsRow[],
  lessonId: string,
  studentId: string,
): number {
  return watchEvents.filter(
    (event) =>
      event.lesson_id === lessonId && event.student_id === studentId && event.event_type === 'play',
  ).length;
}

export interface EvaluateLessonAccessInput {
  readonly course: CoursesRow;
  readonly lesson: LessonsRow;
  readonly enrollments: readonly EnrollmentsRow[];
  readonly batchCourses: readonly BatchCoursesRow[];
  readonly devices: readonly DevicesRow[];
  readonly currentFingerprintHash?: string;
  readonly lessonViewCount: number;
  readonly nowIso?: string;
}

export interface LessonAccessDecision {
  readonly allowed: boolean;
  readonly reason: LessonGateReason;
  readonly isPreview: boolean;
  readonly activeEnrollment: EnrollmentsRow | null;
  readonly expiredEnrollment: EnrollmentsRow | null;
  readonly viewsUsed: number;
  readonly viewLimit: number | null;
  readonly activeDevices: number;
  readonly maxDevices: number;
}

/**
 * Evaluates student access to a lesson: preview bypass -> enrolment validity -> 2-device cap -> per-lecture view limit.
 */
export function evaluateLessonAccess(input: EvaluateLessonAccessInput): LessonAccessDecision {
  const nowIso = input.nowIso ?? new Date().toISOString();
  const deviceStatus = evaluateDeviceStatus(input.devices, input.currentFingerprintHash);
  const matching = findEnrollmentsForCourse(input.course.id, input.enrollments, input.batchCourses);
  const activeEnrollment = matching.find((row) => isEnrollmentActive(row, nowIso)) ?? null;
  const expiredEnrollment = matching.find((row) => isEnrollmentExpired(row, nowIso)) ?? null;

  if (input.course.published && input.lesson.published && input.lesson.is_preview) {
    return {
      allowed: true,
      reason: 'preview',
      isPreview: true,
      activeEnrollment,
      expiredEnrollment,
      viewsUsed: input.lessonViewCount,
      viewLimit: activeEnrollment?.view_limit_per_lesson ?? null,
      activeDevices: deviceStatus.activeCount,
      maxDevices: deviceStatus.maxDevices,
    };
  }

  if (!activeEnrollment) {
    return {
      allowed: false,
      reason: expiredEnrollment ? 'expired_enrolment' : 'not_enrolled',
      isPreview: false,
      activeEnrollment: null,
      expiredEnrollment,
      viewsUsed: input.lessonViewCount,
      viewLimit: expiredEnrollment?.view_limit_per_lesson ?? null,
      activeDevices: deviceStatus.activeCount,
      maxDevices: deviceStatus.maxDevices,
    };
  }

  if (deviceStatus.limitReached) {
    return {
      allowed: false,
      reason: 'device_limit_hit',
      isPreview: false,
      activeEnrollment,
      expiredEnrollment,
      viewsUsed: input.lessonViewCount,
      viewLimit: activeEnrollment.view_limit_per_lesson,
      activeDevices: deviceStatus.activeCount,
      maxDevices: deviceStatus.maxDevices,
    };
  }

  const viewLimit = activeEnrollment.view_limit_per_lesson;
  if (viewLimit !== null && input.lessonViewCount >= viewLimit) {
    return {
      allowed: false,
      reason: 'view_limit_hit',
      isPreview: false,
      activeEnrollment,
      expiredEnrollment,
      viewsUsed: input.lessonViewCount,
      viewLimit,
      activeDevices: deviceStatus.activeCount,
      maxDevices: deviceStatus.maxDevices,
    };
  }

  return {
    allowed: true,
    reason: 'allowed',
    isPreview: false,
    activeEnrollment,
    expiredEnrollment,
    viewsUsed: input.lessonViewCount,
    viewLimit,
    activeDevices: deviceStatus.activeCount,
    maxDevices: deviceStatus.maxDevices,
  };
}
