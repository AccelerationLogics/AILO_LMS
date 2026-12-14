# Data model v0

Source inspected: `ref/frappe-lms/lms/lms/doctype/*/*.json` at the kit's pinned shallow clone. This is a behaviour translation, not a copy of the Frappe schema. Frappe child tables and repeated option fields become normal relational rows.

| Frappe doctype | Tables here | Decision |
|---|---|---|
| `lms_course`, `course_chapter`, `course_lesson`, `lms_lesson_note` | `courses`, `chapters`, `lessons`, `lesson_assets` | Video, PDF, recording and transcript references share an asset table. |
| `lms_batch`, `lms_batch_enrollment`, `lms_enrollment` | `batches`, `batch_courses`, `enrollments`, `faculty_batch_assignments` | One enrolment points to either a course or a batch; validity and view limits are explicit. |
| `lms_course_progress`, `lms_video_watch_duration` | `lesson_progress`, `watch_events` | Progress is a current state; watch events are an audit trail. |
| `lms_quiz`, `lms_question`, `lms_option`, `lms_quiz_question`, `lms_quiz_submission`, `lms_quiz_result`, `lms_quiz_violation_log` | `quizzes`, `questions`, `options`, `quiz_questions`, `attempts`, `answers`, `results`, `violations` | Frappe's ten option columns become rows. Correct options are never directly readable by students. |
| `lms_assignment`, `lms_assignment_submission` | `assignments`, `submissions`, `evaluations` | Evaluation and PDF annotation are separate from submitted work. |
| Frappe lesson discussions and announcements | `discussion_topics`, `discussion_replies`, `announcements` | Batch targeting is explicit. |
| `lms_coupon`, `lms_coupon_item`, `lms_payment`, `lms_price` | `coupons`, `coupon_items`, `coupon_redemptions`, `orders`, `payments`, `webhook_events`, `invoices` | Prices are integer paise. Webhook event identity is unique. |
| `lms_live_class` | `live_classes` | Meeting URL is row protected by the class window. |

Net new tables: `profiles`, `devices`, `notification_preferences`, `notifications`, `ai_jobs`, `referrals`, `leaderboard_entries`, `audit_log`.

Skipped reference doctypes: certificates, programmes, jobs, skills, SCORM, Zoom settings, country prices, course ratings, mentors, AI drafting internals, and other fields outside the 30-feature plan. Google Meet credentials belong in server configuration, not a readable table.

## Access contract

All 40 public tables have RLS. Direct writes are admin only in v0; student and faculty writes must go through authorized server functions in C2–C5. Students can read their own enrolment, progress, orders, attempts, results and notifications. Published catalogue courses and chapter titles are public. Lessons require an active enrolment, except published preview lessons, which are public. `options` and `questions` have no student read policy, so the assessment API must serve a safe question projection. Service-role use bypasses RLS and requires route-level tests. Faculty access to batch data is granted narrowly by `faculty_batch_assignments`; C2–C5 must request additive policies for specific workflows after their API contracts are known.

The live class table contains the Meet URL and is readable to enrolled students only from 15 minutes before class through its end. C5 may request a separate public metadata view for the schedule. Lesson asset references are visible for preview lessons, but C2 still controls signed notes URLs and VdoCipher playback tokens.

## Indexes and load

`enrollments_active_student_idx` supports access checks by student and expiry. `enrollments_course_idx` and `enrollments_batch_idx` support course/batch membership checks. `attempts_student_quiz_idx` supports attempt limits and resume. The `(attempt_id, question_id)` primary key on `answers` supports idempotent autosave; `(quiz_id, student_id, attempt_number)` prevents duplicate attempt numbering. `results.attempt_id` is its primary key. The 10,000-start spike still needs staging measurements; indexes alone do not prove capacity.

## Contract limits

The generated `Row` schemas describe reads. Insert and update types in `@ca/db` are permissive until migration application and Supabase type generation are checked. C2–C5 own their server-enforced operations and may add fields additively. Invoice sequence allocation and payment enrolment transactions are C3's responsibility; the unique constraints here are the backstop.
