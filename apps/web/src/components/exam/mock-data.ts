import { sanitizeAttemptQuestions, type StorageLike } from './attempt-engine';
import type {
  ActiveAttemptPayload,
  AnnouncementView,
  AssignmentView,
  AttemptQuestionView,
  AttemptResultPayload,
  AttemptsRow,
  DoubtReplyView,
  DoubtTopicView,
  LeaderboardRowView,
  LiveClassPublicView,
  NotificationPreferenceRequest,
  NotificationsRow,
  QuizLeaderboardPayload,
  QuizSummaryCard,
  QuizzesRow,
  ResultBreakdown,
  ResultReviewItem,
  ResultsRow,
  SheetAnnotationDocument,
  SubmissionReason,
  SubmissionsRow,
  ViolationsRow,
} from './contracts';
import {
  canUnlockAnswerReview,
  getLiveClassAccessState,
  rankLeaderboardEntries,
  type UnrankedLeaderboardEntry,
} from './support-utils';

/**
 * Wave 1 typed mock store for G3 Exam & Community screens.
 * Swap these functions for `@ca/assessment` and `@ca/integrations` API calls in Wave 2.
 */

export const MOCK_CURRENT_STUDENT = {
  id: '11111111-1111-4111-8111-111111111111',
  name: 'Ananya Deshmukh',
  batchId: '22222222-2222-4222-8222-222222222222',
  batchTitle: 'CA Intermediate May 2027 — Batch Alpha',
} as const;

export const QUIZ_IDS = {
  INTER_ACC_MOCK: '33333333-3333-4333-8333-333333333301',
  FOUNDATION_LAW_QUIZ: '33333333-3333-4333-8333-333333333302',
  INTER_TAX_SCHEDULED: '33333333-3333-4333-8333-333333333303',
} as const;

export const ATTEMPT_IDS = {
  LAW_COMPLETED: '44444444-4444-4444-8444-444444444401',
} as const;

export const ASSIGNMENT_IDS = {
  AS19_CASE_STUDY: '55555555-5555-4555-8555-555555555501',
  AUDIT_VOUCHING_SHEET: '55555555-5555-4555-8555-555555555502',
} as const;

interface InternalQuestionRecord {
  readonly id: string;
  readonly quizId: string;
  readonly position: number;
  readonly marks: number;
  readonly kind: 'single' | 'multiple';
  readonly body: string;
  readonly explanation: string;
  readonly options: readonly {
    readonly id: string;
    readonly body: string;
    readonly position: number;
    readonly isCorrect: boolean;
  }[];
}

const MOCK_QUIZZES: readonly {
  readonly quiz: QuizzesRow;
  readonly courseTitle: string;
  readonly levelLabel: string;
}[] = [
  {
    quiz: {
      id: QUIZ_IDS.INTER_ACC_MOCK,
      course_id: 'aaaa1111-1111-4111-8111-111111111101',
      title: 'CA Inter Paper 1: Advanced Accounting Full Mock #04',
      kind: 'mock',
      duration_seconds: 3600,
      max_attempts: 2,
      passing_percent: 40,
      negative_marks: 1,
      shuffle_questions: false,
      show_answers_after_close: true,
      enforce_fullscreen: true,
      max_violations: 3,
      starts_at: '2026-01-01T00:00:00.000Z',
      ends_at: null,
      published: true,
    },
    courseTitle: 'Paper 1: Advanced Accounting',
    levelLabel: 'CA Intermediate',
  },
  {
    quiz: {
      id: QUIZ_IDS.FOUNDATION_LAW_QUIZ,
      course_id: 'aaaa1111-1111-4111-8111-111111111102',
      title: 'Indian Contract Act & Companies Act — Chapter Checkpoint',
      kind: 'quiz',
      duration_seconds: 900,
      max_attempts: 3,
      passing_percent: 50,
      negative_marks: 1,
      shuffle_questions: false,
      show_answers_after_close: true,
      enforce_fullscreen: false,
      max_violations: null,
      starts_at: '2026-11-01T09:00:00.000Z',
      ends_at: '2026-12-01T18:30:00.000Z',
      published: true,
    },
    courseTitle: 'Paper 2: Business Laws',
    levelLabel: 'CA Foundation',
  },
  {
    quiz: {
      id: QUIZ_IDS.INTER_TAX_SCHEDULED,
      course_id: 'aaaa1111-1111-4111-8111-111111111103',
      title: 'Direct & Indirect Taxation — Live All-India Mock Test',
      kind: 'mock',
      duration_seconds: 2700,
      max_attempts: 1,
      passing_percent: 40,
      negative_marks: 1,
      shuffle_questions: true,
      show_answers_after_close: true,
      enforce_fullscreen: true,
      max_violations: 2,
      starts_at: '2026-12-01T09:00:00.000Z',
      ends_at: '2027-01-30T18:30:00.000Z',
      published: true,
    },
    courseTitle: 'Paper 3: Taxation (GST & Income Tax)',
    levelLabel: 'CA Intermediate',
  },
];

/**
 * Simulated server-only question bank containing `isCorrect` & `explanation`.
 * Never exposed to active attempt UI; stripped via `sanitizeAttemptQuestions` before delivery.
 */
