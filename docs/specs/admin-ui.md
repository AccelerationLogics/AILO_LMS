# Admin & Faculty Panel UI Spec (`apps/admin`)

Owner: **G4** (`apps/admin/src/app/(panel)/**`, `apps/admin/src/components/**`)
Target capacity: 10,000+ students, 2,000 concurrent peak, CA Foundation / Intermediate / Final institute operations.

## 1. Routes & Screen Inventory

All routes live under `apps/admin/src/app/(panel)/` matching `ADMIN_PANEL_NAV_ITEMS` in `apps/admin/src/lib/navigation.ts`:

| Route            | Screen                      | Allowed Roles      | Core Capabilities                                                                                                                                                                                                                                                                                                                                                                             |
| ---------------- | --------------------------- | ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/`              | Overview                    | `admin`, `faculty` | Role-scoped institute KPIs (active learners, published courses, pending evaluations, open doubts, upcoming live classes), recent audit snippet (admin only), quick navigation cards.                                                                                                                                                                                                          |
| `/courses`       | Course Builder              | `admin`            | CA Level (`foundation`/`intermediate`/`final`) & Subject filter, course metadata & pricing in INR/paise, default validity & per-lesson view limit metadata, chapter & lecture hierarchy, move up/down + HTML5 drag-and-drop reorder persistence, VdoCipher video ID & PDF signed-asset placeholders, publish toggle & delete confirmation.                                                    |
| `/batches`       | Batches                     | `admin`, `faculty` | Batch schedule & pricing (`starts_at`, `ends_at`, `price_paise`), course links (`batch_courses`), faculty assignments (`faculty_batch_assignments`), student count. Faculty sees only batches in their `faculty_batch_assignments` (read-only membership view).                                                                                                                               |
| `/students`      | Student Management          | `admin`            | Server-style paginated & searchable table built for 10,000+ students, status filter (active/blocked/expired), manual offline enrolment (`source: 'manual'`) with validity & view limit, extend validity, reset registered devices (`devices.revoked_at`), block/unblock student. Every destructive action opens a confirmation modal and appends an `AuditLogRow`.                            |
| `/exams`         | Test & Question Builder     | `admin`            | Quizzes & Mock Tests (`kind: 'quiz'                                                                                                                                                                                                                                                                                                                                                           | 'mock'`), duration, negative marking (`negative_marks`), passing %, max attempts, schedule window (`starts_at`/`ends_at`), fullscreen enforcement & `max_violations`, MCQ question bank (`single`/`multiple`), option editor with single/multiple correct flags, explanations, reorderable quiz questions. |
| `/evaluations`   | Answer Evaluations          | `admin`, `faculty` | Pending & evaluated descriptive assignment submissions. Faculty sees only submissions for courses linked to their assigned batches. Interactive SVG/Canvas PDF Annotation Editor (pen strokes + typed comment pins in normalized page coordinates, saved as structured JSON in `EvaluationsRow.annotation` while keeping `SubmissionsRow.storage_path` untouched) + integer marks & comments. |
| `/doubts`        | Lesson Doubts               | `admin`, `faculty` | Lesson discussion topics & replies (`discussion_topics`, `discussion_replies`), status filter (unanswered/answered), faculty reply thread scoped to courses in assigned batches.                                                                                                                                                                                                              |
| `/announcements` | Announcements               | `admin`            | Institute-wide (`batch_id: null`) or batch-targeted announcements, draft/publish state, delete with confirmation + `audit_log`.                                                                                                                                                                                                                                                               |
| `/live-classes`  | Live Classes                | `admin`, `faculty` | Scheduled Google Meet sessions per batch (`starts_at`, `ends_at`, `meet_url`), recording lesson attachment (`recording_lesson_id` linking to a protected `lessons` record), faculty scoped to assigned batches.                                                                                                                                                                               |
| `/coupons`       | Coupons & Offers            | `admin`            | Coupon code, `percent` / `fixed` (paise) discount, expiry, usage limit, redemption counter, `coupon_items` targeting courses or batches, enable/disable toggle and delete with confirmation + `audit_log`.                                                                                                                                                                                    |
| `/reports`       | Reports & Analytics         | `admin`            | Revenue & GST summary (paise -> INR), course/batch enrolment breakdown, mock test average scores & violation counts, completion & watch metrics.                                                                                                                                                                                                                                              |
| `/referrals`     | Referrals & Wave 3 AI Queue | `admin`            | Referral ledger (`pending`/`qualified`/`rewarded`/`rejected`) & status updates, referral reward settings, plus feature-flagged Wave 3 AI draft approval queue (`ai_jobs` in `review` state for `summary`/`notes`/`quiz` drafts; approve/reject logs to `audit_log`).                                                                                                                          |
| `/audit-log`     | Audit Log                   | `admin`            | Paginated, searchable, actor/action-filterable immutable trail of `AuditLogRow` records with expandable JSON `details` inspection.                                                                                                                                                                                                                                                            |

---

## 2. Role Matrix & Faculty Isolation

Two panel roles exist in `apps/admin`: `admin` and `faculty`. (Students and anonymous users are rejected at auth middleware / server layer and never enter `(panel)`.)

### Route Access Matrix

| Route            | `admin`                                                        | `faculty`                                                   | Guard Behaviour                                                                     |
| ---------------- | -------------------------------------------------------------- | ----------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| `/`              | Full institute metrics + audit preview                         | Metrics filtered to assigned `batch_id`s & their courses    | Role-scoped query                                                                   |
| `/courses`       | Full CRUD + reorder + publish/delete                           | **Denied**                                                  | `AccessDeniedView` in UI + server/RLS denial                                        |
| `/batches`       | Full CRUD + assign courses & faculty                           | Read-only view of assigned batches only                     | Filter by `faculty_batch_assignments`                                               |
| `/students`      | Search, paginate, enrol, block, reset devices, extend validity | **Denied**                                                  | `AccessDeniedView` in UI + server/RLS denial                                        |
| `/exams`         | Full CRUD for quizzes, mocks, and question bank                | **Denied**                                                  | `AccessDeniedView` in UI + server/RLS denial                                        |
| `/evaluations`   | View & evaluate all submissions                                | View & evaluate submissions for courses in assigned batches | Join `assignments.course_id -> batch_courses -> faculty_batch_assignments`          |
| `/doubts`        | View & reply to all lesson doubts                              | View & reply to doubts on lessons in assigned batches       | Join `lessons -> chapters -> courses -> batch_courses -> faculty_batch_assignments` |
| `/announcements` | Create, publish, delete announcements                          | **Denied**                                                  | `AccessDeniedView` in UI + server/RLS denial                                        |
| `/live-classes`  | Create, edit, link recording, delete all                       | View & manage recording links for assigned batches only     | Filter by `faculty_batch_assignments`                                               |
| `/coupons`       | Create, target items, toggle enabled, delete                   | **Denied**                                                  | `AccessDeniedView` in UI + server/RLS denial                                        |
| `/reports`       | Full institute financial & assessment reports                  | **Denied**                                                  | `AccessDeniedView` in UI + server/RLS denial                                        |
| `/referrals`     | Manage referrals & Wave 3 AI queue                             | **Denied**                                                  | `AccessDeniedView` in UI + server/RLS denial                                        |
| `/audit-log`     | Read paginated audit trail                                     | **Denied**                                                  | `AccessDeniedView` in UI + server/RLS denial                                        |

### Wave 1 Context Preview vs Wave 2 Enforcement

- **Wave 1**: `PanelProvider` exposes a header role-scope switcher (`Admin` vs `Faculty` + selectable faculty identity) so reviewers and Vitest tests can exercise faculty batch isolation and admin-only route guards without a live Supabase session.
- **Wave 2**: Must remove/gate the role switcher in production builds and resolve `role` and `faculty_id` strictly from the verified `@ca/auth` session on the server (`auth.uid()` + `profiles.role` + `faculty_batch_assignments`). Client state is never trusted for authorization.

---

## 3. Server-Side Pagination, Search & Filtering Rules

Tables that can exceed thousands of rows (`profiles`/students, `enrollments`, `orders`, `audit_log`, `discussion_topics`, `submissions`) MUST NEVER load unbounded collections into client state:

1. **Request Contract**: Mirrors `PageRequest` (`limit: 1..100`, default `20` or `25`) plus `page` (1-based) or keyset `cursor`, `search` (debounced 300ms on text inputs; LIKE wildcards `%`, `_`, `\` escaped on the server), and discrete filters (`status`, `batchId`, `action`, `targetTable`).
2. **Response Shape (`PaginatedResult<T>`)**:
   - `items: readonly T[]`
   - `totalCount: number` (exact or estimated count from SQL `count(*) over()` / keyset endpoint)
   - `page: number`
   - `pageSize: number`
   - `totalPages: number`
   - `hasPreviousPage: boolean`
   - `hasNextPage: boolean`
3. **Invariant**: Whenever `search` or any filter changes, `page` resets to `1` (or `cursor` resets to `undefined`) so users never land on an empty out-of-range page.
4. **Wave 1 Verification**: The mock store implements `queryStudentsPage` and `queryAuditLogPage` using the exact same synchronous/typed pagination boundary so Wave 2 can swap the function body to an RPC/API fetch without changing UI pagination controls.

---

## 4. Destructive Actions & Audit Log Contract

Every destructive or access/billing-sensitive mutation MUST:

1. Open a blocking confirmation modal (`ConfirmActionModal`) displaying:
   - Action title & clear warning badge
   - Exact target entity name & identifier (e.g. student name + phone, course title, coupon code)
   - Consequence summary (e.g. "Revokes active sessions across all registered devices immediately")
   - Optional/required audit reason text field
2. Prevent double execution while submitting.
3. Write an immutable `AuditLogRow` (`id`, `actor_id`, `action`, `target_table`, `target_id`, `details`, `created_at`).

| Action Code                                          | Target Table                       | Trigger Location       | Required Confirmation Copy Summary                                                              |
| ---------------------------------------------------- | ---------------------------------- | ---------------------- | ----------------------------------------------------------------------------------------------- |
| `student.block`                                      | `profiles` / `enrollments`         | `/students`            | Blocks account login and suspends course/batch access until unblocked.                          |
| `student.unblock`                                    | `profiles`                         | `/students`            | Restores student account access.                                                                |
| `device.reset`                                       | `devices`                          | `/students`            | Sets `revoked_at` on active device fingerprints so the student can re-register up to 2 devices. |
| `enrollment.extend_validity`                         | `enrollments`                      | `/students`            | Updates `valid_until` and logs old vs new ISO timestamps.                                       |
| `enrollment.revoke`                                  | `enrollments`                      | `/students`            | Sets `revoked_at` immediately, blocking DRM video & notes access.                               |
| `enrollment.manual_create`                           | `enrollments`                      | `/students`            | Grants offline/cash enrolment (`source: 'manual'`) with explicit validity & view limit.         |
| `order.refund`                                       | `orders`                           | `/reports` (Wave 2 C3) | Marks paid order refunded and revokes linked enrolment.                                         |
| `course.delete` / `chapter.delete` / `lesson.delete` | `courses` / `chapters` / `lessons` | `/courses`             | Permanently removes curriculum node and child references.                                       |
| `quiz.delete` / `question.delete`                    | `quizzes` / `questions`            | `/exams`               | Removes test/question from authoring bank (blocked if submitted attempts exist in Wave 2).      |
| `announcement.delete`                                | `announcements`                    | `/announcements`       | Removes announcement for targeted batch/all learners.                                           |
| `live_class.delete`                                  | `live_classes`                     | `/live-classes`        | Cancels scheduled class and removes Meet link.                                                  |
| `coupon.toggle` / `coupon.delete`                    | `coupons`                          | `/coupons`             | Disables/deletes promotional code (`enabled = false` or delete).                                |
| `referral.status_update`                             | `referrals`                        | `/referrals`           | Marks referral `qualified`, `rewarded`, or `rejected`.                                          |
| `ai_job.approve` / `ai_job.reject`                   | `ai_jobs`                          | `/referrals` (Wave 3)  | Publishes or rejects AI-generated summary/notes/quiz draft.                                     |

---

## 5. PDF Answer Annotation JSON Format

To satisfy `EvaluationRequest.annotation` (`Record<string, unknown>`) while keeping the student's uploaded PDF (`SubmissionsRow.storage_path`) completely immutable:

```ts
interface EvaluationAnnotationPayload {
  version: 1;
  documentPath: string; // immutable reference to SubmissionsRow.storage_path
  pageCount: number;
  strokes: Array<{
    id: string;
    page: number; // 1-based page index
    color: string; // hex e.g. '#dc2626'
    width: number; // normalized stroke width (0.002 - 0.015)
    points: Array<{ x: number; y: number }>; // normalized 0..1 coordinates
  }>;
  pins: Array<{
    id: string;
    page: number;
    x: number; // normalized 0..1
    y: number; // normalized 0..1
    text: string;
    authorId: string;
    createdAt: string; // ISO-8601 UTC
  }>;
}
```

- All coordinates are normalized (`0 <= x, y <= 1`) so annotations render identically on faculty desktops, tablets, and student review screens regardless of viewport zoom.
- `serializeEvaluationAnnotation` and `parseEvaluationAnnotation` validate the structure safely without `any` and preserve round-trip fidelity on reload.
- In Wave 2/3, a `pdfjs-dist` canvas renderer drops directly underneath the SVG overlay using expiring signed URLs from `@ca/auth`/`@ca/assessment`.

---

## 6. Watch Out / What Could Go Wrong

- **Cross-batch faculty leakage**: A faculty member assigned to Batch A must never see Batch B's students, evaluations, live classes, or doubts, even if Batch A and Batch B share a course or only differ by batch. Both UI scoping (`getFacultyScope`) and Wave 2 API/RLS queries must validate against `faculty_batch_assignments`.
- **Stale pagination cursor/page**: Searching while on page 5 of 10,000 students must reset to page 1.
- **Unconfirmed destructive actions**: Buttons for block, device reset, delete, or revoke must never execute directly on click — always route through `ConfirmActionModal`.
- **Client-computed totals/prices**: UI displays `INR` formatted from integer `paise` (`price_paise / 100`), never floating-point pricing calculations as authority; server (`@ca/payments`) computes GST and final payable amount.
