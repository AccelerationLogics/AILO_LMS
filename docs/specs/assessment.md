# Assessment v1 specification

Frappe references: `lms/lms/doctype/lms_quiz/lms_quiz.py:process_results`, `verify_answer`; `lms/lms/doctype/lms_quiz_submission/lms_quiz_submission.py:validate_marks`; and their `test_*.py` files. The current schema uses relational question/option rows rather than Frappe's fixed option fields.

Server time gates scheduled start/end and attempt duration. A start request checks membership, published state, attempt limit and window, then writes one attempt. Autosave checks attempt ownership and deadline. Submit is idempotent; the worker loads trusted question keys and saved answers, grades once, persists result, then marks the attempt graded. Result and correct-option disclosure respect the configured close time. Browser timers and fullscreen events are evidence and UX, never the sole enforcement.

`packages/assessment/src/grading.ts` is the current verified domain checkpoint. It uses exact-set MCQ grading, negative marks and a zero floor. All persistence, route, queue, descriptive-answer, faculty-evaluation and leaderboard paths remain to be built.
