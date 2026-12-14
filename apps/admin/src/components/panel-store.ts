import type {
  AdminRoutePath,
  AiJobsRow,
  AnnouncementsRow,
  AssignmentsRow,
  AttemptsRow,
  AuditLogQueryParams,
  AuditLogRow,
  BatchCoursesRow,
  BatchesRow,
  CALevel,
  ChaptersRow,
  CouponItemsRow,
  CouponRedemptionsRow,
  CouponsRow,
  CourseCommercialMeta,
  CoursesRow,
  DevicesRow,
  DiscussionRepliesRow,
  DiscussionTopicsRow,
  EnrollmentsRow,
  EvaluationRequest,
  EvaluationsRow,
  FacultyBatchAssignmentsRow,
  InvoicesRow,
  LessonAssetsRow,
  LessonProgressRow,
  LessonsRow,
  LiveClassesRow,
  OptionsRow,
  OrdersRow,
  PaginatedResult,
  PaymentsRow,
  ProfilesRow,
  QuestionsRow,
  QuizQuestionsRow,
  QuizzesRow,
  ReferralsRow,
  ReferralProgramSettings,
  ResultsRow,
  RoleScopeContext,
  StudentAccountState,
  StudentListItem,
  StudentQueryParams,
  SubmissionsRow,
  ViolationsRow,
} from './contracts';
import {
  parseEvaluationAnnotation,
  serializeEvaluationAnnotation,
} from './evaluations/annotation-utils';

export class ConfirmationRequiredError extends Error {
  constructor(action: string) {
    super(`Explicit confirmation is required before executing ${action}.`);
    this.name = 'ConfirmationRequiredError';
  }
}

export class ScopeAuthorizationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ScopeAuthorizationError';
  }
}

export interface PanelStoreState {
  readonly profiles: readonly ProfilesRow[];
  readonly studentAccountStates: Readonly<Record<string, StudentAccountState>>;
  readonly courses: readonly CoursesRow[];
  readonly courseMeta: Readonly<Record<string, CourseCommercialMeta>>;
  readonly chapters: readonly ChaptersRow[];
  readonly lessons: readonly LessonsRow[];
  readonly lessonAssets: readonly LessonAssetsRow[];
  readonly batches: readonly BatchesRow[];
  readonly batchCourses: readonly BatchCoursesRow[];
  readonly facultyBatchAssignments: readonly FacultyBatchAssignmentsRow[];
  readonly enrollments: readonly EnrollmentsRow[];
  readonly lessonProgress: readonly LessonProgressRow[];
  readonly devices: readonly DevicesRow[];
  readonly quizzes: readonly QuizzesRow[];
  readonly questions: readonly QuestionsRow[];
  readonly options: readonly OptionsRow[];
  readonly quizQuestions: readonly QuizQuestionsRow[];
  readonly attempts: readonly AttemptsRow[];
  readonly results: readonly ResultsRow[];
  readonly violations: readonly ViolationsRow[];
  readonly assignments: readonly AssignmentsRow[];
  readonly submissions: readonly SubmissionsRow[];
  readonly evaluations: readonly EvaluationsRow[];
  readonly discussionTopics: readonly DiscussionTopicsRow[];
  readonly discussionReplies: readonly DiscussionRepliesRow[];
  readonly announcements: readonly AnnouncementsRow[];
  readonly coupons: readonly CouponsRow[];
  readonly couponItems: readonly CouponItemsRow[];
  readonly couponRedemptions: readonly CouponRedemptionsRow[];
  readonly orders: readonly OrdersRow[];
  readonly payments: readonly PaymentsRow[];
  readonly invoices: readonly InvoicesRow[];
  readonly liveClasses: readonly LiveClassesRow[];
  readonly referrals: readonly ReferralsRow[];
  readonly referralSettings: ReferralProgramSettings;
  readonly aiJobs: readonly AiJobsRow[];
  readonly auditLogs: readonly AuditLogRow[];
}

const FACULTY_ALLOWED_ROUTES: ReadonlySet<AdminRoutePath> = new Set([
  '/',
  '/batches',
  '/evaluations',
  '/doubts',
  '/live-classes',
]);

let idCounter = 1000;

function nextUuid(bucket: string): string {
  idCounter += 1;
  const prefix = bucket.slice(0, 8).padEnd(8, '0');
  const tail = String(idCounter).padStart(12, '0');
  return `${prefix}-0000-4000-8000-${tail}`;
}

function fixedUuid(group: number, seq: number): string {
  const g = String(group).padStart(8, '0');
  const s = String(seq).padStart(12, '0');
  return `${g}-0000-4000-8000-${s}`;
}

function assertConfirmed(confirmed: boolean, action: string): void {
  if (!confirmed) {
    throw new ConfirmationRequiredError(action);
  }
}

function appendAuditEntry(
  logs: readonly AuditLogRow[],
  input: {
    readonly actorId: string | null;
    readonly action: string;
    readonly targetTable: string;
    readonly targetId: string | null;
    readonly details: Record<string, unknown>;
    readonly createdAt?: string;
  },
): readonly AuditLogRow[] {
  const row: AuditLogRow = {
    id: nextUuid('99000000'),
    actor_id: input.actorId,
    action: input.action,
    target_table: input.targetTable,
    target_id: input.targetId,
    details: input.details,
    created_at: input.createdAt ?? new Date().toISOString(),
  };
  return [row, ...logs];
}

export function formatPaiseToInr(paise: number): string {
  if (paise <= 0) return 'Free';
  const rupees = paise / 100;
  const hasDecimals = paise % 100 !== 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(rupees);
}

export function formatUtcTimestamp(iso: string | null): string {
  if (!iso) return 'Lifetime / No expiry';
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return `${parsed.toISOString().slice(0, 16).replace('T', ' ')} UTC`;
}

/**
 * Checks whether a given panel route is accessible to the active role.
 */
export function isRouteAllowedForRole(route: AdminRoutePath, role: 'admin' | 'faculty'): boolean {
  if (role === 'admin') return true;
  return FACULTY_ALLOWED_ROUTES.has(route);
}

/**
 * Computes assigned batch and course IDs from `faculty_batch_assignments` and `batch_courses`.
 */
export function getRoleScope(
  state: PanelStoreState,
  role: 'admin' | 'faculty',
  facultyId?: string,
): RoleScopeContext {
  if (role === 'admin') {
    const adminProfile = state.profiles.find((p) => p.role === 'admin');
    return {
      role: 'admin',
      actorId: adminProfile?.id ?? fixedUuid(1, 1),
      actorName: adminProfile?.name ?? 'CA Institute Admin',
      assignedBatchIds: state.batches.map((b) => b.id),
      assignedCourseIds: state.courses.map((c) => c.id),
    };
  }

  const facultyProfiles = state.profiles.filter((p) => p.role === 'faculty');
  const activeFaculty = facultyProfiles.find((p) => p.id === facultyId) ?? facultyProfiles[0];
  const resolvedId = activeFaculty?.id ?? fixedUuid(1, 11);
  const assignedBatchIds = state.facultyBatchAssignments
    .filter((f) => f.faculty_id === resolvedId)
    .map((f) => f.batch_id);
  const batchSet = new Set(assignedBatchIds);
  const assignedCourseIds = Array.from(
    new Set(state.batchCourses.filter((bc) => batchSet.has(bc.batch_id)).map((bc) => bc.course_id)),
  );

  return {
    role: 'faculty',
    actorId: resolvedId,
    actorName: activeFaculty?.name ?? 'Faculty Member',
    assignedBatchIds,
    assignedCourseIds,
  };
}

export function canFacultyAccessBatch(scope: RoleScopeContext, batchId: string): boolean {
  if (scope.role === 'admin') return true;
  return scope.assignedBatchIds.includes(batchId);
}

export function canFacultyAccessCourse(
  state: PanelStoreState,
  scope: RoleScopeContext,
  courseId: string,
): boolean {
  if (scope.role === 'admin') return true;
  if (scope.assignedCourseIds.includes(courseId)) return true;
  const batchSet = new Set(scope.assignedBatchIds);
  return state.batchCourses.some((bc) => bc.course_id === courseId && batchSet.has(bc.batch_id));
}

export function getVisibleBatches(
  state: PanelStoreState,
  scope: RoleScopeContext,
): readonly BatchesRow[] {
  if (scope.role === 'admin') return state.batches;
  const allowed = new Set(scope.assignedBatchIds);
  return state.batches.filter((b) => allowed.has(b.id));
}

export function getVisibleSubmissions(
  state: PanelStoreState,
  scope: RoleScopeContext,
): readonly SubmissionsRow[] {
  if (scope.role === 'admin') return state.submissions;
  const allowedCourses = new Set(scope.assignedCourseIds);
  const allowedAssignmentIds = new Set(
    state.assignments.filter((a) => allowedCourses.has(a.course_id)).map((a) => a.id),
  );
  return state.submissions.filter((s) => allowedAssignmentIds.has(s.assignment_id));
}

export function getVisibleTopics(
  state: PanelStoreState,
  scope: RoleScopeContext,
): readonly DiscussionTopicsRow[] {
  if (scope.role === 'admin') return state.discussionTopics;
  const allowedCourses = new Set(scope.assignedCourseIds);
  const chapterCourseMap = new Map(state.chapters.map((c) => [c.id, c.course_id]));
  const lessonCourseMap = new Map(
    state.lessons.map((l) => [l.id, chapterCourseMap.get(l.chapter_id) ?? '']),
  );
  return state.discussionTopics.filter((t) =>
    allowedCourses.has(lessonCourseMap.get(t.lesson_id) ?? ''),
  );
}

export function getVisibleLiveClasses(
  state: PanelStoreState,
  scope: RoleScopeContext,
): readonly LiveClassesRow[] {
  if (scope.role === 'admin') return state.liveClasses;
  const allowedBatches = new Set(scope.assignedBatchIds);
  return state.liveClasses.filter((lc) => allowedBatches.has(lc.batch_id));
}

// --- Course Builder Mutations ---

