// Generated from ordered supabase/migrations/*.sql. Do not edit by hand.
import { z } from 'zod';

export const ProfilesRow = z.object({
  id: z.uuid(),
  name: z.string(),
  phone: z.string().nullable(),
  email: z.string().nullable(),
  role: z.string(),
  created_at: z.iso.datetime({ offset: true }),
  blocked_at: z.iso.datetime({ offset: true }).nullable(),
});
export type ProfilesRow = z.infer<typeof ProfilesRow>;

export const CoursesRow = z.object({
  id: z.uuid(),
  title: z.string(),
  description: z.string().nullable(),
  level: z.string(),
  subject: z.string().nullable(),
  price_paise: z.number().int(),
  published: z.boolean(),
  created_at: z.iso.datetime({ offset: true }),
});
export type CoursesRow = z.infer<typeof CoursesRow>;

export const ChaptersRow = z.object({
  id: z.uuid(),
  course_id: z.uuid(),
  title: z.string(),
  position: z.number().int(),
});
export type ChaptersRow = z.infer<typeof ChaptersRow>;

export const LessonsRow = z.object({
  id: z.uuid(),
  chapter_id: z.uuid(),
  title: z.string(),
  position: z.number().int(),
  is_preview: z.boolean(),
  published: z.boolean(),
});
export type LessonsRow = z.infer<typeof LessonsRow>;

export const LessonAssetsRow = z.object({
  id: z.uuid(),
  lesson_id: z.uuid(),
  kind: z.string(),
  provider_ref: z.string(),
  title: z.string().nullable(),
  position: z.number().int(),
});
export type LessonAssetsRow = z.infer<typeof LessonAssetsRow>;

export const BatchesRow = z.object({
  id: z.uuid(),
  title: z.string(),
  starts_at: z.iso.datetime({ offset: true }).nullable(),
  ends_at: z.iso.datetime({ offset: true }).nullable(),
  published: z.boolean(),
  price_paise: z.number().int(),
});
export type BatchesRow = z.infer<typeof BatchesRow>;

export const BatchCoursesRow = z.object({
  batch_id: z.uuid(),
  course_id: z.uuid(),
});
export type BatchCoursesRow = z.infer<typeof BatchCoursesRow>;

export const FacultyBatchAssignmentsRow = z.object({
  faculty_id: z.uuid(),
  batch_id: z.uuid(),
});
export type FacultyBatchAssignmentsRow = z.infer<typeof FacultyBatchAssignmentsRow>;

export const EnrollmentsRow = z.object({
  id: z.uuid(),
  student_id: z.uuid(),
  course_id: z.uuid().nullable(),
  batch_id: z.uuid().nullable(),
  source: z.string(),
  valid_until: z.iso.datetime({ offset: true }).nullable(),
  view_limit_per_lesson: z.number().int().nullable(),
  revoked_at: z.iso.datetime({ offset: true }).nullable(),
  created_at: z.iso.datetime({ offset: true }),
});
export type EnrollmentsRow = z.infer<typeof EnrollmentsRow>;

export const LessonProgressRow = z.object({
  student_id: z.uuid(),
  lesson_id: z.uuid(),
  completed_at: z.iso.datetime({ offset: true }).nullable(),
  last_position_seconds: z.number().int(),
  updated_at: z.iso.datetime({ offset: true }),
});
export type LessonProgressRow = z.infer<typeof LessonProgressRow>;

export const WatchEventsRow = z.object({
  id: z.uuid(),
  student_id: z.uuid(),
  lesson_id: z.uuid(),
  event_type: z.string(),
  position_seconds: z.number().int(),
  occurred_at: z.iso.datetime({ offset: true }),
});
export type WatchEventsRow = z.infer<typeof WatchEventsRow>;

