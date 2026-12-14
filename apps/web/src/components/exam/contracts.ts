/**
 * Wave 1 mirrored contract types for G3 Exam & Support UI.
 *
 * NOTE FOR WAVE 2 SWAP:
 * Because `apps/web/package.json` currently depends only on `@ca/ui`, `next`, `react`, and `react-dom`,
 * these interfaces mirror the exact shapes in `packages/contracts/src/tables.ts` and
 * `packages/contracts/src/api.ts`. In Wave 2, replace the mirrored row/request types with
 * direct imports from `@ca/contracts` and live client calls from `@ca/assessment` and `@ca/integrations`.
 */

// ---------------------------------------------------------------------------
// Mirrored @ca/contracts table rows (exact column parity with 0001_core.sql)
// ---------------------------------------------------------------------------

export type QuizKind = 'quiz' | 'mock';
export type QuestionKind = 'single' | 'multiple';
export type StoredAttemptStatus = 'in_progress' | 'submitted' | 'graded';
export type UiAttemptStatus = 'not_started' | StoredAttemptStatus;
export type SubmissionStatus = 'submitted' | 'evaluated';

export interface QuizzesRow {
  readonly id: string;
  readonly course_id: string;
  readonly title: string;
  readonly kind: QuizKind;
  readonly duration_seconds: number | null;
  readonly max_attempts: number;
  readonly passing_percent: number;
  readonly negative_marks: number;
  readonly shuffle_questions: boolean;
  readonly show_answers_after_close: boolean;
  readonly enforce_fullscreen: boolean;
  readonly max_violations: number | null;
  readonly starts_at: string | null;
  readonly ends_at: string | null;
  readonly published: boolean;
}

export interface QuestionsRow {
  readonly id: string;
  readonly body: string;
  readonly kind: QuestionKind;
  readonly explanation: string | null;
  readonly default_marks: number;
}

export interface OptionsRow {
  readonly id: string;
  readonly question_id: string;
  readonly body: string;
  readonly is_correct: boolean;
  readonly position: number;
}

export interface QuizQuestionsRow {
  readonly quiz_id: string;
  readonly question_id: string;
  readonly position: number;
  readonly marks: number;
}

export interface AttemptsRow {
  readonly id: string;
  readonly quiz_id: string;
  readonly student_id: string;
  readonly started_at: string;
  readonly submitted_at: string | null;
  readonly status: StoredAttemptStatus;
  readonly attempt_number: number;
}

export interface AnswersRow {
  readonly attempt_id: string;
  readonly question_id: string;
  readonly selected_option_ids: readonly string[];
  readonly saved_at: string;
}

export interface ResultsRow {
  readonly attempt_id: string;
  readonly score: number;
  readonly max_score: number;
  readonly passed: boolean;
  readonly graded_at: string;
}

export interface ViolationsRow {
  readonly id: string;
  readonly attempt_id: string;
  readonly event_type: ViolationEventType;
  readonly occurred_at: string;
}

export interface AssignmentsRow {
  readonly id: string;
  readonly course_id: string;
  readonly title: string;
  readonly instructions: string | null;
  readonly starts_at: string | null;
  readonly ends_at: string | null;
  readonly published: boolean;
}

export interface SubmissionsRow {
  readonly id: string;
  readonly assignment_id: string;
  readonly student_id: string;
  readonly storage_path: string;
  readonly status: SubmissionStatus;
  readonly submitted_at: string;
}

export interface EvaluationsRow {
  readonly submission_id: string;
  readonly faculty_id: string;
  readonly marks: number;
  readonly comments: string | null;
  readonly annotation: unknown;
  readonly evaluated_at: string;
}

export interface DiscussionTopicsRow {
  readonly id: string;
  readonly lesson_id: string;
  readonly author_id: string;
  readonly title: string;
  readonly body: string;
  readonly created_at: string;
}

