# Student Learning & Commerce UI Spec (`learn-ui`)

Owner: **G2 (`learn-ui`)**
Scope: `apps/web/src/app/(learn)/**`, `apps/web/src/components/learn/**`
Wave: Wave 1 (typed mock data mirroring `@ca/contracts`; swapped to server APIs in Wave 2)

---

## 1. Architecture & Shell Integration

1. **Shared `(learn)` Layout**:
   - `apps/web/src/app/(learn)/layout.tsx` renders a `'use client'` `LearnShellFrame` wrapping `@ca/ui`'s `SidebarShell` (preserving the top-level student portal navigation to `/`, `/courses`, `/exams`, `/support`, `/login` and adding a responsive learning sub-navigation bar for `/dashboard`, `/courses`, `/my-courses`, `/checkout`, `/invoices`, `/profile`, `/devices`).
   - `apps/web/src/app/(learn)/courses/page.tsx` renders inside `(learn)/layout.tsx` without nesting a duplicate `SidebarShell`.
2. **Contract Mirroring (Wave 1)**:
   - Because `apps/web/package.json` currently declares only `@ca/ui`, `next`, `react`, and `react-dom`, G2 mirrors the exact `@ca/contracts` row and API interfaces in `apps/web/src/components/learn/contracts.ts`.
   - Every mirrored interface maps 1:1 to `packages/contracts/src/tables.ts` and `packages/contracts/src/api.ts` and is annotated for direct import replacement in Wave 2 once `@ca/contracts` is added to `apps/web/package.json` (requested from G1 via `docs/coordination/REQUESTS.md`).
3. **Centralized English Strings & Branding**:
   - All learning UI copy lives in `apps/web/src/components/learn/messages.ts` (English only).
   - Institute brand metadata (`brandConfig`) and theme tokens come from `@ca/ui`.
4. **Responsive Breakpoints**:
   - Mobile browser (`360px`–`639px`): single-column cards, horizontal scrollable learning sub-nav strip, bottom drawer / toggleable chapters outline on the lesson page, stacked billing summary.
   - Tablet / Laptop (`>= 640px` / `>= 1024px`): `SidebarShell` persistent desktop sidebar (`lg:flex`), 2–3 column catalogue grids, sticky right-hand purchase overlay & collapsible lesson outline sidebar.

---

## 2. Screen List

