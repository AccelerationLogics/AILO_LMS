# Branch Code Reviews (Read-Only)

G5 records read-only review findings for each agent branch here (`docs/reviews/<agent>.md`), focusing on:
- Missing tests or weak assertions
- Security/auth/payment/access control risks
- Deviations from `MASTER_PLAN.md` contracts or ownership rules

Planned review files:
- `C1-schema.md` (RLS & migrations — high-priority human/Claude Code review target)
- `C2-auth.md` (OTP, device limits, `checkAccess`, VdoCipher tokens, signed URLs)
- `C3-payments.md` (Razorpay webhooks, GST, integer paise, refunds)
- `C4-assessment.md` (Grading, anti-leak of answers, spike handling)
- `C5-integrations.md` (Notifications, referrals, PII logging hygiene)
- `G1-shell.md`, `G2-learn-ui.md`, `G3-exam-ui.md`, `G4-admin.md`
