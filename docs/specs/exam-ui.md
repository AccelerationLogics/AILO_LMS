# Exam, Assessment & Community UI Specification (G3)

Status: Wave 1 Draft (UI backed by typed mocks; Wave 2 swaps to `@ca/contracts`, `@ca/assessment`, and `@ca/integrations`)  
Owner: G3 (`apps/web/src/app/(exam)`, `apps/web/src/app/(support)`, `apps/web/src/components/exam`)  
Scale target: 10,000 students starting a timed mock test in the same minute, laptop-first and mobile-browser usable.

---

## 1. Design Constraints & Performance Budget

- **Ultra-lightweight exam player**: Zero heavy charting/rich-text/PDF-library dependencies and zero video players inside `(exam)`. Uses `@ca/ui` primitives and inline accessible SVGs only.
- **Zero-trust client**: Never trust client timestamps, calculated scores, negative-mark deductions, or `is_correct` flags. The client renders projections and delegates authoritative scoring, attempt creation, and schedule gating to C4 (`@ca/assessment`).
- **Centralized copy**: All UI strings live in `apps/web/src/components/exam/messages.ts` (English only).

---

## 2. Attempt State Machine

Table `public.attempts` defines stored statuses `'in_progress' | 'submitted' | 'graded'`. The UI adds `'not_started'` prior to attempt creation.

```mermaid
stateDiagram-v2
    [*] --> not_started : Quiz open & attempts remain
    not_started --> in_progress : START (server creates attempt, returns started_at + server_time)
    in_progress --> in_progress : SELECT_OPTION / MARK_REVIEW / AUTOSAVE / VIOLATION_LOG
    in_progress --> submitted : SUBMIT (manual, timer_expired, max_violations, fullscreen_leave)
    submitted --> graded : GRADE (C4 finishes scoring & stores result)
```

### Transition Rules

| From                   | Event              | To            | Guard / Side Effect                                                                                                                                             |
| ---------------------- | ------------------ | ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `not_started`          | `START`            | `in_progress` | Schedule window open (`starts_at <= serverNow < ends_at`), `attemptsUsed < max_attempts`, fullscreen entered if `enforce_fullscreen`. Acquires single-tab lock. |
| `in_progress`          | `SUBMIT`           | `submitted`   | Idempotent single-flight submit guard. Flushes pending answers + violations, releases tab lock, exits fullscreen safely.                                        |
| `submitted`            | `GRADE`            | `graded`      | Server scoring completes (`results` row populated). Redirects/renders `/exams/[quizId]/results/[attemptId]`.                                                    |
| `submitted` / `graded` | `START` / `SUBMIT` | _(rejected)_  | Terminal for this attempt. Retake requires a new attempt if `attemptsUsed < max_attempts` and not locked by violation cap.                                      |

---

## 3. Failure & Concurrency Handling

### 3.1 Server-Clock Drift & Remaining Time

Client clocks on student laptops/phones frequently drift by minutes or hours.

- On `StartAttempt` / `ResumeAttempt`, the server returns `serverTimeIso` alongside `attempt.started_at`, `quiz.duration_seconds`, and `quiz.ends_at`.
- Client computes once (and refreshes on API response):
  - `serverClockOffsetMs = Date.parse(serverTimeIso) - clientReceiveNowMs`
  - `synchronizedNowMs = Date.now() + serverClockOffsetMs`
- Effective deadline is the earliest applicable ceiling:
  - `attemptDeadlineMs = Date.parse(started_at) + duration_seconds * 1000` (when `duration_seconds !== null`)
  - `windowDeadlineMs = Date.parse(ends_at)` (when `ends_at !== null`)
  - `effectiveDeadlineMs = min(attemptDeadlineMs, windowDeadlineMs)`
- `remainingSeconds = max(0, floor((effectiveDeadlineMs - synchronizedNowMs) / 1000))`
- When `remainingSeconds === 0`, the player invokes the idempotent submit guard with reason `'timer_expired'`.

### 3.2 Connection Loss, 30s Autosave & Offline Tolerance

- Every answer change (`single` or `multiple` option toggle, or clear selection) immediately writes a timestamped snapshot to `localStorage` under `ca:exam:attempt:<studentId>:<quizId>:<attemptId>` and marks the affected `questionId` dirty in an offline queue.
- An autosave coordinator runs every **30 seconds** (`AUTOSAVE_INTERVAL_MS = 30_000`) and flushes dirty answers via `SaveAnswersRequest`.
- **On network failure**:
  - The dirty queue is preserved in `localStorage` (`pendingOfflineQueue`).
  - UI displays a non-intrusive status badge (`Offline — N answer(s) queued locally`).
  - Browser `online` events and subsequent 30s ticks automatically retry the queued payload.
  - On reconnect, answers are merged by newest `savedAt` timestamp so neither server state nor fresher offline selections are lost.

### 3.3 Mid-Test Refresh Restore

- On mounting `/exams/[quizId]`, the player checks for an active `'in_progress'` attempt from the server/mock store AND inspects `localStorage` for the matching snapshot.
- It restores:
  - `attemptId` and `startedAtIso`
  - `answersByQuestionId` (merging newer local unsynced edits over server-saved answers)
  - `markedForReviewQuestionIds` and `visitedQuestionIds`
  - `activeQuestionIndex`
  - `violations` log
  - `serverClockOffsetMs`
