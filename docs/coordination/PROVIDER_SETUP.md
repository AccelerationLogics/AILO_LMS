# Provider setup and feature readiness

Keep real credentials in the deployment secret store or local ignored `.env.local` files. `.env.example` is a template only. No real provider key is needed to write or test the server-side flow with mock adapters. Mock mode must not grant paid access or protected video in a production deployment.

| Feature | Current local mode | Credentials or setup needed later | Current readiness |
| --- | --- | --- | --- |
| Live sessions | Manually enter a Google Meet URL; `LIVE_MEET_MODE=manual` | None for manual links. Google OAuth only if automatic meeting creation or calendar sync is added. | Tables, UI mock and access decision exist. Schedule/recording-link service contract added; DB adapter and routes still needed. |
| Recorded videos | `VIDEO_PROVIDER=mock` for service tests | VdoCipher API secret, video IDs, domain/player setup. | Lesson asset table, playback-grant schema and protected token service contract exist. No real playback adapter, route or upload pipeline yet. |
| Test sessions | Local scoring; no external key | None for quiz execution. Queue/worker deployment and database required. | Quiz/attempt/answer/result tables, mock UI, grading and session service contracts exist. DB adapter, routes and worker loop still needed. |
| Payments | `PAYMENT_PROVIDER=mock` for tests | Razorpay key ID, secret and webhook secret. | Quote calculation exists. Order/webhook/enrolment and invoice implementation still needed. |
| Phone OTP | `OTP_PROVIDER=mock` for tests | SMS/WhatsApp provider credentials and Supabase auth setup. | Access decision exists. OTP and device session routes still needed. |
| Notifications and AI | mock providers; AI feature flags off | Email/WhatsApp/VAPID/AI credentials when enabled. | Provider implementations and worker jobs still needed. |

## Integration boundaries

- A verified server session supplies actor ID and role. Client-supplied IDs, prices, marks, Meet links, or video references never authorize an action.
- `@ca/integrations.scheduleLiveClass` and `attachLiveClassRecording` are called from admin/faculty routes. Faculty batch assignment and protected recording membership are checked on the server. `getMeetLink` controls the student join window.
- `@ca/auth.issuePlaybackToken` checks lesson access and calls an atomic playback-grant repository before the video provider. The repository must enforce the device session, enrolment and per-lesson view limit in one transaction. PDF notes need a separate short-lived signed URL route.
- `@ca/assessment.startTestSession`, `saveTestAnswers` and `submitTestSession` use server time. The repository must enforce attempt limits and answer writes atomically. Submitted attempts remain durable for the grading worker; correct answers are never returned during the test.
- Real provider mode must fail closed when credentials are missing. Mock mode is for development and CI. G5 must prove that production configuration cannot silently fall back to mocks.
