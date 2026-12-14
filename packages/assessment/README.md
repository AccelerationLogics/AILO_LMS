# @ca/assessment grading checkpoint

`gradeAttempt` marks server-supplied MCQ answer keys against a submitted option set. It rejects forged question/option IDs, applies configured negative marks to incorrect answered questions, leaves unanswered questions at zero, and floors the total score at zero. The function belongs in the grading worker; answer keys must never be sent to student clients.

This is **not** `INTERFACE @ca/assessment v1`. Attempt scheduling, limit checks, autosave, idempotent submission, worker queue, result persistence, descriptive submissions, evaluation, and leaderboards remain open. The worker must load question keys and attempts from trusted database rows and authorize the student before saving.