const PRIVATE_QUESTION_BANK: readonly InternalQuestionRecord[] = [
  // Quiz 1: Advanced Accounting Mock (5 questions, 20 marks total -> 4 marks each)
  {
    id: 'q-acc-01',
    quizId: QUIZ_IDS.INTER_ACC_MOCK,
    position: 1,
    marks: 4,
    kind: 'single',
    body: 'Under AS 10 (Property, Plant and Equipment), when an entity acquires machinery on deferred credit terms beyond normal credit period, how is the asset initially measured?',
    explanation:
      'AS 10 requires PPE acquired on deferred credit beyond normal credit terms to be recognised at the cash price equivalent; the difference between cash price equivalent and total payment is recognised as interest over the credit period.',
    options: [
      {
        id: 'q-acc-01-a',
        body: 'At total undiscounted cash outflows payable under the contract',
        position: 1,
        isCorrect: false,
      },
      {
        id: 'q-acc-01-b',
        body: 'At the cash price equivalent on the recognition date',
        position: 2,
        isCorrect: true,
      },
      {
        id: 'q-acc-01-c',
        body: 'At fair value less estimated costs to sell',
        position: 3,
        isCorrect: false,
      },
      {
        id: 'q-acc-01-d',
        body: 'At historical replacement value determined by an independent valuer',
        position: 4,
        isCorrect: false,
      },
    ],
  },
  {
    id: 'q-acc-02',
    quizId: QUIZ_IDS.INTER_ACC_MOCK,
    position: 2,
    marks: 4,
    kind: 'single',
    body: 'According to AS 2 (Valuation of Inventories), which of the following costs MUST be excluded from the cost of inventories and recognised as expenses in the period incurred?',
    explanation:
      'AS 2 excludes abnormal amounts of wasted materials, labour, or other production costs, storage costs (unless necessary before a further production stage), administrative overheads not bringing inventory to present location/condition, and selling costs.',
    options: [
      {
        id: 'q-acc-02-a',
        body: 'Variable production overheads allocated on actual production',
        position: 1,
        isCorrect: false,
      },
      {
        id: 'q-acc-02-b',
        body: 'Non-recoverable import duties on raw materials',
        position: 2,
        isCorrect: false,
      },
      {
        id: 'q-acc-02-c',
        body: 'Abnormal wastage of materials and general selling costs',
        position: 3,
        isCorrect: true,
      },
      {
        id: 'q-acc-02-d',
        body: 'Inward freight charges up to the factory warehouse',
        position: 4,
        isCorrect: false,
      },
    ],
  },
  {
    id: 'q-acc-03',
    quizId: QUIZ_IDS.INTER_ACC_MOCK,
    position: 3,
    marks: 4,
    kind: 'multiple',
    body: 'Under AS 19 (Leases), which of the following situations normally lead to classifying a lease as a Finance Lease? (Select all that apply)',
    explanation:
      'AS 19 indicators of a Finance Lease include transfer of ownership by end of lease term, bargain purchase option, lease term covering the major part of economic life, and PV of minimum lease payments substantially equal to fair value.',
    options: [
      {
        id: 'q-acc-03-a',
        body: 'Ownership transfers to the lessee by the end of the lease term',
        position: 1,
        isCorrect: true,
      },
      {
        id: 'q-acc-03-b',
        body: 'The lease term covers the major part of the economic life of the asset',
        position: 2,
        isCorrect: true,
      },
      {
        id: 'q-acc-03-c',
        body: 'The lessor retains all risks and rewards incidental to ownership',
        position: 3,
        isCorrect: false,
      },
      {
        id: 'q-acc-03-d',
        body: 'Lessor can cancel the lease at 15 days notice without penalty',
        position: 4,
        isCorrect: false,
      },
    ],
  },
  {
    id: 'q-acc-04',
    quizId: QUIZ_IDS.INTER_ACC_MOCK,
    position: 4,
    marks: 4,
    kind: 'single',
    body: 'In AS 22 (Accounting for Taxes on Income), when does a Deferred Tax Asset (DTA) arising from unabsorbed depreciation get recognised?',
    explanation:
      'AS 22 mandates a stricter threshold for unabsorbed depreciation or carried-forward losses: DTA is recognised ONLY to the extent that there is virtual certainty supported by convincing evidence of sufficient future taxable income.',
    options: [
      {
        id: 'q-acc-04-a',
        body: 'Whenever there is reasonable certainty of future profits',
        position: 1,
        isCorrect: false,
      },
      {
        id: 'q-acc-04-b',
        body: 'Only when there is virtual certainty supported by convincing evidence',
        position: 2,
        isCorrect: true,
      },
      {
        id: 'q-acc-04-c',
        body: 'Automatically at 30% of book depreciation every year',
        position: 3,
        isCorrect: false,
      },
      {
        id: 'q-acc-04-d',
        body: 'Never; DTA can only be created for disallowances under Section 43B',
        position: 4,
        isCorrect: false,
      },
    ],
  },
  {
    id: 'q-acc-05',
    quizId: QUIZ_IDS.INTER_ACC_MOCK,
    position: 5,
    marks: 4,
    kind: 'single',
    body: 'During an internal reconstruction under Section 66 of the Companies Act, 2013, where is the net credit balance remaining in the Capital Reduction Account transferred?',
    explanation:
      'Any surplus remaining in the Capital Reduction / Reconstruction Account after writing off accumulated losses and fictitious assets is transferred to Capital Reserve.',
    options: [
      { id: 'q-acc-05-a', body: 'General Reserve', position: 1, isCorrect: false },
      { id: 'q-acc-05-b', body: 'Securities Premium Account', position: 2, isCorrect: false },
      { id: 'q-acc-05-c', body: 'Capital Reserve', position: 3, isCorrect: true },
      { id: 'q-acc-05-d', body: 'Statement of Profit and Loss', position: 4, isCorrect: false },
    ],
  },

  // Quiz 2: Business Laws Checkpoint (4 questions, closed quiz with completed graded attempt)
  {
    id: 'q-law-01',
    quizId: QUIZ_IDS.FOUNDATION_LAW_QUIZ,
    position: 1,
    marks: 5,
    kind: 'single',
    body: 'Under Section 11 of the Indian Contract Act, 1872, an agreement entered into by a minor is:',
    explanation:
      'Following Mohori Bibee v. Dharmodas Ghose, an agreement with a minor is void ab initio (void from the very beginning) and cannot be ratified on attaining majority.',
    options: [
      {
        id: 'q-law-01-a',
        body: 'Voidable at the option of the minor',
        position: 1,
        isCorrect: false,
      },
      { id: 'q-law-01-b', body: 'Void ab initio', position: 2, isCorrect: true },
      {
        id: 'q-law-01-c',
        body: 'Valid if ratified upon attaining majority',
        position: 3,
        isCorrect: false,
      },
      {
        id: 'q-law-01-d',
        body: 'Illegal and punishable under Section 23',
        position: 4,
        isCorrect: false,
      },
    ],
  },
  {
    id: 'q-law-02',
    quizId: QUIZ_IDS.FOUNDATION_LAW_QUIZ,
    position: 2,
    marks: 5,
    kind: 'single',
    body: 'Which doctrine protects outsiders dealing with a company against internal management irregularities of which they had no notice?',
    explanation:
      'The Doctrine of Indoor Management (Turquand’s Rule) protects external parties acting in good faith from internal procedural lapses inside the company.',
    options: [
      { id: 'q-law-02-a', body: 'Doctrine of Ultra Vires', position: 1, isCorrect: false },
      { id: 'q-law-02-b', body: 'Doctrine of Constructive Notice', position: 2, isCorrect: false },
      {
        id: 'q-law-02-c',
        body: 'Doctrine of Indoor Management (Turquand’s Rule)',
        position: 3,
        isCorrect: true,
      },
      { id: 'q-law-02-d', body: 'Doctrine of Alter Ego', position: 4, isCorrect: false },
    ],
  },
  {
    id: 'q-law-03',
    quizId: QUIZ_IDS.FOUNDATION_LAW_QUIZ,
    position: 3,
    marks: 5,
    kind: 'single',
    body: 'Under the Companies Act, 2013, what is the maximum number of members permitted in a Private Company (excluding current and former employees)?',
    explanation:
      'Section 2(68) of the Companies Act, 2013 caps a private company at 200 members (joint holders counted as one, and excluding employees/ex-employees).',
    options: [
      { id: 'q-law-03-a', body: '50 members', position: 1, isCorrect: false },
      { id: 'q-law-03-b', body: '100 members', position: 2, isCorrect: false },
      { id: 'q-law-03-c', body: '200 members', position: 3, isCorrect: true },
      { id: 'q-law-03-d', body: '500 members', position: 4, isCorrect: false },
    ],
  },
  {
    id: 'q-law-04',
    quizId: QUIZ_IDS.FOUNDATION_LAW_QUIZ,
    position: 4,
    marks: 5,
    kind: 'single',
    body: 'A contingent contract dependent on the happening of an impossible event is:',
    explanation:
      'Under Section 36 of the Indian Contract Act, 1872, contingent agreements to do or not do anything if an impossible event happens are void, whether or not impossibility is known at the time.',
    options: [
      {
        id: 'q-law-04-a',
        body: 'Void whether impossibility is known or unknown to the parties',
        position: 1,
        isCorrect: true,
      },
      {
        id: 'q-law-04-b',
        body: 'Valid if both parties believed the event was possible',
        position: 2,
        isCorrect: false,
      },
      {
        id: 'q-law-04-c',
        body: 'Voidable at the promisor’s option',
        position: 3,
        isCorrect: false,
      },
      {
        id: 'q-law-04-d',
        body: 'Enforceable after reasonable time',
        position: 4,
        isCorrect: false,
      },
    ],
  },

  // Quiz 3: Taxation Mock (3 questions, open window until 2027-01-30)
  {
    id: 'q-tax-01',
    quizId: QUIZ_IDS.INTER_TAX_SCHEDULED,
    position: 1,
    marks: 4,
    kind: 'single',
    body: 'Under Section 16(2) of the CGST Act, 2017, what is the maximum time limit to avail Input Tax Credit (ITC) for invoices pertaining to FY 2025-26?',
    explanation:
      'ITC in respect of any invoice for a financial year cannot be availed after 30th November following the end of the financial year or furnishing of the relevant annual return, whichever is earlier.',
    options: [
      {
        id: 'q-tax-01-a',
        body: '30th September following the end of FY or annual return, whichever is earlier',
        position: 1,
        isCorrect: false,
      },
      {
        id: 'q-tax-01-b',
        body: '30th November following the end of FY or annual return, whichever is earlier',
        position: 2,
        isCorrect: true,
      },
      {
        id: 'q-tax-01-c',
        body: '31st December following the end of FY',
        position: 3,
        isCorrect: false,
      },
      {
        id: 'q-tax-01-d',
        body: '31st March of the next financial year',
        position: 4,
        isCorrect: false,
      },
    ],
  },
  {
    id: 'q-tax-02',
    quizId: QUIZ_IDS.INTER_TAX_SCHEDULED,
    position: 2,
    marks: 4,
    kind: 'single',
    body: 'Under Section 44ADA of the Income-tax Act, 1961, what is the minimum presumptive income percentage for specified professionals (including Chartered Accountants)?',
    explanation:
      'Section 44ADA deems 50% of the total gross receipts of the profession (or a higher sum claimed by the assessee) as profits and gains of profession.',
    options: [
      { id: 'q-tax-02-a', body: '8% of gross receipts', position: 1, isCorrect: false },
      { id: 'q-tax-02-b', body: '6% of digital receipts', position: 2, isCorrect: false },
      { id: 'q-tax-02-c', body: '50% of gross receipts', position: 3, isCorrect: true },
      { id: 'q-tax-02-d', body: '40% of net taxable turnover', position: 4, isCorrect: false },
    ],
  },
  {
    id: 'q-tax-03',
    quizId: QUIZ_IDS.INTER_TAX_SCHEDULED,
    position: 3,
    marks: 4,
    kind: 'single',
    body: 'Which supply is treated as neither a supply of goods nor a supply of services under Schedule III of the CGST Act, 2017?',
    explanation:
      'Schedule III covers services by an employee to the employer in the course of or in relation to employment.',
    options: [
      {
        id: 'q-tax-03-a',
        body: 'Transfer of title in goods under an instalment agreement',
        position: 1,
        isCorrect: false,
      },
      {
        id: 'q-tax-03-b',
        body: 'Services by an employee to the employer in relation to employment',
        position: 2,
        isCorrect: true,
      },
      {
        id: 'q-tax-03-c',
        body: 'Renting of commercial immovable property',
        position: 3,
        isCorrect: false,
      },
      {
        id: 'q-tax-03-d',
        body: 'Temporary transfer of intellectual property rights',
        position: 4,
        isCorrect: false,
      },
    ],
  },
];