- Remaining countdown resumes immediately from the synchronized server deadline; no time is reset on refresh.

### 3.4 Double-Tab Prevention (Single-Tab Active Lock)

- Two tabs open on the same `attemptId` could overwrite answers or trigger duplicate submissions.
- The player creates a per-attempt lock via `BroadcastChannel('ca-exam-attempt-lock')` paired with a timestamped `localStorage` lease (`ca:exam:lock:<attemptId>`, TTL 10s, heartbeat every 3s).
- If another active tab holds the lease with a newer/active heartbeat:
  - The secondary tab enters `locked_by_other_tab` state: answer inputs and Submit button are disabled behind a clear blocking notice.
  - The student can close the secondary tab or click **Take Control in This Tab**, which broadcasts a takeover message so the old tab locks itself cleanly.

### 3.5 Idempotent Submit Guard

- Submissions can be triggered concurrently by manual click, timer expiry (`timer_expired`), violation limit (`max_violations`), or fullscreen exit confirmation.
- `createSubmitGuard` maintains a single in-flight promise (`inFlightPromise`) and settled status (`settledResult`):
  - If a submission is already in flight, subsequent calls await/return the exact same promise without issuing a second network request.
  - If the attempt has already settled (`submitted` or `graded`), subsequent calls return the cached settled result immediately.
  - Only recoverable transport failures (before server acceptance) clear `inFlightPromise` so the student can retry manually.
- The manual Submit action always opens a confirmation modal summarizing **Answered**, **Unanswered**, and **Marked for Review** counts before calling the submit guard.

### 3.6 Fullscreen & Visibility Violation Logging

- When `quiz.enforce_fullscreen` is `true`, starting or resuming an attempt requests fullscreen on the exam player container.
- Exiting fullscreen opens a blocking warning overlay (`Return to full screen` / `Submit and leave`) and starts a short grace period (2.5s) before recording a `fullscreen_exit` violation.
- `document.visibilitychange` (`hidden`) records a `tab_switch` violation; `window.blur` during active play records `focus_loss` (debounced so rapid consecutive blur+visibility events don't double-count the same switch).
- Each violation is appended to the attempt log (and posted to C4 in Wave 2). When `max_violations !== null` and `violationCount >= max_violations`, the player triggers `submit('max_violations')` through the idempotent submit guard.

---

## 4. Strict No-Answer-Leak Policy

- Active attempt responses (`ActiveAttemptPayload`) MUST use `AttemptQuestionView` and `AttemptOptionView`:
  - `AttemptOptionView`: `{ id, body, position }` — **never** includes `is_correct`.
  - `AttemptQuestionView`: `{ id, body, kind, marks, position, options }` — **never** includes `explanation` or `correct_option_ids`.
- Results & Answer Review (`/exams/[quizId]/results/[attemptId]`):
  - Score, `max_score`, `passed`, and negative-marking summary can be shown once graded.
  - Question-by-question correct options and `explanation` text are returned and rendered **only** when `quiz.show_answers_after_close === true` AND the attempt/exam closing condition is satisfied (`attemptClosed === true`, i.e., attempt status is `submitted`/`graded` and either quiz has no future `ends_at` or `now >= ends_at`).
- Leaderboard (`/exams/[quizId]/leaderboard`):
  - Precomputed `leaderboard_entries` with tie-aware ranks (`1, 2, 2, 4`), visible only after `quiz.ends_at <= now` (or when quiz has closed).

---

## 5. Descriptive Assignments & Community Hub

- **Descriptive Assignments** (`/assignments`, `/assignments/[assignmentId]`):
  - Accepts PDF (`application/pdf`) and handwritten scan images (`image/jpeg`, `image/png`, `image/webp`) up to 15 MB via signed upload URL flow (`requestUploadUrl -> PUT -> confirmSubmission`).
  - Displays submission status (`not_submitted`, `submitted`, `evaluated`), marks (`marks / maxMarks`), faculty comments, and a **read-only JSON annotation viewer** overlaid on the submitted answer sheet preview.
- **Doubts** (`/support/doubts`):
  - Master-detail layout adapted from `Discussions.vue`: lesson filter + topic list on left (`md+`), selected thread + replies + reply composer on right; mobile switches cleanly between topic list and thread detail with a back button.
- **Announcements** (`/support/announcements`):
  - Batch-targeted feed showing institute-wide (`batch_id = null`) and enrolled-batch notices ordered newest first.
- **Notifications** (`/support/notifications`):
  - Filterable notification list (`All` / `Unread`), single & bulk mark-as-read, plus channel preferences matching `NotificationPreferenceRequest` (`email`, `whatsapp`, `webPush`).
- **Live Classes** (`/support/live-classes`):
  - Strict Meet link visibility rule matching C1 RLS & C5 spec: `meet_url` is visible and joinable **only** when `isEnrolled === true` AND `now` is within `[starts_at - 15 minutes, ends_at]`. Outside that window, the URL is hidden (`null`) and the card displays enrolment requirement, opening countdown, or class-ended status (with recording link when available).