export const QuizzesRow = z.object({
  id: z.uuid(),
  course_id: z.uuid(),
  title: z.string(),
  kind: z.string(),
  duration_seconds: z.number().int().nullable(),
  max_attempts: z.number().int(),
  passing_percent: z.number(),
  negative_marks: z.number().int(),
  shuffle_questions: z.boolean(),
  show_answers_after_close: z.boolean(),
  enforce_fullscreen: z.boolean(),
  max_violations: z.number().int().nullable(),
  starts_at: z.iso.datetime({ offset: true }).nullable(),
  ends_at: z.iso.datetime({ offset: true }).nullable(),
  published: z.boolean(),
});
export type QuizzesRow = z.infer<typeof QuizzesRow>;

export const QuestionsRow = z.object({
  id: z.uuid(),
  body: z.string(),
  kind: z.string(),
  explanation: z.string().nullable(),
  default_marks: z.number().int(),
});
export type QuestionsRow = z.infer<typeof QuestionsRow>;

export const OptionsRow = z.object({
  id: z.uuid(),
  question_id: z.uuid(),
  body: z.string(),
  is_correct: z.boolean(),
  position: z.number().int(),
});
export type OptionsRow = z.infer<typeof OptionsRow>;

export const QuizQuestionsRow = z.object({
  quiz_id: z.uuid(),
  question_id: z.uuid(),
  position: z.number().int(),
  marks: z.number().int(),
});
export type QuizQuestionsRow = z.infer<typeof QuizQuestionsRow>;

export const AttemptsRow = z.object({
  id: z.uuid(),
  quiz_id: z.uuid(),
  student_id: z.uuid(),
  started_at: z.iso.datetime({ offset: true }),
  submitted_at: z.iso.datetime({ offset: true }).nullable(),
  status: z.string(),
  attempt_number: z.number().int(),
});
export type AttemptsRow = z.infer<typeof AttemptsRow>;

export const AnswersRow = z.object({
  attempt_id: z.uuid(),
  question_id: z.uuid(),
  selected_option_ids: z.array(z.uuid()),
  saved_at: z.iso.datetime({ offset: true }),
});
export type AnswersRow = z.infer<typeof AnswersRow>;

export const ResultsRow = z.object({
  attempt_id: z.uuid(),
  score: z.number().int(),
  max_score: z.number().int(),
  passed: z.boolean(),
  graded_at: z.iso.datetime({ offset: true }),
});
export type ResultsRow = z.infer<typeof ResultsRow>;

export const ViolationsRow = z.object({
  id: z.uuid(),
  attempt_id: z.uuid(),
  event_type: z.string(),
  occurred_at: z.iso.datetime({ offset: true }),
});
export type ViolationsRow = z.infer<typeof ViolationsRow>;

export const AssignmentsRow = z.object({
  id: z.uuid(),
  course_id: z.uuid(),
  title: z.string(),
  instructions: z.string().nullable(),
  starts_at: z.iso.datetime({ offset: true }).nullable(),
  ends_at: z.iso.datetime({ offset: true }).nullable(),
  published: z.boolean(),
});
export type AssignmentsRow = z.infer<typeof AssignmentsRow>;

export const SubmissionsRow = z.object({
  id: z.uuid(),
  assignment_id: z.uuid(),
  student_id: z.uuid(),
  storage_path: z.string(),
  status: z.string(),
  submitted_at: z.iso.datetime({ offset: true }),
});
export type SubmissionsRow = z.infer<typeof SubmissionsRow>;

export const EvaluationsRow = z.object({
  submission_id: z.uuid(),
  faculty_id: z.uuid(),
  marks: z.number().int(),
  comments: z.string().nullable(),
  annotation: z.unknown(),
  evaluated_at: z.iso.datetime({ offset: true }),
});
export type EvaluationsRow = z.infer<typeof EvaluationsRow>;

export const DiscussionTopicsRow = z.object({
  id: z.uuid(),
  lesson_id: z.uuid(),
  author_id: z.uuid(),
  title: z.string(),
  body: z.string(),
  created_at: z.iso.datetime({ offset: true }),
});
export type DiscussionTopicsRow = z.infer<typeof DiscussionTopicsRow>;