// Mutable Wave 1 in-memory stores (simulates server state across routes within a browser session)
const attemptStore: AttemptsRow[] = [
  {
    id: ATTEMPT_IDS.LAW_COMPLETED,
    quiz_id: QUIZ_IDS.FOUNDATION_LAW_QUIZ,
    student_id: MOCK_CURRENT_STUDENT.id,
    started_at: '2026-11-28T10:00:00.000Z',
    submitted_at: '2026-11-28T10:12:30.000Z',
    status: 'graded',
    attempt_number: 1,
  },
];

const answersStore: Record<string, Record<string, readonly string[]>> = {
  [ATTEMPT_IDS.LAW_COMPLETED]: {
    'q-law-01': ['q-law-01-b'], // correct (+5)
    'q-law-02': ['q-law-02-c'], // correct (+5)
    'q-law-03': ['q-law-03-b'], // wrong (-1)
    'q-law-04': [], // unattempted (0)
  },
};

const resultsStore: Record<string, ResultsRow> = {
  [ATTEMPT_IDS.LAW_COMPLETED]: {
    attempt_id: ATTEMPT_IDS.LAW_COMPLETED,
    score: 9,
    max_score: 20,
    passed: false,
    graded_at: '2026-11-28T10:12:31.000Z',
  },
};

const violationsStore: Record<string, ViolationsRow[]> = {
  [ATTEMPT_IDS.LAW_COMPLETED]: [],
};

const DYNAMIC_RESULTS_STORAGE_PREFIX = 'ca:exam:mock-result:';

function saveResultToBrowserStorage(
  storage: StorageLike | null,
  payload: AttemptResultPayload,
): void {
  if (!storage) return;
  try {
    storage.setItem(
      `${DYNAMIC_RESULTS_STORAGE_PREFIX}${payload.attempt.id}`,
      JSON.stringify(payload),
    );
  } catch {
    // Ignore quota errors
  }
}