export function createCourse(
  state: PanelStoreState,
  actorId: string,
  input: {
    readonly title: string;
    readonly description: string;
    readonly level: CALevel;
    readonly subject: string;
    readonly pricePaise: number;
    readonly defaultValidityDays: number | null;
    readonly defaultViewLimitPerLesson: number | null;
  },
): PanelStoreState {
  const title = input.title.trim();
  if (!title) return state;
  const id = nextUuid('20000000');
  const course: CoursesRow = {
    id,
    title,
    description: input.description.trim() || null,
    level: input.level,
    subject: input.subject.trim() || null,
    price_paise: Math.max(0, Math.trunc(input.pricePaise)),
    published: false,
    created_at: new Date().toISOString(),
  };
  return {
    ...state,
    courses: [...state.courses, course],
    courseMeta: {
      ...state.courseMeta,
      [id]: {
        courseId: id,
        defaultValidityDays: input.defaultValidityDays,
        defaultViewLimitPerLesson: input.defaultViewLimitPerLesson,
      },
    },
    auditLogs: appendAuditEntry(state.auditLogs, {
      actorId,
      action: 'course.create',
      targetTable: 'courses',
      targetId: id,
      details: { title, level: input.level, price_paise: course.price_paise },
    }),
  };
}

export function updateCourseSettings(
  state: PanelStoreState,
  actorId: string,
  courseId: string,
  patch: {
    readonly title: string;
    readonly description: string;
    readonly level: CALevel;
    readonly subject: string;
    readonly pricePaise: number;
    readonly defaultValidityDays: number | null;
    readonly defaultViewLimitPerLesson: number | null;
  },
): PanelStoreState {
  const existing = state.courses.find((c) => c.id === courseId);
  if (!existing) return state;
  const nextCourses = state.courses.map((c) =>
    c.id === courseId
      ? {
          ...c,
          title: patch.title.trim() || c.title,
          description: patch.description.trim() || null,
          level: patch.level,
          subject: patch.subject.trim() || null,
          price_paise: Math.max(0, Math.trunc(patch.pricePaise)),
        }
      : c,
  );
  return {
    ...state,
    courses: nextCourses,
    courseMeta: {
      ...state.courseMeta,
      [courseId]: {
        courseId,
        defaultValidityDays: patch.defaultValidityDays,
        defaultViewLimitPerLesson: patch.defaultViewLimitPerLesson,
      },
    },
    auditLogs: appendAuditEntry(state.auditLogs, {
      actorId,
      action: 'course.update',
      targetTable: 'courses',
      targetId: courseId,
      details: { title: patch.title, price_paise: patch.pricePaise },
    }),
  };
}

export function toggleCoursePublish(
  state: PanelStoreState,
  actorId: string,
  courseId: string,
  reason = 'Visibility updated',
): PanelStoreState {
  const target = state.courses.find((c) => c.id === courseId);
  if (!target) return state;
  const nextPublished = !target.published;
  return {
    ...state,
    courses: state.courses.map((c) => (c.id === courseId ? { ...c, published: nextPublished } : c)),
    auditLogs: appendAuditEntry(state.auditLogs, {
      actorId,
      action: nextPublished ? 'course.publish' : 'course.unpublish',
      targetTable: 'courses',
      targetId: courseId,
      details: { published: nextPublished, reason },
    }),
  };
}

export function deleteCourse(
  state: PanelStoreState,
  actorId: string,
  courseId: string,
  confirmed: boolean,
  reason: string,
): PanelStoreState {
  assertConfirmed(confirmed, 'course.delete');
  const target = state.courses.find((c) => c.id === courseId);
  if (!target) return state;
  const removedChapterIds = new Set(
    state.chapters.filter((c) => c.course_id === courseId).map((c) => c.id),
  );
  const removedLessonIds = new Set(
    state.lessons.filter((l) => removedChapterIds.has(l.chapter_id)).map((l) => l.id),
  );
  return {
    ...state,
    courses: state.courses.filter((c) => c.id !== courseId),
    chapters: state.chapters.filter((c) => c.course_id !== courseId),
    lessons: state.lessons.filter((l) => !removedChapterIds.has(l.chapter_id)),
    lessonAssets: state.lessonAssets.filter((a) => !removedLessonIds.has(a.lesson_id)),
    batchCourses: state.batchCourses.filter((bc) => bc.course_id !== courseId),
    auditLogs: appendAuditEntry(state.auditLogs, {
      actorId,
      action: 'course.delete',
      targetTable: 'courses',
      targetId: courseId,
      details: { title: target.title, reason },
    }),
  };
}

export function addChapter(
  state: PanelStoreState,
  courseId: string,
  title: string,
): PanelStoreState {
  const trimmed = title.trim();
  if (!trimmed) return state;
  const existingCount = state.chapters.filter((c) => c.course_id === courseId).length;
  const chapter: ChaptersRow = {
    id: nextUuid('21000000'),
    course_id: courseId,
    title: trimmed,
    position: existingCount,
  };
  return { ...state, chapters: [...state.chapters, chapter] };
}

export function reorderChapters(
  state: PanelStoreState,
  courseId: string,
  orderedChapterIds: readonly string[],
): PanelStoreState {
  const rankMap = new Map(orderedChapterIds.map((id, idx) => [id, idx]));
  const courseChapters = state.chapters
    .filter((c) => c.course_id === courseId)
    .sort((a, b) => {
      const ra = rankMap.get(a.id) ?? Number.MAX_SAFE_INTEGER;
      const rb = rankMap.get(b.id) ?? Number.MAX_SAFE_INTEGER;
      return ra === rb ? a.position - b.position : ra - rb;
    });
  const normalizedPositions = new Map(courseChapters.map((c, idx) => [c.id, idx]));
  return {
    ...state,
    chapters: state.chapters.map((c) =>
      c.course_id === courseId
        ? { ...c, position: normalizedPositions.get(c.id) ?? c.position }
        : c,
    ),
  };
}

export function moveChapter(
  state: PanelStoreState,
  courseId: string,
  chapterId: string,
  direction: 'up' | 'down',
): PanelStoreState {
  const sorted = state.chapters
    .filter((c) => c.course_id === courseId)
    .sort((a, b) => a.position - b.position);
  const idx = sorted.findIndex((c) => c.id === chapterId);
  const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
  if (idx < 0 || targetIdx < 0 || targetIdx >= sorted.length) return state;
  const reordered = [...sorted];
  const current = reordered[idx];
  const neighbor = reordered[targetIdx];
  if (!current || !neighbor) return state;
  reordered[idx] = neighbor;
  reordered[targetIdx] = current;
  return reorderChapters(
    state,
    courseId,
    reordered.map((c) => c.id),
  );
}

export function deleteChapter(
  state: PanelStoreState,
  actorId: string,
  chapterId: string,
  confirmed: boolean,
  reason: string,
): PanelStoreState {
  assertConfirmed(confirmed, 'chapter.delete');
  const chapter = state.chapters.find((c) => c.id === chapterId);
  if (!chapter) return state;
  const removedLessons = new Set(
    state.lessons.filter((l) => l.chapter_id === chapterId).map((l) => l.id),
  );
  const remaining = state.chapters.filter((c) => c.id !== chapterId);
  const reindexed = reorderChapters(
    {
      ...state,
      chapters: remaining,
      lessons: state.lessons.filter((l) => l.chapter_id !== chapterId),
      lessonAssets: state.lessonAssets.filter((a) => !removedLessons.has(a.lesson_id)),
      auditLogs: appendAuditEntry(state.auditLogs, {
        actorId,
        action: 'chapter.delete',
        targetTable: 'chapters',
        targetId: chapterId,
        details: { title: chapter.title, reason },
      }),
    },
    chapter.course_id,
    remaining
      .filter((c) => c.course_id === chapter.course_id)
      .sort((a, b) => a.position - b.position)
      .map((c) => c.id),
  );
  return reindexed;
}

export function addLesson(
  state: PanelStoreState,
  chapterId: string,
  title: string,
): PanelStoreState {
  const trimmed = title.trim();
  if (!trimmed) return state;
  const count = state.lessons.filter((l) => l.chapter_id === chapterId).length;
  const lesson: LessonsRow = {
    id: nextUuid('22000000'),
    chapter_id: chapterId,
    title: trimmed,
    position: count,
    is_preview: false,
    published: true,
  };
  return { ...state, lessons: [...state.lessons, lesson] };
}

export function reorderLessons(
  state: PanelStoreState,
  chapterId: string,
  orderedLessonIds: readonly string[],
): PanelStoreState {
  const rankMap = new Map(orderedLessonIds.map((id, idx) => [id, idx]));
  const chapterLessons = state.lessons
    .filter((l) => l.chapter_id === chapterId)
    .sort((a, b) => {
      const ra = rankMap.get(a.id) ?? Number.MAX_SAFE_INTEGER;
      const rb = rankMap.get(b.id) ?? Number.MAX_SAFE_INTEGER;
      return ra === rb ? a.position - b.position : ra - rb;
    });
  const posMap = new Map(chapterLessons.map((l, idx) => [l.id, idx]));
  return {
    ...state,
    lessons: state.lessons.map((l) =>
      l.chapter_id === chapterId ? { ...l, position: posMap.get(l.id) ?? l.position } : l,
    ),
  };
}

export function moveLesson(
  state: PanelStoreState,
  chapterId: string,
  lessonId: string,
  direction: 'up' | 'down',
): PanelStoreState {
  const sorted = state.lessons
    .filter((l) => l.chapter_id === chapterId)
    .sort((a, b) => a.position - b.position);
  const idx = sorted.findIndex((l) => l.id === lessonId);
  const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
  if (idx < 0 || targetIdx < 0 || targetIdx >= sorted.length) return state;
  const reordered = [...sorted];
  const current = reordered[idx];
  const neighbor = reordered[targetIdx];
  if (!current || !neighbor) return state;
  reordered[idx] = neighbor;
  reordered[targetIdx] = current;
  return reorderLessons(
    state,
    chapterId,
    reordered.map((l) => l.id),
  );
}

export function toggleLessonFlags(
  state: PanelStoreState,
  lessonId: string,
  patch: { readonly is_preview?: boolean; readonly published?: boolean },
): PanelStoreState {
  return {
    ...state,
    lessons: state.lessons.map((l) =>
      l.id === lessonId
        ? {
            ...l,
            is_preview: patch.is_preview ?? l.is_preview,
            published: patch.published ?? l.published,
          }
        : l,
    ),
  };
}

