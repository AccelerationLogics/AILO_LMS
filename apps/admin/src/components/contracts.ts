/**
 * Local mirror of `@ca/contracts` row and request types for Wave 1 `apps/admin`.
 *
 * Wave 2 TODO (once G1 adds `@ca/contracts` to `apps/admin/package.json`):
 * Replace the mirrored database row and API types below with direct imports:
 * `import type { ... } from '@ca/contracts';`
 *
 * Keep every field name and type strictly aligned with:
 * - `packages/contracts/src/tables.ts`
 * - `packages/contracts/src/api.ts`
 */

// --- Mirrored `@ca/contracts` Row Types (`packages/contracts/src/tables.ts`) ---

export interface ProfilesRow {
  readonly id: string;
  readonly name: string;
  readonly phone: string | null;
  readonly email: string | null;
  readonly role: string;
  readonly created_at: string;
}

export interface CoursesRow {
  readonly id: string;
  readonly title: string;
  readonly description: string | null;
  readonly level: string;
  readonly subject: string | null;
  readonly price_paise: number;
  readonly published: boolean;
  readonly created_at: string;
}

export interface ChaptersRow {
  readonly id: string;
  readonly course_id: string;
  readonly title: string;
  readonly position: number;
}

export interface LessonsRow {
  readonly id: string;
  readonly chapter_id: string;
  readonly title: string;
  readonly position: number;
  readonly is_preview: boolean;
  readonly published: boolean;
}

export interface LessonAssetsRow {
  readonly id: string;
  readonly lesson_id: string;
  readonly kind: string;
  readonly provider_ref: string;
  readonly title: string | null;
  readonly position: number;
}

export interface BatchesRow {
  readonly id: string;
  readonly title: string;
  readonly starts_at: string | null;
  readonly ends_at: string | null;
  readonly published: boolean;
  readonly price_paise: number;
}

export interface BatchCoursesRow {
  readonly batch_id: string;
  readonly course_id: string;
}

export interface FacultyBatchAssignmentsRow {
  readonly faculty_id: string;
  readonly batch_id: string;
}

export interface EnrollmentsRow {
  readonly id: string;
  readonly student_id: string;
  readonly course_id: string | null;
  readonly batch_id: string | null;
  readonly source: string;
  readonly valid_until: string | null;
  readonly view_limit_per_lesson: number | null;
  readonly revoked_at: string | null;
  readonly created_at: string;
}

export interface LessonProgressRow {
  readonly student_id: string;
  readonly lesson_id: string;
  readonly completed_at: string | null;
  readonly last_position_seconds: number;
  readonly updated_at: string;
}

export interface WatchEventsRow {
  readonly id: string;
  readonly student_id: string;
  readonly lesson_id: string;
  readonly event_type: string;
  readonly position_seconds: number;
  readonly occurred_at: string;
}

