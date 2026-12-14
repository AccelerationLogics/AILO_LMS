/** Only trusted server-side repositories may implement this interface. */
export interface AccessRepository {
  getActor(userId: string): Promise<Actor | null>;
  getCourse(courseId: string): Promise<{ published: boolean } | null>;
  getBatch(batchId: string): Promise<{ published: boolean } | null>;
  getLesson(
    lessonId: string,
  ): Promise<{ courseId: string; published: boolean; isPreview: boolean } | null>;
  getQuiz(quizId: string): Promise<{ courseId: string; published: boolean } | null>;
  listCourseEntitlements(userId: string, courseId: string): Promise<readonly Enrollment[]>;
  listBatchEnrollments(userId: string, batchId: string): Promise<readonly Enrollment[]>;
  teachesCourse(userId: string, courseId: string): Promise<boolean>;
  teachesBatch(userId: string, batchId: string): Promise<boolean>;
}

export interface Actor {
  role: 'student' | 'faculty' | 'admin';
  blocked: boolean;
}

export interface Enrollment {
  validUntil: Date | null;
  revokedAt: Date | null;
}

export type AccessResource =
  | { kind: 'course'; courseId: string }
  | { kind: 'batch'; batchId: string }
  | { kind: 'lesson' | 'notes' | 'playback' | 'progress'; lessonId: string }
  | { kind: 'quiz'; quizId: string };

export type AccessDecision =
  | { allowed: true; reason: 'public' | 'admin' | 'faculty' | 'enrolled' }
  | { allowed: false; reason: 'not-found' | 'auth-required' | 'blocked' | 'not-enrolled' };

function active(enrollments: readonly Enrollment[], now: Date): boolean {
  return enrollments.some(
    (item) => item.revokedAt === null && (item.validUntil === null || item.validUntil > now),
  );
}

async function checkMember(
  repository: AccessRepository,
  userId: string | null,
  courseId: string,
  now: Date,
): Promise<AccessDecision> {
  if (!userId) return { allowed: false, reason: 'auth-required' };
  const actor = await repository.getActor(userId);
  if (!actor) return { allowed: false, reason: 'auth-required' };
  if (actor.blocked) return { allowed: false, reason: 'blocked' };
  if (actor.role === 'admin') return { allowed: true, reason: 'admin' };
  if (actor.role === 'faculty' && (await repository.teachesCourse(userId, courseId)))
    return { allowed: true, reason: 'faculty' };
  if (
    actor.role === 'student' &&
    active(await repository.listCourseEntitlements(userId, courseId), now)
  )
    return { allowed: true, reason: 'enrolled' };
  return { allowed: false, reason: 'not-enrolled' };
}

/** Frappe membership semantics translated to the CA LMS contracts. */
export async function checkAccess(
  repository: AccessRepository,
  userId: string | null,
  resource: AccessResource,
  now: Date = new Date(),
): Promise<AccessDecision> {
  if (resource.kind === 'course') {
    const course = await repository.getCourse(resource.courseId);
    if (!course) return { allowed: false, reason: 'not-found' };
    if (course.published) return { allowed: true, reason: 'public' };
    const decision = await checkMember(repository, userId, resource.courseId, now);
    return decision.allowed ? decision : { allowed: false, reason: 'not-found' };
  }
  if (resource.kind === 'batch') {
    const batch = await repository.getBatch(resource.batchId);
    if (!batch) return { allowed: false, reason: 'not-found' };
    if (batch.published) return { allowed: true, reason: 'public' };
    if (!userId) return { allowed: false, reason: 'auth-required' };
    const actor = await repository.getActor(userId);
    if (!actor) return { allowed: false, reason: 'auth-required' };
    if (actor.blocked) return { allowed: false, reason: 'blocked' };
    if (actor.role === 'admin') return { allowed: true, reason: 'admin' };
    if (actor.role === 'faculty' && (await repository.teachesBatch(userId, resource.batchId)))
      return { allowed: true, reason: 'faculty' };
    if (
      actor.role === 'student' &&
      active(await repository.listBatchEnrollments(userId, resource.batchId), now)
    )
      return { allowed: true, reason: 'enrolled' };
    return { allowed: false, reason: 'not-found' };
  }
  if ('quizId' in resource) {
    const quiz = await repository.getQuiz(resource.quizId);
    if (!quiz) return { allowed: false, reason: 'not-found' };
    const decision = await checkMember(repository, userId, quiz.courseId, now);
    if (!quiz.published && decision.reason !== 'admin' && decision.reason !== 'faculty')
      return { allowed: false, reason: 'not-found' };
    return decision;
  }
  const lesson = await repository.getLesson(resource.lessonId);
  if (!lesson) return { allowed: false, reason: 'not-found' };
  if (
    resource.kind === 'lesson' &&
    lesson.published &&
    lesson.isPreview &&
    (await repository.getCourse(lesson.courseId))?.published
  )
    return { allowed: true, reason: 'public' };
  const decision = await checkMember(repository, userId, lesson.courseId, now);
  if (!lesson.published && decision.reason !== 'admin' && decision.reason !== 'faculty')
    return { allowed: false, reason: 'not-found' };
  return decision;
}