export function upsertLessonAssets(
  state: PanelStoreState,
  lessonId: string,
  assets: {
    readonly videoRef: string;
    readonly pdfRef: string;
    readonly pdfTitle: string;
  },
): PanelStoreState {
  const others = state.lessonAssets.filter((a) => a.lesson_id !== lessonId);
  const next: LessonAssetsRow[] = [...others];
  const video = assets.videoRef.trim();
  const pdf = assets.pdfRef.trim();
  if (video) {
    next.push({
      id: nextUuid('23000000'),
      lesson_id: lessonId,
      kind: 'video',
      provider_ref: video,
      title: 'VdoCipher DRM Lecture',
      position: 0,
    });
  }
  if (pdf) {
    next.push({
      id: nextUuid('23000000'),
      lesson_id: lessonId,
      kind: 'pdf',
      provider_ref: pdf,
      title: assets.pdfTitle.trim() || 'Lecture Notes PDF',
      position: 1,
    });
  }
  return { ...state, lessonAssets: next };
}

export function deleteLesson(
  state: PanelStoreState,
  actorId: string,
  lessonId: string,
  confirmed: boolean,
  reason: string,
): PanelStoreState {
  assertConfirmed(confirmed, 'lesson.delete');
  const target = state.lessons.find((l) => l.id === lessonId);
  if (!target) return state;
  const remaining = state.lessons.filter((l) => l.id !== lessonId);
  return reorderLessons(
    {
      ...state,
      lessons: remaining,
      lessonAssets: state.lessonAssets.filter((a) => a.lesson_id !== lessonId),
      auditLogs: appendAuditEntry(state.auditLogs, {
        actorId,
        action: 'lesson.delete',
        targetTable: 'lessons',
        targetId: lessonId,
        details: { title: target.title, reason },
      }),
    },
    target.chapter_id,
    remaining
      .filter((l) => l.chapter_id === target.chapter_id)
      .sort((a, b) => a.position - b.position)
      .map((l) => l.id),
  );
}

// --- Batch Mutations ---

export function createBatch(
  state: PanelStoreState,
  actorId: string,
  input: {
    readonly title: string;
    readonly startsAt: string | null;
    readonly endsAt: string | null;
    readonly pricePaise: number;
  },
): PanelStoreState {
  const title = input.title.trim();
  if (!title) return state;
  const id = nextUuid('30000000');
  const batch: BatchesRow = {
    id,
    title,
    starts_at: input.startsAt,
    ends_at: input.endsAt,
    published: false,
    price_paise: Math.max(0, Math.trunc(input.pricePaise)),
  };
  return {
    ...state,
    batches: [...state.batches, batch],
    auditLogs: appendAuditEntry(state.auditLogs, {
      actorId,
      action: 'batch.create',
      targetTable: 'batches',
      targetId: id,
      details: { title, price_paise: batch.price_paise },
    }),
  };
}

export function toggleBatchPublish(state: PanelStoreState, batchId: string): PanelStoreState {
  return {
    ...state,
    batches: state.batches.map((b) => (b.id === batchId ? { ...b, published: !b.published } : b)),
  };
}

export function assignCourseToBatch(
  state: PanelStoreState,
  batchId: string,
  courseId: string,
): PanelStoreState {
  if (state.batchCourses.some((bc) => bc.batch_id === batchId && bc.course_id === courseId)) {
    return state;
  }
  return {
    ...state,
    batchCourses: [...state.batchCourses, { batch_id: batchId, course_id: courseId }],
  };
}

export function removeCourseFromBatch(
  state: PanelStoreState,
  batchId: string,
  courseId: string,
): PanelStoreState {
  return {
    ...state,
    batchCourses: state.batchCourses.filter(
      (bc) => !(bc.batch_id === batchId && bc.course_id === courseId),
    ),
  };
}

export function assignFacultyToBatch(
  state: PanelStoreState,
  actorId: string,
  batchId: string,
  facultyId: string,
): PanelStoreState {
  if (
    state.facultyBatchAssignments.some(
      (fa) => fa.batch_id === batchId && fa.faculty_id === facultyId,
    )
  ) {
    return state;
  }
  return {
    ...state,
    facultyBatchAssignments: [
      ...state.facultyBatchAssignments,
      { batch_id: batchId, faculty_id: facultyId },
    ],
    auditLogs: appendAuditEntry(state.auditLogs, {
      actorId,
      action: 'faculty_batch.assign',
      targetTable: 'faculty_batch_assignments',
      targetId: batchId,
      details: { faculty_id: facultyId },
    }),
  };
}

export function removeFacultyFromBatch(
  state: PanelStoreState,
  actorId: string,
  batchId: string,
  facultyId: string,
): PanelStoreState {
  return {
    ...state,
    facultyBatchAssignments: state.facultyBatchAssignments.filter(
      (fa) => !(fa.batch_id === batchId && fa.faculty_id === facultyId),
    ),
    auditLogs: appendAuditEntry(state.auditLogs, {
      actorId,
      action: 'faculty_batch.unassign',
      targetTable: 'faculty_batch_assignments',
      targetId: batchId,
      details: { faculty_id: facultyId },
    }),
  };
}

// --- Student Pagination & Destructive Operations ---

function isEnrollmentActive(row: EnrollmentsRow, nowMs: number): boolean {
  if (row.revoked_at !== null) return false;
  if (row.valid_until === null) return true;
  return new Date(row.valid_until).getTime() > nowMs;
}

export function queryStudentsPage(
  state: PanelStoreState,
  params: StudentQueryParams,
  nowMs = Date.now(),
): PaginatedResult<StudentListItem> {
  const safePageSize = Math.min(100, Math.max(1, Math.trunc(params.pageSize)));
  const q = params.search.trim().toLowerCase();

  const enrollmentsByStudent = new Map<string, EnrollmentsRow[]>();
  for (const enr of state.enrollments) {
    const arr = enrollmentsByStudent.get(enr.student_id) ?? [];
    arr.push(enr);
    enrollmentsByStudent.set(enr.student_id, arr);
  }

  const devicesByStudent = new Map<string, DevicesRow[]>();
  for (const dev of state.devices) {
    const arr = devicesByStudent.get(dev.student_id) ?? [];
    arr.push(dev);
    devicesByStudent.set(dev.student_id, arr);
  }

  const studentRows = state.profiles.filter((p) => p.role === 'student');
  const items: StudentListItem[] = [];

  for (const profile of studentRows) {
    if (q) {
      const matchesName = profile.name.toLowerCase().includes(q);
      const matchesEmail = (profile.email ?? '').toLowerCase().includes(q);
      const matchesPhone = (profile.phone ?? '').toLowerCase().includes(q);
      if (!matchesName && !matchesEmail && !matchesPhone) continue;
    }

    const enrollments = enrollmentsByStudent.get(profile.id) ?? [];
    if (params.batchId && !enrollments.some((e) => e.batch_id === params.batchId)) {
      continue;
    }

    const accountState = state.studentAccountStates[profile.id] ?? {
      studentId: profile.id,
      isBlocked: false,
      blockedReason: null,
      blockedAt: null,
    };
    const activeEnrollments = enrollments.filter((e) => isEnrollmentActive(e, nowMs));
    const devices = devicesByStudent.get(profile.id) ?? [];
    const activeDeviceCount = devices.filter((d) => d.revoked_at === null).length;

    const hasExpiredOnly =
      !accountState.isBlocked && enrollments.length > 0 && activeEnrollments.length === 0;

    if (params.status === 'blocked' && !accountState.isBlocked) continue;
    if (params.status === 'active' && (accountState.isBlocked || activeEnrollments.length === 0)) {
      continue;
    }
    if (params.status === 'expired' && !hasExpiredOnly) continue;

    const latestValidUntil =
      enrollments
        .map((e) => e.valid_until)
        .filter((v): v is string => v !== null)
        .sort()
        .at(-1) ?? null;

    items.push({
      profile,
      accountState,
      enrollments,
      activeEnrollmentCount: activeEnrollments.length,
      devices,
      activeDeviceCount,
      latestValidUntil,
    });
  }

  const totalCount = items.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / safePageSize));
  const safePage = Math.min(totalPages, Math.max(1, Math.trunc(params.page)));
  const start = (safePage - 1) * safePageSize;

  return {
    items: items.slice(start, start + safePageSize),
    totalCount,
    page: safePage,
    pageSize: safePageSize,
    totalPages,
    hasPreviousPage: safePage > 1,
    hasNextPage: safePage < totalPages,
  };
}

export function blockStudent(
  state: PanelStoreState,
  actorId: string,
  studentId: string,
  confirmed: boolean,
  reason: string,
): PanelStoreState {
  assertConfirmed(confirmed, 'student.block');
  const nowIso = new Date().toISOString();
  return {
    ...state,
    studentAccountStates: {
      ...state.studentAccountStates,
      [studentId]: {
        studentId,
        isBlocked: true,
        blockedReason: reason.trim() || 'Administrative block',
        blockedAt: nowIso,
      },
    },
    auditLogs: appendAuditEntry(state.auditLogs, {
      actorId,
      action: 'student.block',
      targetTable: 'profiles',
      targetId: studentId,
      details: { reason: reason.trim() || 'Administrative block' },
      createdAt: nowIso,
    }),
  };
}

export function unblockStudent(
  state: PanelStoreState,
  actorId: string,
  studentId: string,
  confirmed: boolean,
  reason: string,
): PanelStoreState {
  assertConfirmed(confirmed, 'student.unblock');
  return {
    ...state,
    studentAccountStates: {
      ...state.studentAccountStates,
      [studentId]: {
        studentId,
        isBlocked: false,
        blockedReason: null,
        blockedAt: null,
      },
    },
    auditLogs: appendAuditEntry(state.auditLogs, {
      actorId,
      action: 'student.unblock',
      targetTable: 'profiles',
      targetId: studentId,
      details: { reason: reason.trim() || 'Account restored' },
    }),
  };
}

export function resetStudentDevices(
  state: PanelStoreState,
  actorId: string,
  studentId: string,
  confirmed: boolean,
  reason: string,
  nowIso = new Date().toISOString(),
): PanelStoreState {
  assertConfirmed(confirmed, 'device.reset');
  let revokedCount = 0;
  const nextDevices = state.devices.map((d) => {
    if (d.student_id === studentId && d.revoked_at === null) {
      revokedCount += 1;
      return { ...d, revoked_at: nowIso };
    }
    return d;
  });

  return {
    ...state,
    devices: nextDevices,
    auditLogs: appendAuditEntry(state.auditLogs, {
      actorId,
      action: 'device.reset',
      targetTable: 'devices',
      targetId: studentId,
      details: { revokedCount, reason: reason.trim() || 'Device limit reset' },
      createdAt: nowIso,
    }),
  };
}

