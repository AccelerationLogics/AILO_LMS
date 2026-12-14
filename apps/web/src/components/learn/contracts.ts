/**
 * Wave 1 contract mirror for student learning & commerce UI.
 *
 * NOTE FOR WAVE 2 SWAP:
 * Because `apps/web/package.json` currently depends only on `@ca/ui`, `next`, `react`, and `react-dom`
 * (and G2 does not own `apps/web/package.json`), the row and API request types below mirror the
 * exact zod-inferred shapes in `packages/contracts/src/tables.ts` and `packages/contracts/src/api.ts`.
 * Once G1 adds `@ca/contracts` to `apps/web/package.json`, replace these table/API interfaces with:
 * `export type { ProfilesRow, CoursesRow, ... } from '@ca/contracts';`
 */

// ---------------------------------------------------------------------------
// Mirrored @ca/contracts table row types (1:1 with packages/contracts/src/tables.ts)
// ---------------------------------------------------------------------------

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

// ---------------------------------------------------------------------------
// Mirrored @ca/contracts API request types (1:1 with packages/contracts/src/api.ts)
// ---------------------------------------------------------------------------

export type ResourceAccessRequest =
  | { readonly kind: 'course'; readonly courseId: string }
  | { readonly kind: 'lesson'; readonly lessonId: string }
  | { readonly kind: 'quiz'; readonly quizId: string }
  | { readonly kind: 'batch'; readonly batchId: string };

export interface CreateOrderRequest {
  readonly courseId?: string;
  readonly batchId?: string;
  readonly couponCode?: string;
}

// ---------------------------------------------------------------------------
// G2 Learning & Commerce Domain View Types
// ---------------------------------------------------------------------------

export type CaLevel = 'foundation' | 'intermediate' | 'final';

export type WatchEventType = 'play' | 'pause' | 'progress' | 'end';

export type LearnScreenState = 'ready' | 'loading' | 'empty' | 'error';

export type LessonGateReason =
  | 'allowed'
  | 'preview'
  | 'expired_enrolment'
  | 'not_enrolled'
  | 'device_limit_hit'
  | 'view_limit_hit';

export interface LearnFeatureFlags {
  readonly aiSummaryEnabled: boolean;
  readonly aiNotesEnabled: boolean;
}

export const MAX_DEVICES_PER_STUDENT = 2;

export interface CourseMetadata {
  readonly courseId: string;
  readonly durationLabel: string;
  readonly facultyName: string;
  readonly validityDays: number;
  readonly defaultViewLimit: number | null;
}

export interface LessonMetadata {
  readonly lessonId: string;
  readonly durationSeconds: number;
  readonly summaryText: string;
}

export interface DeviceDisplayMeta {
  readonly deviceId: string;
  readonly label: string;
  readonly platform: string;
  readonly locationHint: string;
}

export interface InvoiceRecordView {
  readonly invoice: InvoicesRow;
  readonly order: OrdersRow;
  readonly itemTitle: string;
  readonly taxablePaise: number;
}