function readResultFromBrowserStorage(
  storage: StorageLike | null,
  attemptId: string,
): AttemptResultPayload | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(`${DYNAMIC_RESULTS_STORAGE_PREFIX}${attemptId}`);
    if (!raw) return null;
    return JSON.parse(raw) as AttemptResultPayload;
  } catch {
    return null;
  }
}

export function listQuizSummaries(): readonly QuizSummaryCard[] {
  return MOCK_QUIZZES.map(({ quiz, courseTitle, levelLabel }) => {
    const questions = PRIVATE_QUESTION_BANK.filter((q) => q.quizId === quiz.id);
    const totalMarks = questions.reduce((sum, q) => sum + q.marks, 0);
    const studentAttempts = attemptStore.filter((a) => a.quiz_id === quiz.id);
    const activeAttempt = studentAttempts.find((a) => a.status === 'in_progress') ?? null;
    const completedAttempts = studentAttempts.filter((a) => a.status !== 'in_progress');
    const latestCompleted = completedAttempts[completedAttempts.length - 1] ?? null;
    const latestResult = latestCompleted ? (resultsStore[latestCompleted.id] ?? null) : null;

    return {
      quiz,
      courseTitle,
      levelLabel,
      questionCount: questions.length,
      totalMarks,
      attemptsUsed: studentAttempts.length,
      activeAttemptId: activeAttempt?.id ?? null,
      latestCompletedAttemptId: latestCompleted?.id ?? null,
      latestScore: latestResult?.score ?? null,
      latestPassed: latestResult?.passed ?? null,
      leaderboardAvailable: quiz.kind === 'mock' || completedAttempts.length > 0,
    };
  });
}

export function getQuizMeta(quizId: string): {
  readonly quiz: QuizzesRow;
  readonly courseTitle: string;
  readonly levelLabel: string;
  readonly questionCount: number;
  readonly totalMarks: number;
  readonly attemptsUsed: number;
  readonly latestCompletedAttemptId: string | null;
} | null {
  const entry = MOCK_QUIZZES.find((item) => item.quiz.id === quizId);
  if (!entry) return null;
  const questions = PRIVATE_QUESTION_BANK.filter((q) => q.quizId === quizId);
  const totalMarks = questions.reduce((sum, q) => sum + q.marks, 0);
  const studentAttempts = attemptStore.filter((a) => a.quiz_id === quizId);
  const completed = studentAttempts.filter((a) => a.status !== 'in_progress');
  const latest = completed[completed.length - 1] ?? null;

  return {
    quiz: entry.quiz,
    courseTitle: entry.courseTitle,
    levelLabel: entry.levelLabel,
    questionCount: questions.length,
    totalMarks,
    attemptsUsed: studentAttempts.length,
    latestCompletedAttemptId: latest?.id ?? null,
  };
}

/**
 * Returns an active attempt with strictly sanitized question/option payloads.
 * Correct answers (`isCorrect`) and `explanation` are NEVER included.
 */
export function startOrResumeMockAttempt(quizId: string): ActiveAttemptPayload | null {
  const entry = MOCK_QUIZZES.find((item) => item.quiz.id === quizId);
  if (!entry) return null;

  const nowIso = new Date().toISOString();
  let attempt = attemptStore.find((a) => a.quiz_id === quizId && a.status === 'in_progress');

  if (!attempt) {
    const existingCount = attemptStore.filter((a) => a.quiz_id === quizId).length;
    if (existingCount >= entry.quiz.max_attempts) {
      return null;
    }
    const newAttemptId = `attempt-${quizId.slice(-4)}-${existingCount + 1}-${Date.now()}`;
    attempt = {
      id: newAttemptId,
      quiz_id: quizId,
      student_id: MOCK_CURRENT_STUDENT.id,
      started_at: nowIso,
      submitted_at: null,
      status: 'in_progress',
      attempt_number: existingCount + 1,
    };
    attemptStore.push(attempt);
    answersStore[newAttemptId] = {};
    violationsStore[newAttemptId] = [];
  }

  const rawQuestions = PRIVATE_QUESTION_BANK.filter((q) => q.quizId === quizId).sort(
    (a, b) => a.position - b.position,
  );
  const safeQuestions: readonly AttemptQuestionView[] = sanitizeAttemptQuestions(rawQuestions);

  const attemptAnswers = answersStore[attempt.id] ?? {};
  const savedAnswers = Object.entries(attemptAnswers).map(([questionId, optionIds]) => ({
    attempt_id: attempt.id,
    question_id: questionId,
    selected_option_ids: optionIds,
    saved_at: nowIso,
  }));

  return {
    quiz: entry.quiz,
    courseTitle: entry.courseTitle,
    attempt,
    serverTimeIso: nowIso,
    questions: safeQuestions,
    savedAnswers,
    violations: violationsStore[attempt.id] ?? [],
  };
}

export function saveMockAttemptAnswers(
  attemptId: string,
  answers: readonly {
    readonly questionId: string;
    readonly selectedOptionIds: readonly string[];
  }[],
): void {
  const existing = answersStore[attemptId] ?? {};
  const updated: Record<string, readonly string[]> = { ...existing };
  for (const item of answers) {
    updated[item.questionId] = [...item.selectedOptionIds];
  }
  answersStore[attemptId] = updated;
}

function buildResultBreakdownAndReview(
  quiz: QuizzesRow,
  attempt: AttemptsRow,
  questions: readonly InternalQuestionRecord[],
  answersMap: Readonly<Record<string, readonly string[]>>,
  answersUnlocked: boolean,
): {
  readonly result: ResultsRow;
  readonly breakdown: ResultBreakdown;
  readonly reviewItems: readonly ResultReviewItem[] | null;
} {
  let correctCount = 0;
  let incorrectCount = 0;
  let unattemptedCount = 0;
  let positiveMarks = 0;
  let negativeDeducted = 0;
  let maxScore = 0;

  const reviewItems: ResultReviewItem[] = [];

  for (const question of questions) {
    maxScore += question.marks;
    const selected = [...(answersMap[question.id] ?? [])].sort();
    const correctIds = question.options
      .filter((o) => o.isCorrect)
      .map((o) => o.id)
      .sort();

    let status: ResultReviewItem['status'] = 'unattempted';
    let marksAwarded = 0;
    let negativeApplied = 0;

    if (selected.length === 0) {
      unattemptedCount++;
      status = 'unattempted';
    } else if (
      selected.length === correctIds.length &&
      selected.every((id, idx) => id === correctIds[idx])
    ) {
      correctCount++;
      positiveMarks += question.marks;
      marksAwarded = question.marks;
      status = 'correct';
    } else {
      incorrectCount++;
      negativeApplied = quiz.negative_marks;
      negativeDeducted += negativeApplied;
      marksAwarded = -negativeApplied;
      status = 'incorrect';
    }

    if (answersUnlocked) {
      reviewItems.push({
        questionId: question.id,
        position: question.position,
        body: question.body,
        kind: question.kind,
        marks: question.marks,
        negativeMarksApplied: negativeApplied,
        marksAwarded,
        options: question.options.map((o) => ({
          id: o.id,
          body: o.body,
          position: o.position,
        })),
        selectedOptionIds: selected,
        correctOptionIds: correctIds,
        explanation: question.explanation,
        status,
      });
    }
  }

  const netScore = positiveMarks - negativeDeducted;
  const percent = maxScore > 0 ? (netScore / maxScore) * 100 : 0;
  const attemptedCount = correctCount + incorrectCount;
  const accuracyPercent =
    attemptedCount > 0 ? Math.round((correctCount / attemptedCount) * 100) : 0;

  const result: ResultsRow = {
    attempt_id: attempt.id,
    score: netScore,
    max_score: maxScore,
    passed: percent >= quiz.passing_percent,
    graded_at: attempt.submitted_at ?? new Date().toISOString(),
  };

  return {
    result,
    breakdown: {
      totalQuestions: questions.length,
      attemptedCount,
      correctCount,
      incorrectCount,
      unattemptedCount,
      positiveMarks,
      negativeDeducted,
      netScore,
      maxScore,
      accuracyPercent,
    },
    reviewItems: answersUnlocked ? reviewItems : null,
  };
}