export function extendStudentValidity(
  state: PanelStoreState,
  actorId: string,
  studentId: string,
  days: number,
  confirmed: boolean,
  reason: string,
): PanelStoreState {
  assertConfirmed(confirmed, 'enrollment.extend_validity');
  const safeDays = Math.max(1, Math.trunc(days));
  const msDelta = safeDays * 86_400_000;
  const nowMs = Date.now();
  let updatedCount = 0;

  const nextEnrollments = state.enrollments.map((enr) => {
    if (enr.student_id !== studentId || enr.revoked_at !== null) return enr;
    updatedCount += 1;
    const baseMs = enr.valid_until ? Math.max(nowMs, new Date(enr.valid_until).getTime()) : nowMs;
    return { ...enr, valid_until: new Date(baseMs + msDelta).toISOString() };
  });

  return {
    ...state,
    enrollments: nextEnrollments,
    auditLogs: appendAuditEntry(state.auditLogs, {
      actorId,
      action: 'enrollment.extend_validity',
      targetTable: 'enrollments',
      targetId: studentId,
      details: { daysAdded: safeDays, updatedEnrollments: updatedCount, reason },
    }),
  };
}

export function revokeEnrollment(
  state: PanelStoreState,
  actorId: string,
  enrollmentId: string,
  confirmed: boolean,
  reason: string,
): PanelStoreState {
  assertConfirmed(confirmed, 'enrollment.revoke');
  const nowIso = new Date().toISOString();
  return {
    ...state,
    enrollments: state.enrollments.map((enr) =>
      enr.id === enrollmentId ? { ...enr, revoked_at: nowIso } : enr,
    ),
    auditLogs: appendAuditEntry(state.auditLogs, {
      actorId,
      action: 'enrollment.revoke',
      targetTable: 'enrollments',
      targetId: enrollmentId,
      details: { reason: reason.trim() || 'Revoked by admin' },
      createdAt: nowIso,
    }),
  };
}

export function createManualEnrollment(
  state: PanelStoreState,
  actorId: string,
  input: {
    readonly studentId: string;
    readonly courseId?: string;
    readonly batchId?: string;
    readonly validityDays: number | null;
    readonly viewLimitPerLesson: number | null;
  },
  confirmed: boolean,
  reason: string,
): PanelStoreState {
  assertConfirmed(confirmed, 'enrollment.manual_create');
  const hasCourse = Boolean(input.courseId);
  const hasBatch = Boolean(input.batchId);
  if (hasCourse === hasBatch) {
    throw new Error('Manual enrolment requires exactly one courseId or batchId.');
  }
  const now = new Date();
  const validUntil =
    input.validityDays !== null && input.validityDays > 0
      ? new Date(now.getTime() + input.validityDays * 86_400_000).toISOString()
      : null;
  const id = nextUuid('40000000');
  const row: EnrollmentsRow = {
    id,
    student_id: input.studentId,
    course_id: input.courseId ?? null,
    batch_id: input.batchId ?? null,
    source: 'manual',
    valid_until: validUntil,
    view_limit_per_lesson: input.viewLimitPerLesson,
    revoked_at: null,
    created_at: now.toISOString(),
  };
  return {
    ...state,
    enrollments: [row, ...state.enrollments],
    auditLogs: appendAuditEntry(state.auditLogs, {
      actorId,
      action: 'enrollment.manual_create',
      targetTable: 'enrollments',
      targetId: id,
      details: {
        student_id: input.studentId,
        course_id: row.course_id,
        batch_id: row.batch_id,
        valid_until: validUntil,
        view_limit_per_lesson: row.view_limit_per_lesson,
        reason,
      },
    }),
  };
}

// --- Exams & Question Bank ---

export function createQuiz(
  state: PanelStoreState,
  actorId: string,
  input: {
    readonly courseId: string;
    readonly title: string;
    readonly kind: 'quiz' | 'mock';
    readonly durationMinutes: number;
    readonly maxAttempts: number;
    readonly passingPercent: number;
    readonly negativeMarks: number;
    readonly shuffleQuestions: boolean;
    readonly showAnswersAfterClose: boolean;
    readonly enforceFullscreen: boolean;
    readonly maxViolations: number | null;
    readonly startsAt: string | null;
    readonly endsAt: string | null;
  },
): PanelStoreState {
  const title = input.title.trim();
  if (!title) return state;
  const id = nextUuid('50000000');
  const quiz: QuizzesRow = {
    id,
    course_id: input.courseId,
    title,
    kind: input.kind,
    duration_seconds: Math.max(1, Math.trunc(input.durationMinutes)) * 60,
    max_attempts: Math.max(1, Math.trunc(input.maxAttempts)),
    passing_percent: Math.min(100, Math.max(0, input.passingPercent)),
    negative_marks: Math.max(0, Math.trunc(input.negativeMarks)),
    shuffle_questions: input.shuffleQuestions,
    show_answers_after_close: input.showAnswersAfterClose,
    enforce_fullscreen: input.enforceFullscreen,
    max_violations: input.enforceFullscreen ? input.maxViolations : null,
    starts_at: input.startsAt,
    ends_at: input.endsAt,
    published: false,
  };
  return {
    ...state,
    quizzes: [...state.quizzes, quiz],
    auditLogs: appendAuditEntry(state.auditLogs, {
      actorId,
      action: 'quiz.create',
      targetTable: 'quizzes',
      targetId: id,
      details: { title, kind: input.kind, negative_marks: quiz.negative_marks },
    }),
  };
}

export function toggleQuizPublish(state: PanelStoreState, quizId: string): PanelStoreState {
  return {
    ...state,
    quizzes: state.quizzes.map((q) => (q.id === quizId ? { ...q, published: !q.published } : q)),
  };
}

export function deleteQuiz(
  state: PanelStoreState,
  actorId: string,
  quizId: string,
  confirmed: boolean,
  reason: string,
): PanelStoreState {
  assertConfirmed(confirmed, 'quiz.delete');
  const target = state.quizzes.find((q) => q.id === quizId);
  if (!target) return state;
  return {
    ...state,
    quizzes: state.quizzes.filter((q) => q.id !== quizId),
    quizQuestions: state.quizQuestions.filter((qq) => qq.quiz_id !== quizId),
    auditLogs: appendAuditEntry(state.auditLogs, {
      actorId,
      action: 'quiz.delete',
      targetTable: 'quizzes',
      targetId: quizId,
      details: { title: target.title, reason },
    }),
  };
}

export function addQuestionToQuiz(
  state: PanelStoreState,
  quizId: string,
  input: {
    readonly body: string;
    readonly kind: 'single' | 'multiple';
    readonly explanation: string;
    readonly marks: number;
    readonly options: readonly { readonly body: string; readonly isCorrect: boolean }[];
  },
): PanelStoreState {
  const body = input.body.trim();
  const validOptions = input.options.filter((o) => o.body.trim().length > 0);
  if (!body || validOptions.length < 2) return state;

  const questionId = nextUuid('51000000');
  const question: QuestionsRow = {
    id: questionId,
    body,
    kind: input.kind,
    explanation: input.explanation.trim() || null,
    default_marks: Math.max(1, Math.trunc(input.marks)),
  };
  const newOptions: OptionsRow[] = validOptions.map((opt, idx) => ({
    id: nextUuid('52000000'),
    question_id: questionId,
    body: opt.body.trim(),
    is_correct: opt.isCorrect,
    position: idx,
  }));
  const existingPos = state.quizQuestions.filter((qq) => qq.quiz_id === quizId).length;
  const mapping: QuizQuestionsRow = {
    quiz_id: quizId,
    question_id: questionId,
    position: existingPos,
    marks: question.default_marks,
  };

  return {
    ...state,
    questions: [...state.questions, question],
    options: [...state.options, ...newOptions],
    quizQuestions: [...state.quizQuestions, mapping],
  };
}

export function deleteQuestionFromQuiz(
  state: PanelStoreState,
  actorId: string,
  quizId: string,
  questionId: string,
  confirmed: boolean,
  reason: string,
): PanelStoreState {
  assertConfirmed(confirmed, 'question.delete');
  const remainingMappings = state.quizQuestions
    .filter((qq) => !(qq.quiz_id === quizId && qq.question_id === questionId))
    .map((qq, idx) => (qq.quiz_id === quizId ? { ...qq, position: idx } : qq));
  return {
    ...state,
    quizQuestions: remainingMappings,
    auditLogs: appendAuditEntry(state.auditLogs, {
      actorId,
      action: 'question.delete',
      targetTable: 'quiz_questions',
      targetId: questionId,
      details: { quiz_id: quizId, reason },
    }),
  };
}

// --- Evaluations & PDF Annotations ---

export function saveSubmissionEvaluation(
  state: PanelStoreState,
  scope: RoleScopeContext,
  request: EvaluationRequest,
): PanelStoreState {
  const submission = state.submissions.find((s) => s.id === request.submissionId);
  if (!submission) {
    throw new Error('Submission not found.');
  }
  const assignment = state.assignments.find((a) => a.id === submission.assignment_id);
  if (!assignment || !canFacultyAccessCourse(state, scope, assignment.course_id)) {
    throw new ScopeAuthorizationError(
      'Faculty cannot evaluate submissions outside their assigned batches.',
    );
  }

  const nowIso = new Date().toISOString();
  const parsedAnnotation = parseEvaluationAnnotation(request.annotation, submission.storage_path);
  const serializedAnnotation = serializeEvaluationAnnotation({
    ...parsedAnnotation,
    // Keep original submission.storage_path immutable.
    documentPath: submission.storage_path,
  });

  const nextEval: EvaluationsRow = {
    submission_id: submission.id,
    faculty_id: scope.actorId,
    marks: Math.max(0, Math.trunc(request.marks)),
    comments: request.comments?.trim() || null,
    annotation: serializedAnnotation,
    evaluated_at: nowIso,
  };

  const hasExisting = state.evaluations.some((e) => e.submission_id === submission.id);
  return {
    ...state,
    submissions: state.submissions.map((s) =>
      s.id === submission.id ? { ...s, status: 'evaluated' } : s,
    ),
    evaluations: hasExisting
      ? state.evaluations.map((e) => (e.submission_id === submission.id ? nextEval : e))
      : [nextEval, ...state.evaluations],
    auditLogs: appendAuditEntry(state.auditLogs, {
      actorId: scope.actorId,
      action: 'evaluation.save',
      targetTable: 'evaluations',
      targetId: submission.id,
      details: {
        marks: nextEval.marks,
        documentPath: submission.storage_path,
        strokeCount: parsedAnnotation.strokes.length,
        pinCount: parsedAnnotation.pins.length,
      },
      createdAt: nowIso,
    }),
  };
}