| #   | Route                                    | Screen                       | Frappe Reference                                                                                  | Core Capabilities                                                                                                                                                                                                                                                                                                                                                                                                                  |
| --- | ---------------------------------------- | ---------------------------- | ------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | `/dashboard`                             | Student Dashboard            | `pages/Home/StudentHome.vue`, `ResumeCard.vue`                                                    | Personalized greeting, resume-learning card with progress bar, active/completed enrolment overview, validity countdowns, upcoming live class teaser, quick links to courses, devices, and invoices.                                                                                                                                                                                                                                |
| 2   | `/courses`                               | Course Catalogue             | `pages/Courses/Courses.vue`, `CourseCard.vue`                                                     | Live search (title/subject/description), CA level filter (`All`, `Foundation`, `Intermediate`, `Final`), access/preview filter, INR price formatted from `price_paise`, free-preview badge when any published lesson has `is_preview = true`, enrolment status badge.                                                                                                                                                              |
| 3   | `/courses/[courseId]`                    | Course Detail & Free Preview | `pages/Courses/CourseDetail.vue`, `CoursePage.vue`, `CourseOverview.vue`, `CourseCardOverlay.vue` | Course overview, chapter/lesson syllabus outline with lesson completion ticks & per-lecture view limits, clickable free-preview lectures for unenrolled visitors, sticky enrolment/checkout card, expired-enrolment renew CTA.                                                                                                                                                                                                     |
| 4   | `/courses/[courseId]/lessons/[lessonId]` | Protected Lesson Player      | `pages/Lesson.vue`                                                                                | VdoCipher DRM placeholder player with tamper-resistant moving watermark (`name` + `phone`) that stays inside the fullscreen container; play/pause/seek simulation; batched watch-event queue (`play`, `pause`, `progress`, `end`); collapsible chapter outline with view-limit counter; signed PDF notes viewer with expiring URL countdown & refresh; feature-flagged AI Summary & AI Notes tabs (hidden/disabled by default).    |
| 5   | `/my-courses`                            | My Courses                   | `pages/Courses/Courses.vue` (`enrolled` tab)                                                      | Active vs Expired enrolment filter, enrolment source badge (`payment`, `batch`, `manual`), `valid_until` validity countdown, `view_limit_per_lesson` summary, completion progress bar, `Resume` CTA for active courses and `Renew Enrolment` CTA for expired courses.                                                                                                                                                              |
| 6   | `/checkout`                              | Checkout & GST Billing       | `pages/Billing.vue`, `utils/indianStates.ts`                                                      | Course/batch selection via `?courseId=` or `?batchId=`, server-style integer-paise calculation (`base`, coupon discount `percent`/`fixed`, taxable amount, 18% GST split into CGST 9% + SGST 9% for intra-state vs IGST 18% for inter-state), Indian state selector, optional 15-char buyer GSTIN validation, invoicing consent checkbox, Razorpay test checkout modal simulation (`payment_success` / `payment_failed` / cancel). |
| 7   | `/invoices`                              | GST Invoices                 | Net-new (CA GST invoicing)                                                                        | Sequential financial-year invoice table (`INV/<FY>/<000N>`), taxable/GST/total paise formatting, buyer GSTIN column, short-lived signed URL generation with live expiry countdown and refresh/download states.                                                                                                                                                                                                                     |
| 8   | `/profile`                               | Student Profile              | `pages/Profile.vue`                                                                               | Student identity (`name`, verified `phone`, `email`, `role`, `created_at`), display name & email preference editing (Wave 1 mock), quick links to devices, my courses, and invoices. No card or UPI fields stored.                                                                                                                                                                                                                 |
| 9   | `/devices`                               | My Devices                   | Net-new (2-device limit)                                                                          | Registered device list (`fingerprint_hash`, `last_seen_at`, `revoked_at`), active slot meter (`X / 2`), `device_limit_hit` explanation banner, and admin-reset request guidance (`audit_log`-backed workflow owned by C2/G4).                                                                                                                                                                                                      |

---

## 3. State Matrix

Every screen handles `loading`, `empty`, and `error` states. Access-gated and commerce screens also implement the explicit domain states below.