export function submitAndGradeMockAttempt(input: {
  readonly attemptId: string;
  readonly quizId: string;
  readonly finalAnswers: Readonly<Record<string, readonly string[]>>;
  readonly violations: readonly ViolationsRow[];
  readonly reason: SubmissionReason;
  readonly storage?: StorageLike | null;
}): AttemptResultPayload | null {
  const entry = MOCK_QUIZZES.find((item) => item.quiz.id === input.quizId);
  if (!entry) return null;

  const nowIso = new Date().toISOString();
  answersStore[input.attemptId] = { ...input.finalAnswers };
  violationsStore[input.attemptId] = [...input.violations];

  const attemptIndex = attemptStore.findIndex((a) => a.id === input.attemptId);
  const existingAttempt = attemptIndex >= 0 ? attemptStore[attemptIndex] : undefined;
  const gradedAttempt: AttemptsRow = {
    id: input.attemptId,
    quiz_id: input.quizId,
    student_id: MOCK_CURRENT_STUDENT.id,
    started_at: existingAttempt?.started_at ?? nowIso,
    submitted_at: existingAttempt?.submitted_at ?? nowIso,
    status: 'graded',
    attempt_number: existingAttempt?.attempt_number ?? 1,
  };

  if (attemptIndex >= 0) {
    attemptStore[attemptIndex] = gradedAttempt;
  } else {
    attemptStore.push(gradedAttempt);
  }

  const questions = PRIVATE_QUESTION_BANK.filter((q) => q.quizId === input.quizId).sort(
    (a, b) => a.position - b.position,
  );
  const gate = canUnlockAnswerReview({
    showAnswersAfterClose: entry.quiz.show_answers_after_close,
    attemptStatus: gradedAttempt.status,
    quizEndsAtIso: entry.quiz.ends_at,
    nowMs: Date.now(),
  });

  const computed = buildResultBreakdownAndReview(
    entry.quiz,
    gradedAttempt,
    questions,
    input.finalAnswers,
    gate.unlocked,
  );
  resultsStore[gradedAttempt.id] = computed.result;

  const payload: AttemptResultPayload = {
    quiz: entry.quiz,
    courseTitle: entry.courseTitle,
    attempt: gradedAttempt,
    result: computed.result,
    breakdown: computed.breakdown,
    violationCount: input.violations.length,
    answersUnlocked: gate.unlocked,
    lockReason: gate.lockReason,
    reviewItems: computed.reviewItems,
  };

  saveResultToBrowserStorage(input.storage ?? null, payload);
  return payload;
}

export function getAttemptResultPayload(
  quizId: string,
  attemptId: string,
  storage?: StorageLike | null,
): AttemptResultPayload | null {
  const fromBrowser = readResultFromBrowserStorage(storage ?? null, attemptId);
  if (fromBrowser && fromBrowser.quiz.id === quizId) {
    return fromBrowser;
  }

  const entry = MOCK_QUIZZES.find((item) => item.quiz.id === quizId);
  const attempt = attemptStore.find((a) => a.id === attemptId && a.quiz_id === quizId);
  if (!entry || !attempt) return null;

  const questions = PRIVATE_QUESTION_BANK.filter((q) => q.quizId === quizId).sort(
    (a, b) => a.position - b.position,
  );
  const answersMap = answersStore[attemptId] ?? {};
  const gate = canUnlockAnswerReview({
    showAnswersAfterClose: entry.quiz.show_answers_after_close,
    attemptStatus: attempt.status,
    quizEndsAtIso: entry.quiz.ends_at,
    nowMs: Date.now(),
  });

  const computed = buildResultBreakdownAndReview(
    entry.quiz,
    attempt,
    questions,
    answersMap,
    gate.unlocked,
  );

  return {
    quiz: entry.quiz,
    courseTitle: entry.courseTitle,
    attempt,
    result: resultsStore[attemptId] ?? computed.result,
    breakdown: computed.breakdown,
    violationCount: (violationsStore[attemptId] ?? []).length,
    answersUnlocked: gate.unlocked,
    lockReason: gate.lockReason,
    reviewItems: computed.reviewItems,
  };
}

// ---------------------------------------------------------------------------
// Leaderboard Mock Data (Tie-aware precomputed entries)
// ---------------------------------------------------------------------------

const LEADERBOARD_PARTICIPANTS: Record<string, readonly UnrankedLeaderboardEntry[]> = {
  [QUIZ_IDS.INTER_ACC_MOCK]: [
    {
      studentId: 'st-101',
      studentName: 'Raghav Kulkarni',
      score: 20,
      attemptDurationSeconds: 1840,
    },
    { studentId: 'st-102', studentName: 'Sneha Iyer', score: 16, attemptDurationSeconds: 2100 },
    { studentId: 'st-103', studentName: 'Karan Malhotra', score: 16, attemptDurationSeconds: 2390 },
    { studentId: 'st-104', studentName: 'Pooja Nair', score: 15, attemptDurationSeconds: 2450 },
    {
      studentId: MOCK_CURRENT_STUDENT.id,
      studentName: MOCK_CURRENT_STUDENT.name,
      score: 11,
      attemptDurationSeconds: 2620,
    },
    {
      studentId: 'st-106',
      studentName: 'Vikramaditya Rao',
      score: 10,
      attemptDurationSeconds: 2800,
    },
  ],
  [QUIZ_IDS.FOUNDATION_LAW_QUIZ]: [
    { studentId: 'st-201', studentName: 'Devika Sharma', score: 20, attemptDurationSeconds: 510 },
    { studentId: 'st-202', studentName: 'Aditya Bansal', score: 15, attemptDurationSeconds: 615 },
    {
      studentId: 'st-203',
      studentName: 'Meenakshi Pillai',
      score: 15,
      attemptDurationSeconds: 690,
    },
    {
      studentId: MOCK_CURRENT_STUDENT.id,
      studentName: MOCK_CURRENT_STUDENT.name,
      score: 9,
      attemptDurationSeconds: 750,
    },
    {
      studentId: 'st-204',
      studentName: 'Harshvardhan Joshi',
      score: 9,
      attemptDurationSeconds: 820,
    },
  ],
  [QUIZ_IDS.INTER_TAX_SCHEDULED]: [
    { studentId: 'st-301', studentName: 'Niharika Verma', score: 12, attemptDurationSeconds: 1320 },
    { studentId: 'st-302', studentName: 'Siddharth Menon', score: 8, attemptDurationSeconds: 1580 },
  ],
};