// --- Doubts ---

export function replyToDoubtTopic(
  state: PanelStoreState,
  scope: RoleScopeContext,
  topicId: string,
  body: string,
): PanelStoreState {
  const trimmed = body.trim();
  if (!trimmed) return state;
  const visible = getVisibleTopics(state, scope);
  if (!visible.some((t) => t.id === topicId)) {
    throw new ScopeAuthorizationError(
      'Faculty cannot reply to doubts outside their assigned batches.',
    );
  }
  const reply: DiscussionRepliesRow = {
    id: nextUuid('61000000'),
    topic_id: topicId,
    author_id: scope.actorId,
    body: trimmed,
    created_at: new Date().toISOString(),
  };
  return { ...state, discussionReplies: [...state.discussionReplies, reply] };
}

// --- Announcements ---

export function createAnnouncement(
  state: PanelStoreState,
  actorId: string,
  input: {
    readonly batchId: string | null;
    readonly title: string;
    readonly body: string;
    readonly publishNow: boolean;
  },
): PanelStoreState {
  const title = input.title.trim();
  const body = input.body.trim();
  if (!title || !body) return state;
  const nowIso = new Date().toISOString();
  const id = nextUuid('62000000');
  const row: AnnouncementsRow = {
    id,
    batch_id: input.batchId,
    title,
    body,
    published_at: input.publishNow ? nowIso : null,
    created_at: nowIso,
  };
  return {
    ...state,
    announcements: [row, ...state.announcements],
    auditLogs: appendAuditEntry(state.auditLogs, {
      actorId,
      action: 'announcement.create',
      targetTable: 'announcements',
      targetId: id,
      details: { title, batch_id: input.batchId, published: input.publishNow },
    }),
  };
}

export function publishAnnouncement(
  state: PanelStoreState,
  announcementId: string,
): PanelStoreState {
  const nowIso = new Date().toISOString();
  return {
    ...state,
    announcements: state.announcements.map((a) =>
      a.id === announcementId ? { ...a, published_at: nowIso } : a,
    ),
  };
}

export function deleteAnnouncement(
  state: PanelStoreState,
  actorId: string,
  announcementId: string,
  confirmed: boolean,
  reason: string,
): PanelStoreState {
  assertConfirmed(confirmed, 'announcement.delete');
  const existing = state.announcements.find((a) => a.id === announcementId);
  if (!existing) return state;
  return {
    ...state,
    announcements: state.announcements.filter((a) => a.id !== announcementId),
    auditLogs: appendAuditEntry(state.auditLogs, {
      actorId,
      action: 'announcement.delete',
      targetTable: 'announcements',
      targetId: announcementId,
      details: { title: existing.title, reason },
    }),
  };
}

// --- Live Classes ---

export function createLiveClass(
  state: PanelStoreState,
  scope: RoleScopeContext,
  input: {
    readonly batchId: string;
    readonly title: string;
    readonly startsAt: string;
    readonly endsAt: string;
    readonly meetUrl: string;
    readonly recordingLessonId: string | null;
  },
): PanelStoreState {
  if (!canFacultyAccessBatch(scope, input.batchId)) {
    throw new ScopeAuthorizationError('Faculty cannot schedule classes outside assigned batches.');
  }
  const title = input.title.trim();
  const meetUrl = input.meetUrl.trim();
  if (!title || !meetUrl) return state;
  const id = nextUuid('63000000');
  const row: LiveClassesRow = {
    id,
    batch_id: input.batchId,
    title,
    starts_at: input.startsAt,
    ends_at: input.endsAt,
    meet_url: meetUrl,
    recording_lesson_id: input.recordingLessonId,
  };
  return {
    ...state,
    liveClasses: [row, ...state.liveClasses],
    auditLogs: appendAuditEntry(state.auditLogs, {
      actorId: scope.actorId,
      action: 'live_class.create',
      targetTable: 'live_classes',
      targetId: id,
      details: { batch_id: input.batchId, title },
    }),
  };
}

export function attachRecordingLesson(
  state: PanelStoreState,
  scope: RoleScopeContext,
  liveClassId: string,
  lessonId: string | null,
): PanelStoreState {
  const existing = state.liveClasses.find((lc) => lc.id === liveClassId);
  if (!existing) return state;
  if (!canFacultyAccessBatch(scope, existing.batch_id)) {
    throw new ScopeAuthorizationError('Faculty cannot update classes outside assigned batches.');
  }
  return {
    ...state,
    liveClasses: state.liveClasses.map((lc) =>
      lc.id === liveClassId ? { ...lc, recording_lesson_id: lessonId } : lc,
    ),
    auditLogs: appendAuditEntry(state.auditLogs, {
      actorId: scope.actorId,
      action: 'live_class.attach_recording',
      targetTable: 'live_classes',
      targetId: liveClassId,
      details: { recording_lesson_id: lessonId },
    }),
  };
}

export function deleteLiveClass(
  state: PanelStoreState,
  scope: RoleScopeContext,
  liveClassId: string,
  confirmed: boolean,
  reason: string,
): PanelStoreState {
  assertConfirmed(confirmed, 'live_class.delete');
  const existing = state.liveClasses.find((lc) => lc.id === liveClassId);
  if (!existing) return state;
  if (!canFacultyAccessBatch(scope, existing.batch_id)) {
    throw new ScopeAuthorizationError('Faculty cannot cancel classes outside assigned batches.');
  }
  return {
    ...state,
    liveClasses: state.liveClasses.filter((lc) => lc.id !== liveClassId),
    auditLogs: appendAuditEntry(state.auditLogs, {
      actorId: scope.actorId,
      action: 'live_class.delete',
      targetTable: 'live_classes',
      targetId: liveClassId,
      details: { title: existing.title, reason },
    }),
  };
}

// --- Coupons ---

export function createCoupon(
  state: PanelStoreState,
  actorId: string,
  input: {
    readonly code: string;
    readonly discountType: 'percent' | 'fixed';
    readonly discountValue: number;
    readonly usageLimit: number | null;
    readonly expiresAt: string | null;
    readonly courseIds: readonly string[];
    readonly batchIds: readonly string[];
  },
): PanelStoreState {
  const code = input.code.trim().toUpperCase();
  if (!code) return state;
  const id = nextUuid('70000000');
  const coupon: CouponsRow = {
    id,
    code,
    discount_type: input.discountType,
    discount_value: Math.max(1, Math.trunc(input.discountValue)),
    expires_at: input.expiresAt,
    usage_limit: input.usageLimit,
    enabled: true,
  };
  const items: CouponItemsRow[] = [
    ...input.courseIds.map((courseId) => ({
      id: nextUuid('71000000'),
      coupon_id: id,
      course_id: courseId,
      batch_id: null,
    })),
    ...input.batchIds.map((batchId) => ({
      id: nextUuid('71000000'),
      coupon_id: id,
      course_id: null,
      batch_id: batchId,
    })),
  ];
  return {
    ...state,
    coupons: [coupon, ...state.coupons],
    couponItems: [...state.couponItems, ...items],
    auditLogs: appendAuditEntry(state.auditLogs, {
      actorId,
      action: 'coupon.create',
      targetTable: 'coupons',
      targetId: id,
      details: { code, discount_type: coupon.discount_type, discount_value: coupon.discount_value },
    }),
  };
}

export function toggleCouponEnabled(
  state: PanelStoreState,
  actorId: string,
  couponId: string,
  confirmed: boolean,
  reason: string,
): PanelStoreState {
  assertConfirmed(confirmed, 'coupon.toggle');
  const target = state.coupons.find((c) => c.id === couponId);
  if (!target) return state;
  const nextEnabled = !target.enabled;
  return {
    ...state,
    coupons: state.coupons.map((c) => (c.id === couponId ? { ...c, enabled: nextEnabled } : c)),
    auditLogs: appendAuditEntry(state.auditLogs, {
      actorId,
      action: nextEnabled ? 'coupon.enable' : 'coupon.disable',
      targetTable: 'coupons',
      targetId: couponId,
      details: { code: target.code, enabled: nextEnabled, reason },
    }),
  };
}

export function deleteCoupon(
  state: PanelStoreState,
  actorId: string,
  couponId: string,
  confirmed: boolean,
  reason: string,
): PanelStoreState {
  assertConfirmed(confirmed, 'coupon.delete');
  const target = state.coupons.find((c) => c.id === couponId);
  if (!target) return state;
  return {
    ...state,
    coupons: state.coupons.filter((c) => c.id !== couponId),
    couponItems: state.couponItems.filter((ci) => ci.coupon_id !== couponId),
    auditLogs: appendAuditEntry(state.auditLogs, {
      actorId,
      action: 'coupon.delete',
      targetTable: 'coupons',
      targetId: couponId,
      details: { code: target.code, reason },
    }),
  };
}

// --- Referrals & Wave 3 AI Queue ---

export function updateReferralSettings(
  state: PanelStoreState,
  actorId: string,
  settings: ReferralProgramSettings,
): PanelStoreState {
  return {
    ...state,
    referralSettings: settings,
    auditLogs: appendAuditEntry(state.auditLogs, {
      actorId,
      action: 'referral_settings.update',
      targetTable: 'referrals',
      targetId: null,
      details: { ...settings },
    }),
  };
}

export function updateReferralStatus(
  state: PanelStoreState,
  actorId: string,
  referralId: string,
  status: 'qualified' | 'rewarded' | 'rejected',
  confirmed: boolean,
  reason: string,
): PanelStoreState {
  assertConfirmed(confirmed, 'referral.status_update');
  return {
    ...state,
    referrals: state.referrals.map((r) => (r.id === referralId ? { ...r, status } : r)),
    auditLogs: appendAuditEntry(state.auditLogs, {
      actorId,
      action: 'referral.status_update',
      targetTable: 'referrals',
      targetId: referralId,
      details: { status, reason },
    }),
  };
}

