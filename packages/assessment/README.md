# @ca/assessment grading checkpoint

`gradeAttempt` marks server-supplied MCQ answer keys against a submitted option set. It rejects forged question/option IDs, applies configured negative marks to incorrect answered questions, leaves unanswered questions at zero, and floors the total score at zero. The function belongs in the grading worker; answer keys must never be sent to student clients.

`startTestSession`, `saveTestAnswers` and `submitTestSession` now define the server-time session path. They reject out-of-window starts, unenrolled students, forged option IDs and late autosaves; the repository contract requires atomic attempt limits and idempotent submission. Submitted attempt rows can serve as the durable worker queue.

This is **not** `INTERFACE @ca/assessment v1`. Database transactions, HTTP routes, worker grading, result persistence, descriptive submissions, evaluation, leaderboards and load verification remain open. The worker must load question keys and attempts from trusted database rows; never ship answer keys to student clients.