export const DiscussionRepliesRow = z.object({
  id: z.uuid(),
  topic_id: z.uuid(),
  author_id: z.uuid(),
  body: z.string(),
  created_at: z.iso.datetime({ offset: true }),
});
export type DiscussionRepliesRow = z.infer<typeof DiscussionRepliesRow>;

export const AnnouncementsRow = z.object({
  id: z.uuid(),
  batch_id: z.uuid().nullable(),
  title: z.string(),
  body: z.string(),
  published_at: z.iso.datetime({ offset: true }).nullable(),
  created_at: z.iso.datetime({ offset: true }),
});
export type AnnouncementsRow = z.infer<typeof AnnouncementsRow>;

export const CouponsRow = z.object({
  id: z.uuid(),
  code: z.string(),
  discount_type: z.string(),
  discount_value: z.number().int(),
  expires_at: z.iso.datetime({ offset: true }).nullable(),
  usage_limit: z.number().int().nullable(),
  enabled: z.boolean(),
});
export type CouponsRow = z.infer<typeof CouponsRow>;

export const CouponItemsRow = z.object({
  id: z.uuid(),
  coupon_id: z.uuid(),
  course_id: z.uuid().nullable(),
  batch_id: z.uuid().nullable(),
});
export type CouponItemsRow = z.infer<typeof CouponItemsRow>;

export const CouponRedemptionsRow = z.object({
  id: z.uuid(),
  coupon_id: z.uuid(),
  student_id: z.uuid(),
  redeemed_at: z.iso.datetime({ offset: true }),
});
export type CouponRedemptionsRow = z.infer<typeof CouponRedemptionsRow>;

export const OrdersRow = z.object({
  id: z.uuid(),
  student_id: z.uuid(),
  course_id: z.uuid().nullable(),
  batch_id: z.uuid().nullable(),
  coupon_id: z.uuid().nullable(),
  amount_paise: z.number().int(),
  gst_paise: z.number().int(),
  currency: z.string(),
  provider_order_id: z.string().nullable(),
  status: z.string(),
  created_at: z.iso.datetime({ offset: true }),
});
export type OrdersRow = z.infer<typeof OrdersRow>;

export const PaymentsRow = z.object({
  id: z.uuid(),
  order_id: z.uuid(),
  provider_payment_id: z.string(),
  amount_paise: z.number().int(),
  status: z.string(),
  created_at: z.iso.datetime({ offset: true }),
});
export type PaymentsRow = z.infer<typeof PaymentsRow>;

export const WebhookEventsRow = z.object({
  id: z.uuid(),
  provider: z.string(),
  provider_event_id: z.string(),
  event_type: z.string(),
  received_at: z.iso.datetime({ offset: true }),
  processed_at: z.iso.datetime({ offset: true }).nullable(),
});
export type WebhookEventsRow = z.infer<typeof WebhookEventsRow>;

export const InvoicesRow = z.object({
  id: z.uuid(),
  order_id: z.uuid(),
  financial_year: z.string(),
  number: z.number().int(),
  storage_path: z.string(),
  buyer_gstin: z.string().nullable(),
  issued_at: z.iso.datetime({ offset: true }),
});
export type InvoicesRow = z.infer<typeof InvoicesRow>;

export const DevicesRow = z.object({
  id: z.uuid(),
  student_id: z.uuid(),
  fingerprint_hash: z.string(),
  last_seen_at: z.iso.datetime({ offset: true }),
  revoked_at: z.iso.datetime({ offset: true }).nullable(),
  active_session_hash: z.string().nullable(),
});
export type DevicesRow = z.infer<typeof DevicesRow>;

export const LiveClassesRow = z.object({
  id: z.uuid(),
  batch_id: z.uuid(),
  title: z.string(),
  starts_at: z.iso.datetime({ offset: true }),
  ends_at: z.iso.datetime({ offset: true }),
  meet_url: z.string(),
  recording_lesson_id: z.uuid().nullable(),
});
export type LiveClassesRow = z.infer<typeof LiveClassesRow>;