export function decideAiJob(
  state: PanelStoreState,
  actorId: string,
  jobId: string,
  decision: 'approved' | 'failed',
  confirmed: boolean,
  reason: string,
): PanelStoreState {
  assertConfirmed(confirmed, 'ai_job.decision');
  return {
    ...state,
    aiJobs: state.aiJobs.map((job) => (job.id === jobId ? { ...job, status: decision } : job)),
    auditLogs: appendAuditEntry(state.auditLogs, {
      actorId,
      action: decision === 'approved' ? 'ai_job.approve' : 'ai_job.reject',
      targetTable: 'ai_jobs',
      targetId: jobId,
      details: { decision, reason },
    }),
  };
}

// --- Audit Log Pagination ---

export function queryAuditLogPage(
  state: PanelStoreState,
  params: AuditLogQueryParams,
): PaginatedResult<AuditLogRow> {
  const safePageSize = Math.min(100, Math.max(1, Math.trunc(params.pageSize)));
  const q = params.search.trim().toLowerCase();

  const filtered = state.auditLogs.filter((entry) => {
    if (params.action && entry.action !== params.action) return false;
    if (params.targetTable && entry.target_table !== params.targetTable) return false;
    if (!q) return true;
    const detailsText = JSON.stringify(entry.details ?? {}).toLowerCase();
    return (
      entry.action.toLowerCase().includes(q) ||
      entry.target_table.toLowerCase().includes(q) ||
      (entry.target_id ?? '').toLowerCase().includes(q) ||
      detailsText.includes(q)
    );
  });

  const totalCount = filtered.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / safePageSize));
  const safePage = Math.min(totalPages, Math.max(1, Math.trunc(params.page)));
  const start = (safePage - 1) * safePageSize;

  return {
    items: filtered.slice(start, start + safePageSize),
    totalCount,
    page: safePage,
    pageSize: safePageSize,
    totalPages,
    hasPreviousPage: safePage > 1,
    hasNextPage: safePage < totalPages,
  };
}

// --- Deterministic Seed Factory ---

const SEED_STUDENT_NAMES = [
  'Aarav Sharma',
  'Diya Patel',
  'Rohan Kulkarni',
  'Ananya Verma',
  'Kabir Malhotra',
  'Sneha Joshi',
  'Vivaan Gupta',
  'Ishita Rao',
  'Aditya Deshmukh',
  'Neha Kapoor',
  'Siddharth Iyer',
  'Priyanka Nair',
  'Karanveer Singh',
  'Mehek Agarwal',
  'Harshvardhan Jain',
] as const;