export function getQuizLeaderboardPayload(
  quizId: string,
  nowMs: number = Date.now(),
): QuizLeaderboardPayload | null {
  const entry = MOCK_QUIZZES.find((item) => item.quiz.id === quizId);
  if (!entry) return null;

  const questions = PRIVATE_QUESTION_BANK.filter((q) => q.quizId === quizId);
  const maxScore = questions.reduce((sum, q) => sum + q.marks, 0);
  const endsAtMs = entry.quiz.ends_at ? Date.parse(entry.quiz.ends_at) : null;
  const isClosed = endsAtMs === null || Number.isNaN(endsAtMs) || nowMs >= endsAtMs;

  const rawEntries = LEADERBOARD_PARTICIPANTS[quizId] ?? [];
  const ranked: readonly LeaderboardRowView[] = isClosed
    ? rankLeaderboardEntries(rawEntries, {
        quizId,
        maxScore,
        currentStudentId: MOCK_CURRENT_STUDENT.id,
      })
    : [];

  return {
    quiz: entry.quiz,
    courseTitle: entry.courseTitle,
    maxScore,
    totalParticipants: rawEntries.length,
    isClosed,
    entries: ranked,
  };
}

// ---------------------------------------------------------------------------
// Descriptive Assignments & JSON Annotation Feedback Mock Data
// ---------------------------------------------------------------------------

const MOCK_ANNOTATION_DOC: SheetAnnotationDocument = {
  version: 1,
  totalPages: 2,
  maxMarks: 25,
  pagePreviews: [
    {
      page: 1,
      heading: 'Q1. Lease Liability & Right-of-Use Computation (AS 19)',
      excerptLines: [
        'Given: Fair value of machinery = ₹12,50,000; Lease term = 4 years.',
        'Annual lease rental = ₹3,60,000 payable at year end; IRR = 10%.',
        'Step 1: PV of Minimum Lease Payments = ₹3,60,000 × 3.1699 = ₹11,41,164.',
        'Step 2: Since PV (₹11,41,164) covers substantial fair value and term covers useful life,',
        '        this is classified as a Finance Lease in the books of Lessee.',
        'Working Note: Interest schedule Year 1 = 10% × ₹11,41,164 = ₹1,14,116.',
      ],
    },
    {
      page: 2,
      heading: 'Q2. Journal Entries & Balance Sheet Disclosure',
      excerptLines: [
        'Year 1 Entry: Machinery A/c Dr. ₹11,41,164  To Lessor A/c ₹11,41,164.',
        'Depreciation (SLM 4 yrs) = ₹11,41,164 / 4 = ₹2,85,291.',
        'Disclosure Note: Minimum lease payments split into <1 yr and 1–5 yrs missing.',
      ],
    },
  ],
  items: [
    {
      id: 'ann-1',
      page: 1,
      xPercent: 6,
      yPercent: 28,
      widthPercent: 86,
      heightPercent: 18,
      type: 'tick',
      label: '+10 marks · Accurate PV factor & Finance Lease classification',
      marksDelta: 10,
      comment: 'Clear working note on PV of MLP using 10% annuity factor (3.1699).',
    },
    {
      id: 'ann-2',
      page: 1,
      xPercent: 6,
      yPercent: 66,
      widthPercent: 84,
      heightPercent: 16,
      type: 'highlight',
      label: '+6 marks · Year 1 interest split correct',
      marksDelta: 6,
      comment: 'Correctly separated ₹1,14,116 interest and ₹2,45,884 principal repayment.',
    },
    {
      id: 'ann-3',
      page: 2,
      xPercent: 6,
      yPercent: 24,
      widthPercent: 86,
      heightPercent: 22,
      type: 'tick',
      label: '+5 marks · Journal & SLM depreciation accurate',
      marksDelta: 5,
      comment: 'Journal entries follow Schedule III presentation.',
    },
    {
      id: 'ann-4',
      page: 2,
      xPercent: 6,
      yPercent: 58,
      widthPercent: 86,
      heightPercent: 20,
      type: 'cross',
      label: '-4 marks · Maturity analysis table omitted',
      marksDelta: 0,
      comment:
        'AS 19 Para 22(c) requires maturity breakdown: not later than 1 year vs 1–5 years. Deducted 4 marks.',
    },
  ],
};

const assignmentSubmissions: Record<
  string,
  {
    readonly submission: SubmissionsRow;
    readonly fileName: string;
    readonly fileType: 'pdf' | 'image';
  }
> = {
  [ASSIGNMENT_IDS.AS19_CASE_STUDY]: {
    submission: {
      id: '66666666-6666-4666-8666-666666666601',
      assignment_id: ASSIGNMENT_IDS.AS19_CASE_STUDY,
      student_id: MOCK_CURRENT_STUDENT.id,
      storage_path: 'submissions/as19-ananya-deshmukh.pdf',
      status: 'evaluated',
      submitted_at: '2026-12-06T16:40:00.000Z',
    },
    fileName: 'AS19-Lease-Computation-Ananya.pdf',
    fileType: 'pdf',
  },
};