export const NotificationsRow = z.object({
  id: z.uuid(),
  student_id: z.uuid(),
  kind: z.string(),
  title: z.string(),
  body: z.string(),
  read_at: z.iso.datetime({ offset: true }).nullable(),
  created_at: z.iso.datetime({ offset: true }),
});
export type NotificationsRow = z.infer<typeof NotificationsRow>;

export const NotificationPreferencesRow = z.object({
  student_id: z.uuid(),
  email: z.boolean(),
  whatsapp: z.boolean(),
  web_push: z.boolean(),
});
export type NotificationPreferencesRow = z.infer<typeof NotificationPreferencesRow>;

export const AiJobsRow = z.object({
  id: z.uuid(),
  lesson_id: z.uuid(),
  kind: z.string(),
  status: z.string(),
  result: z.unknown().nullable(),
  token_cost: z.number().int(),
  created_at: z.iso.datetime({ offset: true }),
});
export type AiJobsRow = z.infer<typeof AiJobsRow>;

export const ReferralsRow = z.object({
  id: z.uuid(),
  referrer_id: z.uuid(),
  referred_id: z.uuid(),
  code: z.string(),
  status: z.string(),
  created_at: z.iso.datetime({ offset: true }),
});
export type ReferralsRow = z.infer<typeof ReferralsRow>;

export const LeaderboardEntriesRow = z.object({
  quiz_id: z.uuid(),
  student_id: z.uuid(),
  rank: z.number().int(),
  score: z.number().int(),
});
export type LeaderboardEntriesRow = z.infer<typeof LeaderboardEntriesRow>;

export const AuditLogRow = z.object({
  id: z.uuid(),
  actor_id: z.uuid().nullable(),
  action: z.string(),
  target_table: z.string(),
  target_id: z.uuid().nullable(),
  details: z.unknown(),
  created_at: z.iso.datetime({ offset: true }),
});
export type AuditLogRow = z.infer<typeof AuditLogRow>;

export const PlaybackGrantsRow = z.object({
  id: z.uuid(),
  student_id: z.uuid(),
  lesson_id: z.uuid(),
  device_id: z.uuid(),
  idempotency_key: z.string(),
  issued_at: z.iso.datetime({ offset: true }),
  expires_at: z.iso.datetime({ offset: true }),
});
export type PlaybackGrantsRow = z.infer<typeof PlaybackGrantsRow>;

export const tableSchemas = {
  profiles: ProfilesRow,
  courses: CoursesRow,
  chapters: ChaptersRow,
  lessons: LessonsRow,
  lesson_assets: LessonAssetsRow,
  batches: BatchesRow,
  batch_courses: BatchCoursesRow,
  faculty_batch_assignments: FacultyBatchAssignmentsRow,
  enrollments: EnrollmentsRow,
  lesson_progress: LessonProgressRow,
  watch_events: WatchEventsRow,
  quizzes: QuizzesRow,
  questions: QuestionsRow,
  options: OptionsRow,
  quiz_questions: QuizQuestionsRow,
  attempts: AttemptsRow,
  answers: AnswersRow,
  results: ResultsRow,
  violations: ViolationsRow,
  assignments: AssignmentsRow,
  submissions: SubmissionsRow,
  evaluations: EvaluationsRow,
  discussion_topics: DiscussionTopicsRow,
  discussion_replies: DiscussionRepliesRow,
  announcements: AnnouncementsRow,
  coupons: CouponsRow,
  coupon_items: CouponItemsRow,
  coupon_redemptions: CouponRedemptionsRow,
  orders: OrdersRow,
  payments: PaymentsRow,
  webhook_events: WebhookEventsRow,
  invoices: InvoicesRow,
  devices: DevicesRow,
  live_classes: LiveClassesRow,
  notifications: NotificationsRow,
  notification_preferences: NotificationPreferencesRow,
  ai_jobs: AiJobsRow,
  referrals: ReferralsRow,
  leaderboard_entries: LeaderboardEntriesRow,
  audit_log: AuditLogRow,
  playback_grants: PlaybackGrantsRow,
} as const;
export type TableName = keyof typeof tableSchemas;
export type RowOf<T extends TableName> = z.infer<(typeof tableSchemas)[T]>;
