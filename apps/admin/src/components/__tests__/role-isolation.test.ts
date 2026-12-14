import { describe, expect, it } from 'vitest';
import {
  canFacultyAccessBatch,
  canFacultyAccessCourse,
  createInitialPanelState,
  getRoleScope,
  getVisibleBatches,
  getVisibleLiveClasses,
  getVisibleSubmissions,
  getVisibleTopics,
  isRouteAllowedForRole,
  saveSubmissionEvaluation,
} from '../panel-store';
import { serializeEvaluationAnnotation } from '../evaluations/annotation-utils';
import type { AdminRoutePath } from '../contracts';

describe('faculty assigned-batch isolation and admin-only route guard', () => {
  it('blocks faculty from admin-only routes while allowing admin everywhere', () => {
    const adminOnlyRoutes: readonly AdminRoutePath[] = [
      '/courses',
      '/students',
      '/exams',
      '/announcements',
      '/coupons',
      '/reports',
      '/referrals',
      '/audit-log',
    ];
    const sharedRoutes: readonly AdminRoutePath[] = [
      '/',
      '/batches',
      '/evaluations',
      '/doubts',
      '/live-classes',
    ];

    for (const route of adminOnlyRoutes) {
      expect(isRouteAllowedForRole(route, 'admin')).toBe(true);
      expect(isRouteAllowedForRole(route, 'faculty')).toBe(false);
    }

    for (const route of sharedRoutes) {
      expect(isRouteAllowedForRole(route, 'admin')).toBe(true);
      expect(isRouteAllowedForRole(route, 'faculty')).toBe(true);
    }
  });

  it('scopes batches, submissions, doubts, and live classes strictly to assigned batches', () => {
    const state = createInitialPanelState();
    const facultyProfiles = state.profiles.filter((p) => p.role === 'faculty');
    expect(facultyProfiles.length).toBeGreaterThanOrEqual(2);

    const arjun = facultyProfiles[0];
    const priya = facultyProfiles[1];
    if (!arjun || !priya) throw new Error('Expected two faculty seed profiles');

    const arjunScope = getRoleScope(state, 'faculty', arjun.id);
    const priyaScope = getRoleScope(state, 'faculty', priya.id);
    const adminScope = getRoleScope(state, 'admin');

    expect(arjunScope.assignedBatchIds.length).toBeGreaterThan(0);
    expect(priyaScope.assignedBatchIds.length).toBeGreaterThan(0);

    const arjunBatchSet = new Set(arjunScope.assignedBatchIds);
    for (const batchId of priyaScope.assignedBatchIds) {
      expect(arjunBatchSet.has(batchId)).toBe(false);
    }

    const arjunBatches = getVisibleBatches(state, arjunScope);
    const adminBatches = getVisibleBatches(state, adminScope);
    expect(arjunBatches.length).toBe(arjunScope.assignedBatchIds.length);
    expect(adminBatches.length).toBe(state.batches.length);
    expect(adminBatches.length).toBeGreaterThan(arjunBatches.length);

    for (const batch of arjunBatches) {
      expect(canFacultyAccessBatch(arjunScope, batch.id)).toBe(true);
      expect(canFacultyAccessBatch(priyaScope, batch.id)).toBe(false);
    }

    const arjunLive = getVisibleLiveClasses(state, arjunScope);
    const priyaLive = getVisibleLiveClasses(state, priyaScope);
    expect(arjunLive.every((item) => arjunBatchSet.has(item.batch_id))).toBe(true);
    expect(priyaLive.every((item) => new Set(priyaScope.assignedBatchIds).has(item.batch_id))).toBe(
      true,
    );

    const arjunSubmissions = getVisibleSubmissions(state, arjunScope);
    const priyaSubmissions = getVisibleSubmissions(state, priyaScope);
    expect(arjunSubmissions.length).toBeGreaterThan(0);
    expect(priyaSubmissions.length).toBeGreaterThan(0);
    expect(arjunSubmissions.some((s) => !priyaSubmissions.some((p) => p.id === s.id))).toBe(true);

    const arjunTopics = getVisibleTopics(state, arjunScope);
    for (const topic of arjunTopics) {
      const lesson = state.lessons.find((l) => l.id === topic.lesson_id);
      const chapter = state.chapters.find((c) => c.id === lesson?.chapter_id);
      expect(chapter).toBeDefined();
      if (chapter) {
        expect(canFacultyAccessCourse(state, arjunScope, chapter.course_id)).toBe(true);
      }
    }
  });

  it('rejects out-of-scope evaluation saves by faculty', () => {
    const state = createInitialPanelState();
    const facultyProfiles = state.profiles.filter((p) => p.role === 'faculty');
    const arjun = facultyProfiles[0];
    const priya = facultyProfiles[1];
    if (!arjun || !priya) throw new Error('Expected two faculty seed profiles');

    const arjunScope = getRoleScope(state, 'faculty', arjun.id);
    const priyaScope = getRoleScope(state, 'faculty', priya.id);

    const priyaSubmissions = getVisibleSubmissions(state, priyaScope);
    const foreignSubmission = priyaSubmissions.find(
      (s) => !getVisibleSubmissions(state, arjunScope).some((a) => a.id === s.id),
    );
    expect(foreignSubmission).toBeDefined();
    if (!foreignSubmission) return;

    expect(() =>
      saveSubmissionEvaluation(state, arjunScope, {
        submissionId: foreignSubmission.id,
        marks: 40,
        comments: 'Attempted cross-batch grade',
        annotation: serializeEvaluationAnnotation({
          version: 1,
          documentPath: foreignSubmission.storage_path,
          pageCount: 2,
          strokes: [],
          pins: [],
        }),
      }),
    ).toThrow(/assigned batches/i);
  });
});