export function createInitialPanelState(): PanelStoreState {
  const adminId = fixedUuid(1, 1);
  const arjunId = fixedUuid(1, 11);
  const priyaId = fixedUuid(1, 12);

  const profiles: ProfilesRow[] = [
    {
      id: adminId,
      name: 'CA Meera Iyer',
      phone: '+919820000001',
      email: 'meera.admin@example.ca-lms.in',
      role: 'admin',
      created_at: '2026-06-01T08:00:00.000Z',
    },
    {
      id: arjunId,
      name: 'CA Arjun Mehta',
      phone: '+919820000011',
      email: 'arjun.mehta@example.ca-lms.in',
      role: 'faculty',
      created_at: '2026-06-02T08:00:00.000Z',
    },
    {
      id: priyaId,
      name: 'CA Priya Nair',
      phone: '+919820000012',
      email: 'priya.nair@example.ca-lms.in',
      role: 'faculty',
      created_at: '2026-06-03T08:00:00.000Z',
    },
  ];

  // Generate 120 realistic student profiles for multi-page server pagination demos/tests.
  const studentIds: string[] = [];
  for (let idx = 1; idx <= 120; idx += 1) {
    const id = fixedUuid(10, idx);
    studentIds.push(id);
    const baseName =
      idx <= SEED_STUDENT_NAMES.length
        ? SEED_STUDENT_NAMES[idx - 1]!
        : `CA Learner ${String(idx).padStart(3, '0')}`;
    const slug = baseName.toLowerCase().replace(/[^a-z0-9]+/g, '.');
    profiles.push({
      id,
      name: baseName,
      phone: `+9198100${String(idx).padStart(5, '0')}`,
      email: `${slug}.${idx}@example.ca-lms.in`,
      role: 'student',
      created_at: new Date(Date.UTC(2026, 7, 1 + (idx % 28), 9, 0, 0)).toISOString(),
    });
  }

  const courseInterAcc = fixedUuid(2, 1);
  const courseInterTax = fixedUuid(2, 2);
  const courseFoundAcc = fixedUuid(2, 3);
  const courseFinalFr = fixedUuid(2, 4);

  const courses: CoursesRow[] = [
    {
      id: courseInterAcc,
      title: 'CA Intermediate Paper 1: Advanced Accounting',
      description: 'Complete coverage of AS, Ind AS bridge, amalgamation, and consolidation.',
      level: 'intermediate',
      subject: 'Accounting',
      price_paise: 1499900,
      published: true,
      created_at: '2026-07-01T08:00:00.000Z',
    },
    {
      id: courseInterTax,
      title: 'CA Intermediate Paper 3: Taxation (DT & GST)',
      description: 'Finance Act updated direct tax and GST supply/ITC modules.',
      level: 'intermediate',
      subject: 'Taxation',
      price_paise: 1299900,
      published: true,
      created_at: '2026-07-05T08:00:00.000Z',
    },
    {
      id: courseFoundAcc,
      title: 'CA Foundation Paper 1: Principles & Practice of Accounting',
      description: 'Journal entries, BRS, depreciation, partnership, and company accounts.',
      level: 'foundation',
      subject: 'Accounting',
      price_paise: 799900,
      published: true,
      created_at: '2026-07-10T08:00:00.000Z',
    },
    {
      id: courseFinalFr,
      title: 'CA Final Paper 1: Financial Reporting (Ind AS)',
      description: 'Ind AS 115, 116, 109, 103, and business combinations deep-dive.',
      level: 'final',
      subject: 'Financial Reporting',
      price_paise: 1999900,
      published: false,
      created_at: '2026-07-15T08:00:00.000Z',
    },
  ];

  const courseMeta: Record<string, CourseCommercialMeta> = {
    [courseInterAcc]: {
      courseId: courseInterAcc,
      defaultValidityDays: 270,
      defaultViewLimitPerLesson: 3,
    },
    [courseInterTax]: {
      courseId: courseInterTax,
      defaultValidityDays: 270,
      defaultViewLimitPerLesson: 3,
    },
    [courseFoundAcc]: {
      courseId: courseFoundAcc,
      defaultValidityDays: 180,
      defaultViewLimitPerLesson: 4,
    },
    [courseFinalFr]: {
      courseId: courseFinalFr,
      defaultValidityDays: 365,
      defaultViewLimitPerLesson: 2,
    },
  };

  const ch1 = fixedUuid(21, 1);
  const ch2 = fixedUuid(21, 2);
  const ch3 = fixedUuid(21, 3);
  const ch4 = fixedUuid(21, 4);
  const ch5 = fixedUuid(21, 5);
  const ch6 = fixedUuid(21, 6);

  const chapters: ChaptersRow[] = [
    { id: ch1, course_id: courseInterAcc, title: 'Accounting Standards Framework', position: 0 },
    { id: ch2, course_id: courseInterAcc, title: 'Buyback & Internal Reconstruction', position: 1 },
    {
      id: ch3,
      course_id: courseInterAcc,
      title: 'Consolidation of Financial Statements',
      position: 2,
    },
    {
      id: ch4,
      course_id: courseInterTax,
      title: 'Residential Status & Scope of Income',
      position: 0,
    },
    {
      id: ch5,
      course_id: courseFoundAcc,
      title: 'Bank Reconciliation & Depreciation',
      position: 0,
    },
    { id: ch6, course_id: courseFinalFr, title: 'Ind AS 116 Leases', position: 0 },
  ];

  const l1 = fixedUuid(22, 1);
  const l2 = fixedUuid(22, 2);
  const l3 = fixedUuid(22, 3);
  const l4 = fixedUuid(22, 4);
  const l5 = fixedUuid(22, 5);
  const l6 = fixedUuid(22, 6);
  const l7 = fixedUuid(22, 7);

  const lessons: LessonsRow[] = [
    {
      id: l1,
      chapter_id: ch1,
      title: 'AS 2 Valuation of Inventories',
      position: 0,
      is_preview: true,
      published: true,
    },
    {
      id: l2,
      chapter_id: ch1,
      title: 'AS 10 Property, Plant & Equipment',
      position: 1,
      is_preview: false,
      published: true,
    },
    {
      id: l3,
      chapter_id: ch1,
      title: 'AS 22 Accounting for Taxes on Income',
      position: 2,
      is_preview: false,
      published: true,
    },
    {
      id: l4,
      chapter_id: ch2,
      title: 'Section 68 Buyback Conditions & Limits',
      position: 0,
      is_preview: false,
      published: true,
    },
    {
      id: l5,
      chapter_id: ch4,
      title: 'Section 6 Tests for Individuals & HUF',
      position: 0,
      is_preview: true,
      published: true,
    },
    {
      id: l6,
      chapter_id: ch5,
      title: 'SLM vs WDV Depreciation Practice',
      position: 0,
      is_preview: true,
      published: true,
    },
    {
      id: l7,
      chapter_id: ch6,
      title: 'Right-of-Use Asset Initial Measurement',
      position: 0,
      is_preview: false,
      published: false,
    },
  ];

  const lessonAssets: LessonAssetsRow[] = [
    {
      id: fixedUuid(23, 1),
      lesson_id: l1,
      kind: 'video',
      provider_ref: 'vdo_ca_int_as2_01',
      title: 'VdoCipher DRM Lecture',
      position: 0,
    },
    {
      id: fixedUuid(23, 2),
      lesson_id: l1,
      kind: 'pdf',
      provider_ref: 'notes/ca-inter/as2-summary.pdf',
      title: 'AS 2 Chart Notes',
      position: 1,
    },
    {
      id: fixedUuid(23, 3),
      lesson_id: l2,
      kind: 'video',
      provider_ref: 'vdo_ca_int_as10_02',
      title: 'VdoCipher DRM Lecture',
      position: 0,
    },
    {
      id: fixedUuid(23, 4),
      lesson_id: l6,
      kind: 'video',
      provider_ref: 'vdo_ca_fnd_dep_01',
      title: 'VdoCipher DRM Lecture',
      position: 0,
    },
  ];

  const batchInter = fixedUuid(3, 1);
  const batchFound = fixedUuid(3, 2);
  const batchFinal = fixedUuid(3, 3);

  const batches: BatchesRow[] = [
    {
      id: batchInter,
      title: 'CA Inter May 2027 Morning Batch',
      starts_at: '2026-10-01T03:30:00.000Z',
      ends_at: '2027-04-30T14:30:00.000Z',
      published: true,
      price_paise: 2499900,
    },
    {
      id: batchFound,
      title: 'CA Foundation Nov 2026 Fast-Track',
      starts_at: '2026-08-15T04:00:00.000Z',
      ends_at: '2026-12-30T14:30:00.000Z',
      published: true,
      price_paise: 1199900,
    },
    {
      id: batchFinal,
      title: 'CA Final Nov 2026 Rankers',
      starts_at: '2026-11-01T03:30:00.000Z',
      ends_at: '2027-05-01T14:30:00.000Z',
      published: false,
      price_paise: 3299900,
    },
  ];

  const batchCourses: BatchCoursesRow[] = [
    { batch_id: batchInter, course_id: courseInterAcc },
    { batch_id: batchInter, course_id: courseInterTax },
    { batch_id: batchFound, course_id: courseFoundAcc },
    { batch_id: batchFinal, course_id: courseFinalFr },
  ];

  const facultyBatchAssignments: FacultyBatchAssignmentsRow[] = [
    { faculty_id: arjunId, batch_id: batchInter },
    { faculty_id: priyaId, batch_id: batchFound },
  ];

  const studentAccountStates: Record<string, StudentAccountState> = {
    [studentIds[3]!]: {
      studentId: studentIds[3]!,
      isBlocked: true,
      blockedReason: 'Concurrent credential sharing detected',
      blockedAt: '2026-12-10T10:15:00.000Z',
    },
  };

  const enrollments: EnrollmentsRow[] = studentIds.map((studentId, index) => {
    const isExpiredSample = index % 17 === 0;
    const useBatchFound = index % 3 === 0;
    return {
      id: fixedUuid(40, index + 1),
      student_id: studentId,
      course_id: useBatchFound ? null : courseInterAcc,
      batch_id: useBatchFound ? batchFound : null,
      source: index % 5 === 0 ? 'manual' : 'payment',
      valid_until: isExpiredSample ? '2025-11-30T18:30:00.000Z' : '2027-05-31T18:29:59.000Z',
      view_limit_per_lesson: 3,
      revoked_at: null,
      created_at: '2026-10-05T06:00:00.000Z',
    };
  });

  const devices: DevicesRow[] = [
    {
      id: fixedUuid(41, 1),
      student_id: studentIds[0]!,
      fingerprint_hash: 'win11-chrome-a91f',
      last_seen_at: '2026-12-13T15:20:00.000Z',
      revoked_at: null,
    },
    {
      id: fixedUuid(41, 2),
      student_id: studentIds[0]!,
      fingerprint_hash: 'ipad-safari-77bc',
      last_seen_at: '2026-12-12T11:05:00.000Z',
      revoked_at: null,
    },
    {
      id: fixedUuid(41, 3),
      student_id: studentIds[1]!,
      fingerprint_hash: 'mac-chrome-33de',
      last_seen_at: '2026-12-13T09:40:00.000Z',
      revoked_at: null,
    },
  ];

  const quiz1 = fixedUuid(50, 1);
  const quiz2 = fixedUuid(50, 2);

  const quizzes: QuizzesRow[] = [
    {
      id: quiz1,
      course_id: courseInterAcc,
      title: 'CA Inter Accounting Mock Test 1 (100 Marks Pattern)',
      kind: 'mock',
      duration_seconds: 10800,
      max_attempts: 2,
      passing_percent: 40,
      negative_marks: 1,
      shuffle_questions: true,
      show_answers_after_close: true,
      enforce_fullscreen: true,
      max_violations: 3,
      starts_at: '2026-12-20T04:30:00.000Z',
      ends_at: '2026-12-20T16:30:00.000Z',
      published: true,
    },
    {
      id: quiz2,
      course_id: courseFoundAcc,
      title: 'AS & Depreciation Quick Practice Quiz',
      kind: 'quiz',
      duration_seconds: 1800,
      max_attempts: 5,
      passing_percent: 50,
      negative_marks: 0,
      shuffle_questions: false,
      show_answers_after_close: true,
      enforce_fullscreen: false,
      max_violations: null,
      starts_at: null,
      ends_at: null,
      published: true,
    },
  ];

  const q1 = fixedUuid(51, 1);
  const q2 = fixedUuid(51, 2);
  const questions: QuestionsRow[] = [
    {
      id: q1,
      body: 'Under AS 2, inventories should be valued at:',
      kind: 'single',
      explanation:
        'AS 2 Para 5 states inventories are valued at lower of cost and net realisable value.',
      default_marks: 2,
    },
    {
      id: q2,
      body: 'Which costs are excluded from cost of inventories under AS 2?',
      kind: 'multiple',
      explanation:
        'Abnormal waste, administrative overheads unrelated to production, and selling costs are excluded.',
      default_marks: 2,
    },
  ];

  const options: OptionsRow[] = [
    {
      id: fixedUuid(52, 1),
      question_id: q1,
      body: 'Cost price only',
      is_correct: false,
      position: 0,
    },
    {
      id: fixedUuid(52, 2),
      question_id: q1,
      body: 'Lower of Cost and Net Realisable Value',
      is_correct: true,
      position: 1,
    },
    {
      id: fixedUuid(52, 3),
      question_id: q1,
      body: 'Higher of Cost and Replacement Cost',
      is_correct: false,
      position: 2,
    },
    {
      id: fixedUuid(52, 4),
      question_id: q2,
      body: 'Abnormal wastage of materials',
      is_correct: true,
      position: 0,
    },
    {
      id: fixedUuid(52, 5),
      question_id: q2,
      body: 'Selling and distribution overheads',
      is_correct: true,
      position: 1,
    },
    {
      id: fixedUuid(52, 6),
      question_id: q2,
      body: 'Direct manufacturing labour',
      is_correct: false,
      position: 2,
    },
  ];

  const quizQuestions: QuizQuestionsRow[] = [
    { quiz_id: quiz1, question_id: q1, position: 0, marks: 2 },
    { quiz_id: quiz1, question_id: q2, position: 1, marks: 2 },
  ];

  const attempt1 = fixedUuid(53, 1);
  const attempt2 = fixedUuid(53, 2);
  const attempts: AttemptsRow[] = [
    {
      id: attempt1,
      quiz_id: quiz1,
      student_id: studentIds[0]!,
      started_at: '2026-12-12T05:00:00.000Z',
      submitted_at: '2026-12-12T07:45:00.000Z',
      status: 'graded',
      attempt_number: 1,
    },
    {
      id: attempt2,
      quiz_id: quiz1,
      student_id: studentIds[1]!,
      started_at: '2026-12-12T05:10:00.000Z',
      submitted_at: '2026-12-12T07:50:00.000Z',
      status: 'graded',
      attempt_number: 1,
    },
  ];
  const results: ResultsRow[] = [
    {
      attempt_id: attempt1,
      score: 78,
      max_score: 100,
      passed: true,
      graded_at: '2026-12-12T07:45:10.000Z',
    },
    {
      attempt_id: attempt2,
      score: 34,
      max_score: 100,
      passed: false,
      graded_at: '2026-12-12T07:50:10.000Z',
    },
  ];
  const violations: ViolationsRow[] = [
    {
      id: fixedUuid(54, 1),
      attempt_id: attempt2,
      event_type: 'tab_switch',
      occurred_at: '2026-12-12T06:12:00.000Z',
    },
  ];

  const asgn1 = fixedUuid(55, 1);
  const asgn2 = fixedUuid(55, 2);
  const assignments: AssignmentsRow[] = [
    {
      id: asgn1,
      course_id: courseInterAcc,
      title: 'AS 10 & AS 22 Descriptive Test (25 Marks)',
      instructions: 'Upload handwritten PDF showing full working notes.',
      starts_at: '2026-12-01T00:00:00.000Z',
      ends_at: '2026-12-30T18:30:00.000Z',
      published: true,
    },
    {
      id: asgn2,
      course_id: courseFoundAcc,
      title: 'Depreciation & BRS Practical Sheet (20 Marks)',
      instructions: 'Show ledger accounts clearly.',
      starts_at: '2026-12-01T00:00:00.000Z',
      ends_at: '2026-12-30T18:30:00.000Z',
      published: true,
    },
  ];

  const sub1 = fixedUuid(56, 1);
  const sub2 = fixedUuid(56, 2);
  const sub3 = fixedUuid(56, 3);
  const submissions: SubmissionsRow[] = [
    {
      id: sub1,
      assignment_id: asgn1,
      student_id: studentIds[0]!,
      storage_path: 'submissions/asgn-1/aarav-sharma-as10-answers.pdf',
      status: 'submitted',
      submitted_at: '2026-12-13T11:20:00.000Z',
    },
    {
      id: sub2,
      assignment_id: asgn1,
      student_id: studentIds[1]!,
      storage_path: 'submissions/asgn-1/diya-patel-as10-answers.pdf',
      status: 'evaluated',
      submitted_at: '2026-12-11T09:10:00.000Z',
    },
    {
      id: sub3,
      assignment_id: asgn2,
      student_id: studentIds[2]!,
      storage_path: 'submissions/asgn-2/rohan-kulkarni-brs.pdf',
      status: 'submitted',
      submitted_at: '2026-12-13T14:05:00.000Z',
    },
  ];

  const evaluations: EvaluationsRow[] = [
    {
      submission_id: sub2,
      faculty_id: arjunId,
      marks: 21,
      comments:
        'Clear AS 10 revaluation surplus working note. Deducted 4 marks for missing disclosure note.',
      annotation: serializeEvaluationAnnotation({
        version: 1,
        documentPath: 'submissions/asgn-1/diya-patel-as10-answers.pdf',
        pageCount: 3,
        strokes: [
          {
            id: 'seed-stroke-1',
            page: 1,
            color: '#16a34a',
            width: 0.005,
            points: [
              { x: 0.16, y: 0.28 },
              { x: 0.21, y: 0.32 },
              { x: 0.3, y: 0.23 },
            ],
          },
        ],
        pins: [
          {
            id: 'seed-pin-1',
            page: 1,
            x: 0.58,
            y: 0.42,
            text: 'Add Para 77 revaluation disclosure statement for full marks.',
            authorId: arjunId,
            createdAt: '2026-12-12T10:00:00.000Z',
          },
        ],
      }),
      evaluated_at: '2026-12-12T10:05:00.000Z',
    },
  ];

  const topic1 = fixedUuid(60, 1);
  const topic2 = fixedUuid(60, 2);
  const topic3 = fixedUuid(60, 3);
  const discussionTopics: DiscussionTopicsRow[] = [
    {
      id: topic1,
      lesson_id: l1,
      author_id: studentIds[0]!,
      title: 'By-product NRV treatment under AS 2',
      body: 'Sir, when by-product is immaterial, do we deduct NRV from main product cost directly?',
      created_at: '2026-12-13T08:15:00.000Z',
    },
    {
      id: topic2,
      lesson_id: l2,
      author_id: studentIds[1]!,
      title: 'Spare parts capitalisation threshold',
      body: 'If standby equipment is used across two accounting periods, is it PPE under AS 10?',
      created_at: '2026-12-12T16:40:00.000Z',
    },
    {
      id: topic3,
      lesson_id: l6,
      author_id: studentIds[2]!,
      title: 'Change in depreciation method retrospective or prospective?',
      body: 'Is switching from WDV to SLM treated as change in accounting estimate under AS 10?',
      created_at: '2026-12-13T10:30:00.000Z',
    },
  ];
  const discussionReplies: DiscussionRepliesRow[] = [
    {
      id: fixedUuid(61, 1),
      topic_id: topic2,
      author_id: arjunId,
      body: 'Yes — AS 10 Para 8 classifies standby equipment and servicing equipment used for >12 months as PPE.',
      created_at: '2026-12-12T18:00:00.000Z',
    },
  ];

  const announcements: AnnouncementsRow[] = [
    {
      id: fixedUuid(62, 1),
      batch_id: null,
      title: 'ICAI May 2027 Statutory Amendment PDF Pack Released',
      body: 'Download the revised RTP/amendment notes inside each course Notes tab.',
      published_at: '2026-12-11T09:00:00.000Z',
      created_at: '2026-12-11T08:45:00.000Z',
    },
    {
      id: fixedUuid(62, 2),
      batch_id: batchInter,
      title: 'CA Inter Mock Test 1 Reporting Window',
      body: 'Fullscreen proctored window opens 20 Dec 10:00 AM IST. Max 3 tab switches allowed.',
      published_at: '2026-12-13T07:00:00.000Z',
      created_at: '2026-12-13T06:50:00.000Z',
    },
  ];

  const liveClasses: LiveClassesRow[] = [
    {
      id: fixedUuid(63, 1),
      batch_id: batchInter,
      title: 'Ind AS 110 Consolidation Live Doubt Marathon',
      starts_at: '2026-12-16T04:30:00.000Z',
      ends_at: '2026-12-16T06:30:00.000Z',
      meet_url: 'https://meet.google.com/ca-int-indas110',
      recording_lesson_id: null,
    },
    {
      id: fixedUuid(63, 2),
      batch_id: batchFound,
      title: 'Depreciation & Rectification of Errors Revision',
      starts_at: '2026-12-10T11:30:00.000Z',
      ends_at: '2026-12-10T13:30:00.000Z',
      meet_url: 'https://meet.google.com/ca-fnd-deprec',
      recording_lesson_id: l6,
    },
  ];

  const coupon1 = fixedUuid(70, 1);
  const coupon2 = fixedUuid(70, 2);
  const coupons: CouponsRow[] = [
    {
      id: coupon1,
      code: 'CAINTER20',
      discount_type: 'percent',
      discount_value: 20,
      expires_at: '2027-01-31T18:29:59.000Z',
      usage_limit: 500,
      enabled: true,
    },
    {
      id: coupon2,
      code: 'FOUND1500',
      discount_type: 'fixed',
      discount_value: 150000,
      expires_at: '2026-12-31T18:29:59.000Z',
      usage_limit: 200,
      enabled: true,
    },
  ];
  const couponItems: CouponItemsRow[] = [
    { id: fixedUuid(71, 1), coupon_id: coupon1, course_id: null, batch_id: batchInter },
    { id: fixedUuid(71, 2), coupon_id: coupon2, course_id: courseFoundAcc, batch_id: null },
  ];
  const couponRedemptions: CouponRedemptionsRow[] = [
    {
      id: fixedUuid(72, 1),
      coupon_id: coupon1,
      student_id: studentIds[0]!,
      redeemed_at: '2026-10-05T06:00:00.000Z',
    },
    {
      id: fixedUuid(72, 2),
      coupon_id: coupon2,
      student_id: studentIds[2]!,
      redeemed_at: '2026-10-08T08:15:00.000Z',
    },
  ];

  const order1 = fixedUuid(75, 1);
  const order2 = fixedUuid(75, 2);
  const order3 = fixedUuid(75, 3);
  const orders: OrdersRow[] = [
    {
      id: order1,
      student_id: studentIds[0]!,
      course_id: null,
      batch_id: batchInter,
      coupon_id: coupon1,
      amount_paise: 1999920,
      gst_paise: 305072,
      currency: 'INR',
      provider_order_id: 'order_rzp_mock_1001',
      status: 'paid',
      created_at: '2026-10-05T06:00:00.000Z',
    },
    {
      id: order2,
      student_id: studentIds[2]!,
      course_id: courseFoundAcc,
      batch_id: null,
      coupon_id: coupon2,
      amount_paise: 649900,
      gst_paise: 99137,
      currency: 'INR',
      provider_order_id: 'order_rzp_mock_1002',
      status: 'paid',
      created_at: '2026-10-08T08:15:00.000Z',
    },
    {
      id: order3,
      student_id: studentIds[4]!,
      course_id: courseInterTax,
      batch_id: null,
      coupon_id: null,
      amount_paise: 1299900,
      gst_paise: 198289,
      currency: 'INR',
      provider_order_id: 'order_rzp_mock_1003',
      status: 'refunded',
      created_at: '2026-10-12T10:30:00.000Z',
    },
  ];
  const payments: PaymentsRow[] = [
    {
      id: fixedUuid(76, 1),
      order_id: order1,
      provider_payment_id: 'pay_rzp_mock_9001',
      amount_paise: 1999920,
      status: 'captured',
      created_at: '2026-10-05T06:00:12.000Z',
    },
    {
      id: fixedUuid(76, 2),
      order_id: order2,
      provider_payment_id: 'pay_rzp_mock_9002',
      amount_paise: 649900,
      status: 'captured',
      created_at: '2026-10-08T08:15:22.000Z',
    },
    {
      id: fixedUuid(76, 3),
      order_id: order3,
      provider_payment_id: 'pay_rzp_mock_9003',
      amount_paise: 1299900,
      status: 'refunded',
      created_at: '2026-10-12T10:31:00.000Z',
    },
  ];
  const invoices: InvoicesRow[] = [
    {
      id: fixedUuid(77, 1),
      order_id: order1,
      financial_year: '2026-27',
      number: 101,
      storage_path: 'invoices/2026-27/CA-101.pdf',
      buyer_gstin: null,
      issued_at: '2026-10-05T06:00:20.000Z',
    },
  ];

  const lessonProgress: LessonProgressRow[] = [
    {
      student_id: studentIds[0]!,
      lesson_id: l1,
      completed_at: '2026-12-10T12:00:00.000Z',
      last_position_seconds: 1840,
      updated_at: '2026-12-10T12:00:00.000Z',
    },
    {
      student_id: studentIds[1]!,
      lesson_id: l1,
      completed_at: null,
      last_position_seconds: 720,
      updated_at: '2026-12-12T14:20:00.000Z',
    },
  ];

  const referrals: ReferralsRow[] = [
    {
      id: fixedUuid(80, 1),
      referrer_id: studentIds[0]!,
      referred_id: studentIds[6]!,
      code: 'REF-AARAV-27',
      status: 'qualified',
      created_at: '2026-12-05T09:00:00.000Z',
    },
    {
      id: fixedUuid(80, 2),
      referrer_id: studentIds[2]!,
      referred_id: studentIds[7]!,
      code: 'REF-ROHAN-26',
      status: 'pending',
      created_at: '2026-12-09T11:30:00.000Z',
    },
  ];

  const aiJobs: AiJobsRow[] = [
    {
      id: fixedUuid(85, 1),
      lesson_id: l1,
      kind: 'summary',
      status: 'review',
      result: {
        bullets: [
          'AS 2 applies to all inventories except WIP construction contracts, financial instruments, and biological assets.',
          'Cost includes purchase cost, conversion cost, and costs incurred in bringing inventory to present location.',
        ],
      },
      token_cost: 1420,
      created_at: '2026-12-13T09:00:00.000Z',
    },
    {
      id: fixedUuid(85, 2),
      lesson_id: l2,
      kind: 'quiz',
      status: 'review',
      result: {
        draftQuestions: 5,
        previewPrompt: 'Revaluation surplus under AS 10 is credited directly to which reserve?',
      },
      token_cost: 2150,
      created_at: '2026-12-13T09:30:00.000Z',
    },
  ];

  const auditLogs: AuditLogRow[] = [
    {
      id: fixedUuid(90, 1),
      actor_id: adminId,
      action: 'student.block',
      target_table: 'profiles',
      target_id: studentIds[3]!,
      details: { reason: 'Concurrent credential sharing detected' },
      created_at: '2026-12-10T10:15:00.000Z',
    },
    {
      id: fixedUuid(90, 2),
      actor_id: adminId,
      action: 'coupon.create',
      target_table: 'coupons',
      target_id: coupon1,
      details: { code: 'CAINTER20', discount_value: 20 },
      created_at: '2026-12-09T08:00:00.000Z',
    },
  ];

  return {
    profiles,
    studentAccountStates,
    courses,
    courseMeta,
    chapters,
    lessons,
    lessonAssets,
    batches,
    batchCourses,
    facultyBatchAssignments,
    enrollments,
    lessonProgress,
    devices,
    quizzes,
    questions,
    options,
    quizQuestions,
    attempts,
    results,
    violations,
    assignments,
    submissions,
    evaluations,
    discussionTopics,
    discussionReplies,
    announcements,
    coupons,
    couponItems,
    couponRedemptions,
    orders,
    payments,
    invoices,
    liveClasses,
    referrals,
    referralSettings: {
      rewardCreditPaise: 50000,
      minOrderPaise: 500000,
      autoApproveQualified: false,
      aiDraftReviewEnabled: true,
    },
    aiJobs,
    auditLogs,
  };
}