export interface QuizzesRow {
  readonly id: string;
  readonly course_id: string;
  readonly title: string;
  readonly kind: string;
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
  readonly kind: string;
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
  readonly status: string;
  readonly attempt_number: number;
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
  readonly event_type: string;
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
  readonly status: string;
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

export interface CouponsRow {
  readonly id: string;
  readonly code: string;
  readonly discount_type: string;
  readonly discount_value: number;
  readonly expires_at: string | null;
  readonly usage_limit: number | null;
  readonly enabled: boolean;
}

export interface CouponItemsRow {
  readonly id: string;
  readonly coupon_id: string;
  readonly course_id: string | null;
  readonly batch_id: string | null;
}

export interface CouponRedemptionsRow {
  readonly id: string;
  readonly coupon_id: string;
  readonly student_id: string;
  readonly redeemed_at: string;
}

export interface OrdersRow {
  readonly id: string;
  readonly student_id: string;
  readonly course_id: string | null;
  readonly batch_id: string | null;
  readonly coupon_id: string | null;
  readonly amount_paise: number;
  readonly gst_paise: number;
  readonly currency: string;
  readonly provider_order_id: string | null;
  readonly status: string;
  readonly created_at: string;
}

export interface PaymentsRow {
  readonly id: string;
  readonly order_id: string;
  readonly provider_payment_id: string;
  readonly amount_paise: number;
  readonly status: string;
  readonly created_at: string;
}

export interface InvoicesRow {
  readonly id: string;
  readonly order_id: string;
  readonly financial_year: string;
  readonly number: number;
  readonly storage_path: string;
  readonly buyer_gstin: string | null;
  readonly issued_at: string;
}

export interface DevicesRow {
  readonly id: string;
  readonly student_id: string;
  readonly fingerprint_hash: string;
  readonly last_seen_at: string;
  readonly revoked_at: string | null;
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

export interface AiJobsRow {
  readonly id: string;
  readonly lesson_id: string;
  readonly kind: string;
  readonly status: string;
  readonly result: unknown | null;
  readonly token_cost: number;
  readonly created_at: string;
}

export interface ReferralsRow {
  readonly id: string;
  readonly referrer_id: string;
  readonly referred_id: string;
  readonly code: string;
  readonly status: string;
  readonly created_at: string;
}

export interface LeaderboardEntriesRow {
  readonly quiz_id: string;
  readonly student_id: string;
  readonly rank: number;
  readonly score: number;
}

export interface AuditLogRow {
  readonly id: string;
  readonly actor_id: string | null;
  readonly action: string;
  readonly target_table: string;
  readonly target_id: string | null;
  readonly details: unknown;
  readonly created_at: string;
}

// --- Mirrored `@ca/contracts` API Types (`packages/contracts/src/api.ts`) ---

export interface EvaluationRequest {
  readonly submissionId: string;
  readonly marks: number;
  readonly comments?: string;
  readonly annotation: Record<string, unknown>;
}

export interface PageRequest {
  readonly cursor?: string;
  readonly limit: number;
}

// --- Admin Panel UI View & State Types ---

export type AdminRoutePath =
  | '/'
  | '/courses'
  | '/batches'
  | '/students'
  | '/exams'
  | '/evaluations'
  | '/doubts'
  | '/announcements'
  | '/live-classes'
  | '/coupons'
  | '/reports'
  | '/referrals'
  | '/audit-log';

export type CALevel = 'foundation' | 'intermediate' | 'final';

export interface CourseCommercialMeta {
  readonly courseId: string;
  readonly defaultValidityDays: number | null;
  readonly defaultViewLimitPerLesson: number | null;
}

export interface StudentAccountState {
  readonly studentId: string;
  readonly isBlocked: boolean;
  readonly blockedReason: string | null;
  readonly blockedAt: string | null;
}

export interface StudentListItem {
  readonly profile: ProfilesRow;
  readonly accountState: StudentAccountState;
  readonly enrollments: readonly EnrollmentsRow[];
  readonly activeEnrollmentCount: number;
  readonly devices: readonly DevicesRow[];
  readonly activeDeviceCount: number;
  readonly latestValidUntil: string | null;
}

export interface PaginatedResult<T> {
  readonly items: readonly T[];
  readonly totalCount: number;
  readonly page: number;
  readonly pageSize: number;
  readonly totalPages: number;
  readonly hasPreviousPage: boolean;
  readonly hasNextPage: boolean;
}

export type StudentFilterStatus = 'all' | 'active' | 'blocked' | 'expired';

export interface StudentQueryParams {
  readonly page: number;
  readonly pageSize: number;
  readonly search: string;
  readonly status: StudentFilterStatus;
  readonly batchId?: string;
}

export interface AuditLogQueryParams {
  readonly page: number;
  readonly pageSize: number;
  readonly search: string;
  readonly action?: string;
  readonly targetTable?: string;
}

export interface AnnotationPoint {
  readonly x: number;
  readonly y: number;
}

export interface AnnotationStroke {
  readonly id: string;
  readonly page: number;
  readonly color: string;
  readonly width: number;
  readonly points: readonly AnnotationPoint[];
}

export interface AnnotationPin {
  readonly id: string;
  readonly page: number;
  readonly x: number;
  readonly y: number;
  readonly text: string;
  readonly authorId: string;
  readonly createdAt: string;
}

export interface EvaluationAnnotationPayload {
  readonly version: 1;
  readonly documentPath: string;
  readonly pageCount: number;
  readonly strokes: readonly AnnotationStroke[];
  readonly pins: readonly AnnotationPin[];
}

export interface ReferralProgramSettings {
  readonly rewardCreditPaise: number;
  readonly minOrderPaise: number;
  readonly autoApproveQualified: boolean;
  readonly aiDraftReviewEnabled: boolean;
}

export interface RoleScopeContext {
  readonly role: 'admin' | 'faculty';
  readonly actorId: string;
  readonly actorName: string;
  readonly assignedBatchIds: readonly string[];
  readonly assignedCourseIds: readonly string[];
}
