# G3 Exams, doubts and community UI (Antigravity)

Source order: follow `docs/EASE_FIRST_PORT_PLAN.md`. Inspect EaseLMS quiz player and result flow first; use Frappe for advanced exam, assignment and discussion behaviour.

## Mission
The exam room and everything around it.

## Owns
`apps/web/src/app/(exam)`, `apps/web/src/app/(support)`, `apps/web/src/components/exam`.

## Screens
Quiz and mock test player: timer from the server clock, question palette, mark for review, autosave every 30 seconds with offline tolerance, submit with confirmation, fullscreen and tab-switch detection reporting to C4. Result page and answer review with explanations (only after the attempt closes). Leaderboard. Descriptive answer upload (PDF or images, signed URL), submission status, marks and annotated PDF viewer. Doubts per lesson (topics and replies). Announcements feed. Notifications centre. Live class page with the Meet link (C5 rules).

## Frappe fallback reference
`../../ref/frappe-lms/frontend/src/pages/QuizPage.vue`, `QuizSubmission.vue`, `Quizzes.vue`, `Assignments.vue`, `AssignmentSubmission.vue`, `frontend/src/components/Discussions.vue`.

## Wave plan
1. `docs/specs/exam-ui.md`: state machine of an attempt (not started, in progress, submitted, graded), failure cases (connection loss, clock drift, double tab, refresh mid-test).
2. Build against mock data and the contracts. Swap to `@ca/assessment` when published.

## Acceptance
Refresh mid-test restores answers and the remaining time. Two tabs cannot both submit. Submitting twice is safe. Correct answers never appear in network responses before the attempt ends. Tab-switch and fullscreen exit are reported. Mobile browser layout is usable.

## Watch out
The exam page must stay light: no heavy libraries, no video. It will be opened by thousands of students in the same minute.