| Screen                                   | `loading`                                              | `empty`                                                                                  | `error`                                                                   | `expired_enrolment`                                                                                                           | `device_limit_hit`                                                                                                                  | `view_limit_hit`                                                                                                            |
| ---------------------------------------- | ------------------------------------------------------ | ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `/dashboard`                             | Skeleton resume card + metric cards + course list rows | Welcome state with CTA to `/courses` when student has 0 enrolments                       | Inline retry banner with support link                                     | Shown on affected course row with `Renew` CTA to `/checkout`                                                                  | Warning banner linking to `/devices` when active devices >= 2 or blocked                                                            | Highlighted on affected course card / quick status if any lecture exhausted                                                 |
| `/courses`                               | Skeleton filter toolbar + 6 course card placeholders   | "No courses match your filters" with `Clear filters` CTA (or catalogue empty notice)     | Error card with `Retry` button                                            | Enrolment badge on card changes to `Expired — Renew`                                                                          | Non-blocking info notice linking to `/devices` if device cap reached                                                                | N/A at catalogue level                                                                                                      |
| `/courses/[courseId]`                    | Skeleton header, syllabus outline, and price card      | "Course content coming soon!" when 0 published chapters/lessons                          | "Course unavailable" / fetch error state with `Back to Courses` & `Retry` | Sidebar card replaces `Continue` with expiry date + `Renew Enrolment` CTA; non-preview lessons lock                           | Banner advising device reset in `/devices` before starting protected lectures                                                       | Shows `View limit reached` badge on exhausted lessons in outline                                                            |
| `/courses/[courseId]/lessons/[lessonId]` | Skeleton player canvas + outline sidebar               | Lesson has 0 video/PDF assets -> clear empty asset notice while outline stays usable     | Playback/token/fetch error card with `Retry` & `Back to Course`           | **Hard gate**: blocks DRM player & PDF download; shows expiry date & `Renew Enrolment` CTA (`/checkout?courseId=...&renew=1`) | **Hard gate**: blocks DRM player & PDF download; explains 2-device cap & links to `/devices` for admin reset                        | **Hard gate**: blocks DRM player when `viewsUsed >= view_limit_per_lesson`; shows used/limit count & support/renew guidance |
| `/my-courses`                            | Skeleton enrolment cards                               | "You have not enrolled in any courses yet" + `Browse Courses` CTA                        | Error card with `Retry`                                                   | Dedicated `Expired` filter tab + amber expiry alert and `Renew Enrolment` button per expired card                             | Banner linking to `/devices` if device limit hit                                                                                    | Badge on courses that have exhausted lecture views                                                                          |
| `/checkout`                              | Skeleton summary panel + billing address form          | No `courseId`/`batchId` selected (or invalid ID) -> course picker / `Browse Courses` CTA | Order quote / network failure alert with `Retry`                          | Renewal banner (`Renewing expired enrolment`) pre-selected for expired course                                                 | Allowed (student can still purchase/renew), plus note to manage devices                                                             | Allowed (renewal note if applicable)                                                                                        |
| `/invoices`                              | Skeleton invoice table rows                            | "No GST invoices yet" + `Browse Courses` CTA                                             | Error card with `Retry`                                                   | N/A (historical invoices remain accessible)                                                                                   | N/A                                                                                                                                 | N/A                                                                                                                         |
| `/profile`                               | Skeleton profile summary & form                        | Missing profile fallback with sign-in / retry prompt                                     | Error saving or loading profile with `Retry`                              | N/A                                                                                                                           | Summary card displays `Device limit reached` link to `/devices`                                                                     | N/A                                                                                                                         |
| `/devices`                               | Skeleton device meter + device rows                    | "No devices registered yet"                                                              | Error loading device list with `Retry`                                    | N/A                                                                                                                           | **Primary state**: red/amber banner showing `2 / 2` active devices used, explaining 3rd-device block & admin-reset request workflow | N/A                                                                                                                         |

Additional screen-specific states:

- **Lesson Page (`/courses/[courseId]/lessons/[lessonId]`)**:
  - `preview`: accessible without enrolment when `lesson.is_preview === true && lesson.published === true && course.published === true`; displays preview banner, disables signed PDF notes download and AI tabs, and offers `Enroll in Full Course` CTA.
  - `signed_url_expired`: PDF notes asset link transitions from active countdown (`expiresInSeconds > 0`) to expired state at `0s`, requiring `Refresh Signed URL`.
  - `ai_tabs_disabled` (default): AI Summary & AI Notes tabs are hidden unless `LearnFeatureFlags.aiSummaryEnabled` / `aiNotesEnabled` is explicitly enabled.
- **Checkout (`/checkout`)**:
  - `payment_success`: displays captured `provider_payment_id`, `OrdersRow.status = 'paid'`, generated FY invoice link to `/invoices`, and `Start Learning` link.
  - `payment_failed`: displays failure reason, `OrdersRow.status = 'failed'`, and `Retry Payment` CTA without duplicating enrolment.

---

## 4. Exact `@ca/contracts` Fields Consumed Per Screen

All fields below match `packages/contracts/src/tables.ts` and `packages/contracts/src/api.ts`.

### `/dashboard`

