export interface TestDefinition {
  id: string;
  published: boolean;
  startsAt: Date | null;
  endsAt: Date | null;
  durationSeconds: number | null;
  maxAttempts: number;
}

export interface TestAttempt {
  id: string;
  quizId: string;
  studentId: string;
  startedAt: Date;
  status: 'in_progress' | 'submitted' | 'graded';
  attemptNumber: number;
}

export interface TestAnswer {
  questionId: string;
  selectedOptionIds: readonly string[];
}

export interface TestSessionRepository {
  getTest(quizId: string): Promise<TestDefinition | null>;
  hasActiveEnrollment(studentId: string, quizId: string, now: Date): Promise<boolean>;
  /** Atomically resume or create an attempt under maxAttempts. Return null at the limit. */
  startOrResume(input: {
    studentId: string;
    quizId: string;
    maxAttempts: number;
    now: Date;
  }): Promise<TestAttempt | null>;
  getAttempt(attemptId: string): Promise<TestAttempt | null>;
  listAllowedOptions(
    quizId: string,
  ): Promise<readonly { questionId: string; optionIds: readonly string[] }[]>;
  /** Atomically recheck attempt status and server deadline before upserting. */
  upsertAnswers(attemptId: string, answers: readonly TestAnswer[], deadline: Date): Promise<void>;
  /** Idempotent status transition; submitted rows form the durable worker queue. */
  markSubmitted(attemptId: string, submittedAt: Date): Promise<void>;
}

function deadlineFor(test: TestDefinition, attempt: TestAttempt): Date | null {
  const durationEnd = test.durationSeconds
    ? new Date(attempt.startedAt.getTime() + test.durationSeconds * 1000)
    : null;
  if (!durationEnd) return test.endsAt;
  if (!test.endsAt) return durationEnd;
  return durationEnd < test.endsAt ? durationEnd : test.endsAt;
}

function assertPublishedWindow(test: TestDefinition, now: Date): void {
  if (!test.published) throw new Error('test-unavailable');
  if (test.startsAt && now < test.startsAt) throw new Error('test-not-started');
  if (test.endsAt && now >= test.endsAt) throw new Error('test-closed');
}

/** studentId must come from a verified session; the repository owns the attempt-limit transaction. */
export async function startTestSession(
  repository: TestSessionRepository,
  studentId: string,
  quizId: string,
  now: Date = new Date(),
): Promise<{ attempt: TestAttempt; serverTime: string; deadline: string | null }> {
  const test = await repository.getTest(quizId);
  if (!test) throw new Error('test-not-found');
  assertPublishedWindow(test, now);
  if (!(await repository.hasActiveEnrollment(studentId, quizId, now)))
    throw new Error('not-enrolled');
  const attempt = await repository.startOrResume({
    studentId,
    quizId,
    maxAttempts: test.maxAttempts,
    now,
  });
  if (!attempt) throw new Error('attempt-limit');
  if (attempt.studentId !== studentId || attempt.quizId !== quizId)
    throw new Error('invalid-attempt');
  if (attempt.status !== 'in_progress') throw new Error('attempt-limit');
  const deadline = deadlineFor(test, attempt);
  if (deadline && now >= deadline) throw new Error('test-closed');
  return { attempt, serverTime: now.toISOString(), deadline: deadline?.toISOString() ?? null };
}

async function ownedAttempt(
  repository: TestSessionRepository,
  studentId: string,
  attemptId: string,
): Promise<{ test: TestDefinition; attempt: TestAttempt }> {
  const attempt = await repository.getAttempt(attemptId);
  if (!attempt || attempt.studentId !== studentId) throw new Error('attempt-not-found');
  const test = await repository.getTest(attempt.quizId);
  if (!test) throw new Error('test-not-found');
  return { test, attempt };
}

/** Accepts only question/option IDs in this test. Correct answers are never loaded here. */
export async function saveTestAnswers(
  repository: TestSessionRepository,
  studentId: string,
  attemptId: string,
  answers: readonly TestAnswer[],
  now: Date = new Date(),
): Promise<void> {
  const { test, attempt } = await ownedAttempt(repository, studentId, attemptId);
  if (!(await repository.hasActiveEnrollment(studentId, attempt.quizId, now)))
    throw new Error('not-enrolled');
  const deadline = deadlineFor(test, attempt);
  if (attempt.status !== 'in_progress' || (deadline && now >= deadline))
    throw new Error('test-closed');
  const allowed = new Map(
    (await repository.listAllowedOptions(attempt.quizId)).map((item) => [
      item.questionId,
      new Set(item.optionIds),
    ]),
  );
  const seen = new Set<string>();
  for (const answer of answers) {
    const options = allowed.get(answer.questionId);
    if (
      !options ||
      seen.has(answer.questionId) ||
      new Set(answer.selectedOptionIds).size !== answer.selectedOptionIds.length ||
      answer.selectedOptionIds.some((id) => !options.has(id))
    )
      throw new Error('invalid-answer');
    seen.add(answer.questionId);
  }
  await repository.upsertAnswers(attemptId, answers, deadline ?? new Date(8_640_000_000_000_000));
}

/** Repeated submit is safe; the worker grades persisted answers separately. */
export async function submitTestSession(
  repository: TestSessionRepository,
  studentId: string,
  attemptId: string,
  now: Date = new Date(),
): Promise<'submitted' | 'already-submitted'> {
  const { attempt } = await ownedAttempt(repository, studentId, attemptId);
  if (attempt.status !== 'in_progress') return 'already-submitted';
  if (!(await repository.hasActiveEnrollment(studentId, attempt.quizId, now)))
    throw new Error('not-enrolled');
  await repository.markSubmitted(attemptId, now);
  return 'submitted';
}