const MOCK_ASSIGNMENTS: readonly {
  readonly assignment: AssignmentView['assignment'];
  readonly courseTitle: string;
  readonly maxMarks: number;
  readonly evaluation: AssignmentView['evaluation'];
}[] = [
  {
    assignment: {
      id: ASSIGNMENT_IDS.AS19_CASE_STUDY,
      course_id: 'aaaa1111-1111-4111-8111-111111111101',
      title: 'AS 19 Leases — Handwritten Working Notes & Journal Entries',
      instructions:
        'Solve the 25-mark practical problem on Finance Lease amortisation and Schedule III disclosures on ruled sheets. Scan clearly into a single PDF or sharp JPEG/PNG images.',
      starts_at: '2026-12-01T00:00:00.000Z',
      ends_at: '2027-01-25T18:30:00.000Z',
      published: true,
    },
    courseTitle: 'Paper 1: Advanced Accounting',
    maxMarks: 25,
    evaluation: {
      marks: 21,
      facultyName: 'CA Rajeshwar Kulkarni',
      comments:
        'Strong presentation and accurate PV workings. Always include the AS 19 maturity buckets table at the end to score full marks in ICAI exams.',
      evaluatedAt: '2026-12-08T11:15:00.000Z',
      annotation: MOCK_ANNOTATION_DOC,
    },
  },
  {
    assignment: {
      id: ASSIGNMENT_IDS.AUDIT_VOUCHING_SHEET,
      course_id: 'aaaa1111-1111-4111-8111-111111111104',
      title: 'SA 500 Audit Evidence — Vouching & Verification Case Sheet',
      instructions:
        'Draft audit procedures for verifying Trade Receivables and Contingent Liabilities for a listed manufacturing client. Upload your handwritten PDF or photo.',
      starts_at: '2026-12-05T00:00:00.000Z',
      ends_at: '2027-01-28T18:30:00.000Z',
      published: true,
    },
    courseTitle: 'Paper 5: Auditing and Ethics',
    maxMarks: 20,
    evaluation: null,
  },
];

export function listAssignments(): readonly AssignmentView[] {
  return MOCK_ASSIGNMENTS.map((entry) => {
    const sub = assignmentSubmissions[entry.assignment.id] ?? null;
    return {
      assignment: entry.assignment,
      courseTitle: entry.courseTitle,
      maxMarks: entry.maxMarks,
      submission: sub?.submission ?? null,
      submissionFileName: sub?.fileName ?? null,
      submissionFileType: sub?.fileType ?? null,
      evaluation: sub?.submission.status === 'evaluated' ? entry.evaluation : null,
    };
  });
}

export function getAssignmentById(assignmentId: string): AssignmentView | null {
  return listAssignments().find((item) => item.assignment.id === assignmentId) ?? null;
}

export function submitMockAssignmentUpload(input: {
  readonly assignmentId: string;
  readonly fileName: string;
  readonly fileType: 'pdf' | 'image';
}): AssignmentView | null {
  const entry = MOCK_ASSIGNMENTS.find((item) => item.assignment.id === input.assignmentId);
  if (!entry) return null;

  const submission: SubmissionsRow = {
    id: `sub-${input.assignmentId.slice(-4)}-${Date.now()}`,
    assignment_id: input.assignmentId,
    student_id: MOCK_CURRENT_STUDENT.id,
    storage_path: `submissions/${input.assignmentId}/${input.fileName}`,
    status: 'submitted',
    submitted_at: new Date().toISOString(),
  };

  assignmentSubmissions[input.assignmentId] = {
    submission,
    fileName: input.fileName,
    fileType: input.fileType,
  };

  return getAssignmentById(input.assignmentId);
}

// ---------------------------------------------------------------------------
// Support & Community Hub Mock Data
// ---------------------------------------------------------------------------

export const MOCK_DOUBT_TOPICS: readonly DoubtTopicView[] = [
  {
    id: 'topic-1',
    lesson_id: 'lesson-as19-01',
    lessonTitle: 'Lesson 4.2 · AS 19 Lessee Accounting',
    courseTitle: 'Paper 1: Advanced Accounting',
    author_id: MOCK_CURRENT_STUDENT.id,
    authorName: MOCK_CURRENT_STUDENT.name,
    authorRole: 'student',
    title: 'Initial direct costs vs executory costs in Finance Lease',
    body: 'Sir, when a lessee incurs stamp duty and legal fees to execute a finance lease, do we capitalise them into the Right-of-Use / Leased Asset value or expense them in Year 1 P&L?',
    created_at: '2026-12-12T08:30:00.000Z',
    replyCount: 2,
    resolved: true,
  },
  {
    id: 'topic-2',
    lesson_id: 'lesson-gst-03',
    lessonTitle: 'Lesson 7.1 · Blocked Credit u/s 17(5)',
    courseTitle: 'Paper 3: Taxation',
    author_id: 'st-202',
    authorName: 'Aditya Bansal',
    authorRole: 'student',
    title: 'ITC on motor vehicle used for goods transport vs passenger seating <= 13',
    body: 'If a CA firm buys a 7-seater SUV solely for client visits, is ITC blocked under Section 17(5)(a)? What if it is used by an authorised driving school?',
    created_at: '2026-12-13T11:15:00.000Z',
    replyCount: 1,
    resolved: true,
  },
  {
    id: 'topic-3',
    lesson_id: 'lesson-as19-01',
    lessonTitle: 'Lesson 4.2 · AS 19 Lessee Accounting',
    courseTitle: 'Paper 1: Advanced Accounting',
    author_id: 'st-102',
    authorName: 'Sneha Iyer',
    authorRole: 'student',
    title: 'Which discount rate applies if implicit rate is not determinable?',
    body: 'In ICAI RTP questions, sometimes the lessor implicit rate is missing and only incremental borrowing rate is given. Should we mention that assumption explicitly in the note?',
    created_at: '2026-12-14T04:10:00.000Z',
    replyCount: 0,
    resolved: false,
  },
];

export const MOCK_DOUBT_REPLIES: readonly DoubtReplyView[] = [
  {
    id: 'reply-1',
    topic_id: 'topic-1',
    author_id: 'fac-01',
    authorName: 'CA Rajeshwar Kulkarni',
    authorRole: 'faculty',
    body: 'Initial direct costs directly attributable to negotiating and securing a finance lease (such as stamp duty and legal documentation fees) are added to the amount recognised as an asset under AS 19.',
    created_at: '2026-12-12T09:05:00.000Z',
    isOwn: false,
  },
  {
    id: 'reply-2',
    topic_id: 'topic-1',
    author_id: MOCK_CURRENT_STUDENT.id,
    authorName: MOCK_CURRENT_STUDENT.name,
    authorRole: 'student',
    body: 'Thank you Sir! And recurring maintenance/insurance executory costs go directly to P&L as incurred, right?',
    created_at: '2026-12-12T09:20:00.000Z',
    isOwn: true,
  },
  {
    id: 'reply-3',
    topic_id: 'topic-2',
    author_id: 'fac-02',
    authorName: 'CA Nandini Srinivasan',
    authorRole: 'faculty',
    body: 'Yes — ITC is blocked for the 7-seater SUV used for client visits because approved seating capacity is ≤ 13 persons (including driver). However, a driving school qualifies under the specific exception in Sec 17(5)(a)(C) and can claim ITC.',
    created_at: '2026-12-13T12:00:00.000Z',
    isOwn: false,
  },
];

