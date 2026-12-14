# C4 Assessment engine and worker (Codex)

Source order: follow `docs/EASE_FIRST_PORT_PLAN.md`. Inspect EaseLMS quiz, attempt and builder code first; use Frappe for scheduling, negative marking, violations and assignment behaviour that EaseLMS lacks.

## Mission
Quizzes, mock tests, descriptive answers, grading and leaderboards, built to survive 10,000 students starting a test in the same minute.

## Owns
`packages/assessment`, `apps/web/src/app/api/assessment`, `apps/worker` (runner and `src/jobs/assessment`).

## Frappe gap reference (after EaseLMS audit)
Doctypes `lms_quiz`, `lms_question`, `lms_option`, `lms_quiz_question`, `lms_quiz_submission`, `lms_quiz_result`, `lms_quiz_violation_log`, `lms_assignment`, `lms_assignment_submission`. Quiz logic in `lms/lms/api.py` and `lms/lms/utils.py` (search for quiz, submission, grade). Tests: each doctype's `test_*.py` and `../../ref/frappe-lms/e2e/quiz.spec.ts`.
Behaviours to keep: duration, shuffle, attempt limits, passing percentage, negative marking, scheduling window, fullscreen and proctoring violations with a maximum, show answers rules.

## Net-new
- Spike design: questions served from cache once per test, answers autosave from the browser every 30 seconds to the server, the server clock is the authority for time, grading runs in the worker after submit, never inside the submit request.
- Leaderboards computed when a test closes and stored, not on every page view.
- Descriptive answers: upload by signed URL, submission record, evaluation record (marks, comments, annotation JSON) written by faculty (UI in G4).
- Worker runner with retries, dead-letter list, job registration so C5 can add jobs under `jobs/integrations`.

## Wave plan
1. `docs/specs/assessment.md` including the spike design and the numbers to measure (writes per second at 10,000 students, memory for cached questions).
2. Tests first, translating Frappe's expectations.
3. Implement. Publish `INTERFACE @ca/assessment v1`: `startAttempt`, `saveAnswers`, `submitAttempt`, `getResult`, `recordViolation`, `getLeaderboard`, `submitDescriptive`, `saveEvaluation`.

## Acceptance tests
Grading equals Frappe's expected scores for the translated cases, including negative marking. Attempt limit enforced. Start before schedule or submit after the window rejected. Autosave resumes after reconnect. Submit is idempotent. A student cannot read another's answers or results. Leaderboard ties handled. Hand G5 a load script input (endpoints and payload shapes) for the spike test.

## Needs second review
Grading and access paths. Mark for Claude Code review.

## Watch out
Never send correct answers to the browser before the attempt ends. Hidden correct answers are a common leak.
