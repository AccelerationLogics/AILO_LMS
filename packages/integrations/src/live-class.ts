export interface LiveClass {
  id: string;
  batchId: string;
  startsAt: Date;
  endsAt: Date;
  meetUrl: string;
}

export interface BatchEnrollment {
  revokedAt: Date | null;
  validUntil: Date | null;
}

/** Reads must use trusted server data; userId must come from a verified session. */
export interface LiveClassRepository {
  getLiveClass(id: string): Promise<LiveClass | null>;
  listBatchEnrollments(studentId: string, batchId: string): Promise<readonly BatchEnrollment[]>;
  teachesBatch(facultyId: string, batchId: string): Promise<boolean>;
}

/** Frappe's batch-scoped class behaviour with the CA 15-minute opening window. */
export async function getMeetLink(
  repository: LiveClassRepository,
  actor: { id: string; role: 'student' | 'faculty' | 'admin' } | null,
  liveClassId: string,
  now: Date = new Date(),
): Promise<string | null> {
  if (!actor) return null;
  const liveClass = await repository.getLiveClass(liveClassId);
  if (!liveClass || liveClass.endsAt <= liveClass.startsAt) return null;
  if (actor.role === 'admin') return liveClass.meetUrl;
  if (actor.role === 'faculty')
    return (await repository.teachesBatch(actor.id, liveClass.batchId)) ? liveClass.meetUrl : null;
  const opensAt = new Date(liveClass.startsAt.getTime() - 15 * 60_000);
  if (now < opensAt || now > liveClass.endsAt) return null;
  const enrollments = await repository.listBatchEnrollments(actor.id, liveClass.batchId);
  return enrollments.some(
    (item) => item.revokedAt === null && (item.validUntil === null || item.validUntil > now),
  )
    ? liveClass.meetUrl
    : null;
}
