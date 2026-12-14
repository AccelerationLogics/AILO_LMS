export interface LiveClassManager {
  id: string;
  role: 'admin' | 'faculty' | 'student';
}

export interface LiveClassWriteRepository {
  teachesBatch(facultyId: string, batchId: string): Promise<boolean>;
  createClass(input: {
    batchId: string;
    title: string;
    startsAt: Date;
    endsAt: Date;
    meetUrl: string;
    actorId: string;
  }): Promise<{ id: string }>;
  getClass(id: string): Promise<{ batchId: string; endsAt: Date } | null>;
  hasProtectedRecording(batchId: string, lessonId: string): Promise<boolean>;
  attachRecording(classId: string, lessonId: string, actorId: string): Promise<void>;
}

function assertManager(actor: LiveClassManager): void {
  if (actor.role === 'student') throw new Error('forbidden');
}

async function assertBatchAccess(
  repository: LiveClassWriteRepository,
  actor: LiveClassManager,
  batchId: string,
): Promise<void> {
  assertManager(actor);
  if (actor.role === 'faculty' && !(await repository.teachesBatch(actor.id, batchId)))
    throw new Error('forbidden');
}

/** The actor must come from a verified server session. */
export async function scheduleLiveClass(
  repository: LiveClassWriteRepository,
  actor: LiveClassManager,
  input: { batchId: string; title: string; startsAt: Date; endsAt: Date; meetUrl: string },
): Promise<{ id: string }> {
  await assertBatchAccess(repository, actor, input.batchId);
  const title = input.title.trim();
  if (!title || title.length > 200) throw new Error('invalid-title');
  if (
    !Number.isFinite(input.startsAt.getTime()) ||
    !Number.isFinite(input.endsAt.getTime()) ||
    input.endsAt <= input.startsAt
  )
    throw new Error('invalid-window');
  let url: URL;
  try {
    url = new URL(input.meetUrl);
  } catch {
    throw new Error('invalid-meet-url');
  }
  if (url.protocol !== 'https:' || url.hostname !== 'meet.google.com' || !url.pathname.slice(1))
    throw new Error('invalid-meet-url');
  return repository.createClass({ ...input, title, meetUrl: url.toString(), actorId: actor.id });
}

/** Link only an existing protected recording lesson in the same batch, after class ends. */
export async function attachLiveClassRecording(
  repository: LiveClassWriteRepository,
  actor: LiveClassManager,
  classId: string,
  lessonId: string,
  now: Date = new Date(),
): Promise<void> {
  const liveClass = await repository.getClass(classId);
  if (!liveClass) throw new Error('class-not-found');
  await assertBatchAccess(repository, actor, liveClass.batchId);
  if (now < liveClass.endsAt) throw new Error('class-not-ended');
  if (!(await repository.hasProtectedRecording(liveClass.batchId, lessonId)))
    throw new Error('invalid-recording');
  await repository.attachRecording(classId, lessonId, actor.id);
}