export interface DiscussionRepliesRow {
  readonly id: string;
  readonly topic_id: string;
  readonly author_id: string;
  readonly body: string;
  readonly created_at: string;
}

export interface AnnouncementsRow {
  readonly id: string;
  readonly batch_id: string | null;
  readonly title: string;
  readonly body: string;
  readonly published_at: string | null;
  readonly created_at: string;
}

export interface LiveClassesRow {
  readonly id: string;
  readonly batch_id: string;
  readonly title: string;
  readonly starts_at: string;
  readonly ends_at: string;
  readonly meet_url: string;
  readonly recording_lesson_id: string | null;
}

export interface NotificationsRow {
  readonly id: string;
  readonly student_id: string;
  readonly kind: string;
  readonly title: string;
  readonly body: string;
  readonly read_at: string | null;
  readonly created_at: string;
}

export interface NotificationPreferencesRow {
  readonly student_id: string;
  readonly email: boolean;
  readonly whatsapp: boolean;
  readonly web_push: boolean;
}

export interface LeaderboardEntriesRow {
  readonly quiz_id: string;
  readonly student_id: string;
  readonly rank: number;
  readonly score: number;
}

// ---------------------------------------------------------------------------
// Mirrored @ca/contracts API request shapes
// ---------------------------------------------------------------------------

export interface StartAttemptRequest {
  readonly quizId: string;
}

export interface AnswerSelectionInput {
  readonly questionId: string;
  readonly selectedOptionIds: readonly string[];
}

export interface SaveAnswersRequest {
  readonly attemptId: string;
  readonly answers: readonly AnswerSelectionInput[];
}

export interface SubmitAttemptRequest {
  readonly attemptId: string;
}

export interface NotificationPreferenceRequest {
  readonly email: boolean;
  readonly whatsapp: boolean;
  readonly webPush: boolean;
}

export interface PageRequest {
  readonly cursor?: string;
  readonly limit?: number;
}

// ---------------------------------------------------------------------------
// Safe Client Projections & UI Domain Models (Zero Secret / Zero Answer Leak)
// ---------------------------------------------------------------------------

export type ViolationEventType = 'tab_switch' | 'focus_loss' | 'fullscreen_exit';

export type SubmissionReason = 'manual' | 'timer_expired' | 'max_violations' | 'fullscreen_leave';

/**
 * Safe option projection served while an attempt is active.
 * Intentionally omits `is_correct` so answers cannot leak into browser state or network logs.
 */
export interface AttemptOptionView {
  readonly id: string;
  readonly body: string;
  readonly position: number;
}

/**
 * Safe question projection served while an attempt is active.
 * Intentionally omits `explanation` and correct option identifiers.
 */
export interface AttemptQuestionView {
  readonly id: string;
  readonly body: string;
  readonly kind: QuestionKind;
  readonly marks: number;
  readonly position: number;
  readonly options: readonly AttemptOptionView[];
}

export interface ActiveAttemptPayload {
  readonly quiz: QuizzesRow;
  readonly courseTitle: string;
  readonly attempt: AttemptsRow;
  readonly serverTimeIso: string;
  readonly questions: readonly AttemptQuestionView[];
  readonly savedAnswers: readonly AnswersRow[];
  readonly violations: readonly ViolationsRow[];
}

export interface QuizSummaryCard {
  readonly quiz: QuizzesRow;
  readonly courseTitle: string;
  readonly levelLabel: string;
  readonly questionCount: number;
  readonly totalMarks: number;
  readonly attemptsUsed: number;
  readonly activeAttemptId: string | null;
  readonly latestCompletedAttemptId: string | null;
  readonly latestScore: number | null;
  readonly latestPassed: boolean | null;
  readonly leaderboardAvailable: boolean;
}

export interface ResultBreakdown {
  readonly totalQuestions: number;
  readonly attemptedCount: number;
  readonly correctCount: number;
  readonly incorrectCount: number;
  readonly unattemptedCount: number;
  readonly positiveMarks: number;
  readonly negativeDeducted: number;
  readonly netScore: number;
  readonly maxScore: number;
  readonly accuracyPercent: number;
}

