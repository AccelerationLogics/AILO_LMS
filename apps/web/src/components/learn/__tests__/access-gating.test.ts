import { describe, expect, it } from 'vitest';
import {
  evaluateDeviceStatus,
  evaluateLessonAccess,
  isEnrollmentActive,
  isEnrollmentExpired,
} from '../access-gating';
import type {
  BatchCoursesRow,
  CoursesRow,
  DevicesRow,
  EnrollmentsRow,
  LessonsRow,
} from '../contracts';
import { getLearnFeatureFlags } from '../feature-flags';

const NOW = '2026-12-14T06:00:00Z';

const baseCourse: CoursesRow = {
  id: 'course-1',
  title: 'CA Foundation Accounting',
  description: 'Core accounting course',
  level: 'foundation',
  subject: 'Accounting',
  price_paise: 1499900,
  published: true,
  created_at: '2026-10-01T00:00:00Z',
};

const paidLesson: LessonsRow = {
  id: 'lesson-2',
  chapter_id: 'chap-1',
  title: 'Journal & Ledger Rules',
  position: 1,
  is_preview: false,
  published: true,
};

const previewLesson: LessonsRow = {
  id: 'lesson-1',
  chapter_id: 'chap-1',
  title: 'Accounting Framework Introduction',
  position: 0,
  is_preview: true,
  published: true,
};

const activeEnrollment: EnrollmentsRow = {
  id: 'enr-1',
  student_id: 'stu-1',
  course_id: 'course-1',
  batch_id: null,
  source: 'payment',
  valid_until: '2027-06-01T00:00:00Z',
  view_limit_per_lesson: 3,
  revoked_at: null,
  created_at: '2026-11-01T00:00:00Z',
};

const expiredEnrollment: EnrollmentsRow = {
  ...activeEnrollment,
  id: 'enr-expired',
  valid_until: '2026-12-01T00:00:00Z',
};

const twoActiveDevices: readonly DevicesRow[] = [
  {
    id: 'dev-1',
    student_id: 'stu-1',
    fingerprint_hash: 'fp_laptop_chrome',
    last_seen_at: NOW,
    revoked_at: null,
  },
  {
    id: 'dev-2',
    student_id: 'stu-1',
    fingerprint_hash: 'fp_phone_safari',
    last_seen_at: NOW,
    revoked_at: null,
  },
];

describe('Enrolment, device-limit, and view-limit state gating', () => {
  it('distinguishes active, expired, and revoked enrolments', () => {
    expect(isEnrollmentActive(activeEnrollment, NOW)).toBe(true);
    expect(isEnrollmentExpired(activeEnrollment, NOW)).toBe(false);

    expect(isEnrollmentActive(expiredEnrollment, NOW)).toBe(false);
    expect(isEnrollmentExpired(expiredEnrollment, NOW)).toBe(true);

    const revoked: EnrollmentsRow = {
      ...activeEnrollment,
      revoked_at: '2026-12-10T00:00:00Z',
    };
    expect(isEnrollmentActive(revoked, NOW)).toBe(false);
    expect(isEnrollmentExpired(revoked, NOW)).toBe(false);
  });

  it('allows published preview lessons without enrolment', () => {
    const decision = evaluateLessonAccess({
      course: baseCourse,
      lesson: previewLesson,
      enrollments: [],
      batchCourses: [],
      devices: [],
      lessonViewCount: 0,
      nowIso: NOW,
    });

    expect(decision.allowed).toBe(true);
    expect(decision.reason).toBe('preview');
    expect(decision.isPreview).toBe(true);
  });

  it('gates non-preview lessons when enrolment is expired or absent', () => {
    const expiredDecision = evaluateLessonAccess({
      course: baseCourse,
      lesson: paidLesson,
      enrollments: [expiredEnrollment],
      batchCourses: [],
      devices: twoActiveDevices,
      currentFingerprintHash: 'fp_laptop_chrome',
      lessonViewCount: 1,
      nowIso: NOW,
    });

    expect(expiredDecision.allowed).toBe(false);
    expect(expiredDecision.reason).toBe('expired_enrolment');
    expect(expiredDecision.expiredEnrollment?.id).toBe('enr-expired');

    const unenrolledDecision = evaluateLessonAccess({
      course: baseCourse,
      lesson: paidLesson,
      enrollments: [],
      batchCourses: [],
      devices: [],
      lessonViewCount: 0,
      nowIso: NOW,
    });

    expect(unenrolledDecision.allowed).toBe(false);
    expect(unenrolledDecision.reason).toBe('not_enrolled');
  });

  it('enforces the 2-device limit for unrecognised 3rd devices', () => {
    const status = evaluateDeviceStatus(twoActiveDevices, 'fp_third_tablet');
    expect(status.activeCount).toBe(2);
    expect(status.maxDevices).toBe(2);
    expect(status.limitReached).toBe(true);
    expect(status.isCurrentDeviceAuthorized).toBe(false);

    const gated = evaluateLessonAccess({
      course: baseCourse,
      lesson: paidLesson,
      enrollments: [activeEnrollment],
      batchCourses: [],
      devices: twoActiveDevices,
      currentFingerprintHash: 'fp_third_tablet',
      lessonViewCount: 0,
      nowIso: NOW,
    });

    expect(gated.allowed).toBe(false);
    expect(gated.reason).toBe('device_limit_hit');
  });

  it('enforces per-lecture view limits and allows batch-based enrolments when within limits', () => {
    const batchEnrollment: EnrollmentsRow = {
      id: 'enr-batch',
      student_id: 'stu-1',
      course_id: null,
      batch_id: 'batch-1',
      source: 'batch',
      valid_until: '2027-06-01T00:00:00Z',
      view_limit_per_lesson: 3,
      revoked_at: null,
      created_at: '2026-11-01T00:00:00Z',
    };
    const batchCourses: readonly BatchCoursesRow[] = [
      { batch_id: 'batch-1', course_id: 'course-1' },
    ];

    const allowed = evaluateLessonAccess({
      course: baseCourse,
      lesson: paidLesson,
      enrollments: [batchEnrollment],
      batchCourses,
      devices: twoActiveDevices,
      currentFingerprintHash: 'fp_laptop_chrome',
      lessonViewCount: 2,
      nowIso: NOW,
    });
    expect(allowed.allowed).toBe(true);
    expect(allowed.reason).toBe('allowed');
    expect(allowed.viewsUsed).toBe(2);
    expect(allowed.viewLimit).toBe(3);

    const viewLimited = evaluateLessonAccess({
      course: baseCourse,
      lesson: paidLesson,
      enrollments: [batchEnrollment],
      batchCourses,
      devices: twoActiveDevices,
      currentFingerprintHash: 'fp_laptop_chrome',
      lessonViewCount: 3,
      nowIso: NOW,
    });
    expect(viewLimited.allowed).toBe(false);
    expect(viewLimited.reason).toBe('view_limit_hit');
  });

  it('keeps AI summary and AI notes feature flags off by default', () => {
    const defaults = getLearnFeatureFlags();
    expect(defaults.aiSummaryEnabled).toBe(false);
    expect(defaults.aiNotesEnabled).toBe(false);

    const enabled = getLearnFeatureFlags({ aiSummaryEnabled: true });
    expect(enabled.aiSummaryEnabled).toBe(true);
    expect(enabled.aiNotesEnabled).toBe(false);
  });
});