- `ProfilesRow`: `id`, `name`, `phone`, `email`, `role`
- `CoursesRow`: `id`, `title`, `level`, `subject`, `published`
- `BatchesRow`: `id`, `title`, `starts_at`, `ends_at`
- `BatchCoursesRow`: `batch_id`, `course_id`
- `ChaptersRow`: `id`, `course_id`, `title`, `position`
- `LessonsRow`: `id`, `chapter_id`, `title`, `position`, `published`
- `EnrollmentsRow`: `id`, `student_id`, `course_id`, `batch_id`, `source`, `valid_until`, `view_limit_per_lesson`, `revoked_at`
- `LessonProgressRow`: `student_id`, `lesson_id`, `completed_at`, `last_position_seconds`, `updated_at`
- `DevicesRow`: `id`, `student_id`, `revoked_at`, `last_seen_at`
- `LiveClassesRow`: `id`, `batch_id`, `title`, `starts_at`, `ends_at`, `meet_url`

### `/courses`

- `CoursesRow`: `id`, `title`, `description`, `level`, `subject`, `price_paise`, `published`, `created_at`
- `ChaptersRow`: `id`, `course_id`
- `LessonsRow`: `id`, `chapter_id`, `is_preview`, `published`
- `EnrollmentsRow`: `id`, `student_id`, `course_id`, `batch_id`, `valid_until`, `revoked_at`
- `BatchCoursesRow`: `batch_id`, `course_id`

### `/courses/[courseId]`

- `CoursesRow`: `id`, `title`, `description`, `level`, `subject`, `price_paise`, `published`, `created_at`
- `ChaptersRow`: `id`, `course_id`, `title`, `position`
- `LessonsRow`: `id`, `chapter_id`, `title`, `position`, `is_preview`, `published`
- `LessonAssetsRow`: `id`, `lesson_id`, `kind`, `title`, `position`
- `EnrollmentsRow`: `id`, `student_id`, `course_id`, `batch_id`, `source`, `valid_until`, `view_limit_per_lesson`, `revoked_at`
- `BatchCoursesRow`: `batch_id`, `course_id`
- `LessonProgressRow`: `student_id`, `lesson_id`, `completed_at`, `last_position_seconds`
- `WatchEventsRow`: `lesson_id`, `event_type` (for per-lesson view count display)
- `ResourceAccessRequest`: `{ kind: 'course', courseId }`

### `/courses/[courseId]/lessons/[lessonId]`

- `ProfilesRow`: `id`, `name`, `phone` (watermark payload: `name` + `phone`)
- `CoursesRow`: `id`, `title`, `level`, `subject`, `published`
- `ChaptersRow`: `id`, `course_id`, `title`, `position`
- `LessonsRow`: `id`, `chapter_id`, `title`, `position`, `is_preview`, `published`
- `LessonAssetsRow`: `id`, `lesson_id`, `kind`, `provider_ref`, `title`, `position`
- `EnrollmentsRow`: `id`, `student_id`, `course_id`, `batch_id`, `valid_until`, `view_limit_per_lesson`, `revoked_at`
- `BatchCoursesRow`: `batch_id`, `course_id`
- `LessonProgressRow`: `student_id`, `lesson_id`, `completed_at`, `last_position_seconds`, `updated_at`
- `WatchEventsRow`: `id`, `student_id`, `lesson_id`, `event_type`, `position_seconds`, `occurred_at`
- `DevicesRow`: `id`, `student_id`, `revoked_at`
- `AiJobsRow` (feature-flagged): `id`, `lesson_id`, `kind`, `status`, `result`, `created_at`
- `ResourceAccessRequest`: `{ kind: 'lesson', lessonId }`

### `/my-courses`