export const MOCK_ANNOUNCEMENTS: readonly AnnouncementView[] = [
  {
    id: 'ann-101',
    batch_id: MOCK_CURRENT_STUDENT.batchId,
    batchTitle: MOCK_CURRENT_STUDENT.batchTitle,
    title: 'Revised Mock Test #04 Schedule & Proctoring Guidelines',
    body: 'Advanced Accounting Mock #04 is now live. Keep fullscreen enabled throughout the 60-minute window; switching tabs more than 3 times auto-submits your attempt.',
    published_at: '2026-12-14T05:00:00.000Z',
    created_at: '2026-12-14T04:50:00.000Z',
    isRead: false,
  },
  {
    id: 'ann-102',
    batch_id: null,
    batchTitle: null,
    title: 'ICAI May 2027 Statutory Amendments PDF Uploaded',
    body: 'Updated Direct Tax & GST amendment handouts applicable for May 2027 examinations are now available inside Paper 3 lesson notes.',
    published_at: '2026-12-12T10:00:00.000Z',
    created_at: '2026-12-12T09:45:00.000Z',
    isRead: true,
  },
  {
    id: 'ann-103',
    batch_id: MOCK_CURRENT_STUDENT.batchId,
    batchTitle: MOCK_CURRENT_STUDENT.batchTitle,
    title: 'Handwritten Answer Sheet Evaluation Turnaround',
    body: 'Faculty evaluation for AS 19 Leases descriptive sheets has been published. Open Descriptive Assignments to inspect page-by-page annotations.',
    published_at: '2026-12-08T12:00:00.000Z',
    created_at: '2026-12-08T11:55:00.000Z',
    isRead: true,
  },
];

export const MOCK_NOTIFICATIONS: readonly NotificationsRow[] = [
  {
    id: 'notif-1',
    student_id: MOCK_CURRENT_STUDENT.id,
    kind: 'live_class',
    title: 'Live Doubt Clinic opens soon',
    body: 'CA Inter Advanced Accounting Doubt Clinic Google Meet link unlocks 15 minutes before class starts.',
    read_at: null,
    created_at: '2026-12-14T06:00:00.000Z',
  },
  {
    id: 'notif-2',
    student_id: MOCK_CURRENT_STUDENT.id,
    kind: 'assignment',
    title: 'Descriptive Sheet Evaluated: 21 / 25',
    body: 'CA Rajeshwar Kulkarni published annotated feedback on your AS 19 Leases answer sheet.',
    read_at: null,
    created_at: '2026-12-08T11:16:00.000Z',
  },
  {
    id: 'notif-3',
    student_id: MOCK_CURRENT_STUDENT.id,
    kind: 'exam',
    title: 'Result Ready: Business Laws Checkpoint',
    body: 'Your graded attempt and full answer explanations are now unlocked.',
    read_at: '2026-12-02T09:30:00.000Z',
    created_at: '2026-12-01T18:35:00.000Z',
  },
];

export const DEFAULT_NOTIFICATION_PREFERENCES: NotificationPreferenceRequest = {
  email: true,
  whatsapp: true,
  webPush: false,
};

/**
 * Generates live class schedule items relative to `anchorNowMs` so all Meet link
 * window states (enrolled+open, enrolled+locked >15m, unenrolled, ended) are represented cleanly.
 * Note: `meetUrl` is filtered through `getLiveClassAccessState` so hidden links are never leaked.
 */
export function getMockLiveClasses(anchorNowMs: number): readonly LiveClassPublicView[] {
  const raw = [
    {
      id: 'lc-1',
      batchId: MOCK_CURRENT_STUDENT.batchId,
      batchTitle: MOCK_CURRENT_STUDENT.batchTitle,
      title: 'AS 19 Leases & Schedule III Live Doubt Clinic',
      facultyName: 'CA Rajeshwar Kulkarni',
      startsAt: new Date(anchorNowMs + 5 * 60_000).toISOString(),
      endsAt: new Date(anchorNowMs + 95 * 60_000).toISOString(),
      isEnrolled: true,
      meetUrl: 'https://meet.google.com/ca-inter-acc-clinic',
      recordingLessonId: null,
    },
    {
      id: 'lc-2',
      batchId: MOCK_CURRENT_STUDENT.batchId,
      batchTitle: MOCK_CURRENT_STUDENT.batchTitle,
      title: 'GST Place of Supply & Input Tax Credit Marathon',
      facultyName: 'CA Nandini Srinivasan',
      startsAt: new Date(anchorNowMs + 3 * 60 * 60_000).toISOString(),
      endsAt: new Date(anchorNowMs + 4.5 * 60 * 60_000).toISOString(),
      isEnrolled: true,
      meetUrl: 'https://meet.google.com/ca-inter-gst-marathon',
      recordingLessonId: null,
    },
    {
      id: 'lc-3',
      batchId: '99999999-9999-4999-8999-999999999903',
      batchTitle: 'CA Final FR — Fast Track Batch',
      title: 'Ind AS 115 Revenue Recognition — Deep Dive',
      facultyName: 'CA Arvind Subramanian',
      startsAt: new Date(anchorNowMs - 10 * 60_000).toISOString(),
      endsAt: new Date(anchorNowMs + 50 * 60_000).toISOString(),
      isEnrolled: false,
      meetUrl: 'https://meet.google.com/ca-final-fr-restricted',
      recordingLessonId: null,
    },
    {
      id: 'lc-4',
      batchId: MOCK_CURRENT_STUDENT.batchId,
      batchTitle: MOCK_CURRENT_STUDENT.batchTitle,
      title: 'SA 500 Audit Evidence Case Workshop',
      facultyName: 'CA Meera Krishnan',
      startsAt: new Date(anchorNowMs - 26 * 60 * 60_000).toISOString(),
      endsAt: new Date(anchorNowMs - 24.5 * 60 * 60_000).toISOString(),
      isEnrolled: true,
      meetUrl: 'https://meet.google.com/ca-inter-audit-ended',
      recordingLessonId: 'lesson-audit-rec-04',
    },
  ];

  return raw.map((item) => {
    const access = getLiveClassAccessState({
      isEnrolled: item.isEnrolled,
      startsAtIso: item.startsAt,
      endsAtIso: item.endsAt,
      meetUrl: item.meetUrl,
      nowMs: anchorNowMs,
    });
    return {
      id: item.id,
      batchId: item.batchId,
      batchTitle: item.batchTitle,
      title: item.title,
      facultyName: item.facultyName,
      startsAt: item.startsAt,
      endsAt: item.endsAt,
      isEnrolled: item.isEnrolled,
      meetUrl: access.visibleMeetUrl,
      recordingLessonId: item.recordingLessonId,
    };
  });
}