/**
 * Answer review item served ONLY when `show_answers_after_close` is true and the attempt/quiz is closed.
 */
export interface ResultReviewItem {
  readonly questionId: string;
  readonly position: number;
  readonly body: string;
  readonly kind: QuestionKind;
  readonly marks: number;
  readonly negativeMarksApplied: number;
  readonly marksAwarded: number;
  readonly options: readonly AttemptOptionView[];
  readonly selectedOptionIds: readonly string[];
  readonly correctOptionIds: readonly string[];
  readonly explanation: string | null;
  readonly status: 'correct' | 'incorrect' | 'unattempted';
}

export interface AttemptResultPayload {
  readonly quiz: QuizzesRow;
  readonly courseTitle: string;
  readonly attempt: AttemptsRow;
  readonly result: ResultsRow;
  readonly breakdown: ResultBreakdown;
  readonly violationCount: number;
  readonly answersUnlocked: boolean;
  readonly lockReason: 'answers_hidden' | 'quiz_still_open' | null;
  readonly reviewItems: readonly ResultReviewItem[] | null;
}

export interface LeaderboardRowView extends LeaderboardEntriesRow {
  readonly studentName: string;
  readonly attemptDurationSeconds: number;
  readonly maxScore: number;
  readonly isCurrentStudent: boolean;
}

export interface QuizLeaderboardPayload {
  readonly quiz: QuizzesRow;
  readonly courseTitle: string;
  readonly maxScore: number;
  readonly totalParticipants: number;
  readonly isClosed: boolean;
  readonly entries: readonly LeaderboardRowView[];
}

export type AnnotationMarkType = 'tick' | 'cross' | 'highlight' | 'comment';

export interface SheetAnnotationItem {
  readonly id: string;
  readonly page: number;
  readonly xPercent: number;
  readonly yPercent: number;
  readonly widthPercent: number;
  readonly heightPercent: number;
  readonly type: AnnotationMarkType;
  readonly label: string;
  readonly marksDelta?: number;
  readonly comment: string;
}

export interface SheetAnnotationDocument {
  readonly version: 1;
  readonly totalPages: number;
  readonly maxMarks: number;
  readonly pagePreviews: readonly {
    readonly page: number;
    readonly heading: string;
    readonly excerptLines: readonly string[];
  }[];
  readonly items: readonly SheetAnnotationItem[];
}

export interface AssignmentView {
  readonly assignment: AssignmentsRow;
  readonly courseTitle: string;
  readonly maxMarks: number;
  readonly submission: SubmissionsRow | null;
  readonly submissionFileName: string | null;
  readonly submissionFileType: 'pdf' | 'image' | null;
  readonly evaluation: {
    readonly marks: number;
    readonly facultyName: string;
    readonly comments: string | null;
    readonly evaluatedAt: string;
    readonly annotation: SheetAnnotationDocument;
  } | null;
}

export interface DoubtTopicView extends DiscussionTopicsRow {
  readonly lessonTitle: string;
  readonly courseTitle: string;
  readonly authorName: string;
  readonly authorRole: 'student' | 'faculty';
  readonly replyCount: number;
  readonly resolved: boolean;
}

export interface DoubtReplyView extends DiscussionRepliesRow {
  readonly authorName: string;
  readonly authorRole: 'student' | 'faculty';
  readonly isOwn: boolean;
}

export interface AnnouncementView extends AnnouncementsRow {
  readonly batchTitle: string | null;
  readonly isRead: boolean;
}

export interface LiveClassPublicView {
  readonly id: string;
  readonly batchId: string;
  readonly batchTitle: string;
  readonly title: string;
  readonly facultyName: string;
  readonly startsAt: string;
  readonly endsAt: string;
  readonly isEnrolled: boolean;
  readonly meetUrl: string | null;
  readonly recordingLessonId: string | null;
}