- `CoursesRow`: `id`, `title`, `description`, `level`, `subject`, `price_paise`
- `BatchesRow`: `id`, `title`, `starts_at`, `ends_at`
- `BatchCoursesRow`: `batch_id`, `course_id`
- `EnrollmentsRow`: `id`, `student_id`, `course_id`, `batch_id`, `source`, `valid_until`, `view_limit_per_lesson`, `revoked_at`, `created_at`
- `ChaptersRow`: `id`, `course_id`
- `LessonsRow`: `id`, `chapter_id`, `published`
- `LessonProgressRow`: `student_id`, `lesson_id`, `completed_at`, `last_position_seconds`, `updated_at`

### `/checkout`

- `CoursesRow`: `id`, `title`, `level`, `subject`, `price_paise`, `published`
- `BatchesRow`: `id`, `title`, `price_paise`, `published`
- `CouponsRow`: `id`, `code`, `discount_type`, `discount_value`, `expires_at`, `usage_limit`, `enabled`
- `CouponItemsRow`: `id`, `coupon_id`, `course_id`, `batch_id`
- `OrdersRow`: `id`, `student_id`, `course_id`, `batch_id`, `coupon_id`, `amount_paise`, `gst_paise`, `currency`, `provider_order_id`, `status`, `created_at`
- `PaymentsRow`: `id`, `order_id`, `provider_payment_id`, `amount_paise`, `status`, `created_at`
- `InvoicesRow`: `id`, `order_id`, `financial_year`, `number`, `buyer_gstin`, `issued_at`
- `ProfilesRow`: `id`, `name`, `phone`, `email`
- `CreateOrderRequest`: `{ courseId?, batchId?, couponCode? }`

### `/invoices`

- `InvoicesRow`: `id`, `order_id`, `financial_year`, `number`, `storage_path`, `buyer_gstin`, `issued_at`
- `OrdersRow`: `id`, `student_id`, `course_id`, `batch_id`, `amount_paise`, `gst_paise`, `currency`, `status`, `created_at`
- `CoursesRow`: `id`, `title`
- `BatchesRow`: `id`, `title`

### `/profile`

- `ProfilesRow`: `id`, `name`, `phone`, `email`, `role`, `created_at`
- `DevicesRow`: `id`, `student_id`, `revoked_at` (for active device count summary)

### `/devices`

- `DevicesRow`: `id`, `student_id`, `fingerprint_hash`, `last_seen_at`, `revoked_at`
- `ProfilesRow`: `id`, `name`, `phone`

---

## 5. Security & Domain Invariants

1. **Integer Paise & GST Rules**:
   - All monetary calculations operate on non-negative integer paise (`Math.round`), never floating-point rupees.
   - 18% GST applies to taxable amount after coupon discount: intra-state (`billingState === instituteState`) splits into `CGST 9%` + `SGST 9%` where `cgstPaise + sgstPaise === gstPaise`; inter-state applies `IGST 18%` (`igstPaise === gstPaise`).
   - Wave 1 client simulation mirrors server pricing rules for display only; Wave 2 `createOrder` on C3 computes authoritative totals server-side.
2. **DRM Watermark & Fullscreen Integrity**:
   - Watermark sits inside the fullscreen target container so browser fullscreen keeps the overlay visible over the video surface.
   - Watermark displays student `name` + `phone` and moves across bounded safe coordinates (`x` in `[8, 68]%`, `y` in `[10, 78]%`).
   - `MutationObserver` + periodic DOM integrity check restores node or inline visibility styles (`display`, `visibility`, `opacity`, `zIndex`) if altered via DevTools.
3. **Watch-Event Batching**:
   - Play/pause/progress/end events queue in memory, throttle periodic progress heartbeats, flush at batch threshold or page unload/pause, and re-queue on failed flush.
4. **No Secrets / Minimal PII**:
   - Zero service-role keys, Razorpay secrets, VdoCipher API secrets, or AI keys in client code.
   - Profile & checkout store/collect only `name`, `phone`, `email`, billing address, and optional `buyer_gstin` (never card/UPI credentials).
