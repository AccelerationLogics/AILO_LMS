# EaseLMS-first feature port

Decision: keep the project's Next.js, TypeScript and Supabase stack. Use the checked-out EaseLMS implementation as the first source for every in-scope feature it contains. Use Frappe Learning for behaviour that EaseLMS lacks. Design the remaining CA-specific requirements here.

This audit is based on `../../ref/easelms/apps/lms` and `../../ref/frappe-lms` as checked out on 14 December 2026. A source anchor means a starting implementation exists; it does **not** mean the feature is production-ready in our app. Agents must read the actual code and test each migrated behaviour.

## Feature inventory

Paths in the Ease column are relative to `ref/easelms/apps/lms/`. “Adapt” means a related EaseLMS flow exists but does not meet our requirement. “Frappe” means look there for the missing behaviour. “New” means neither checked-out project has a matching implementation established by this audit.

| # | Our feature | EaseLMS starting point | Next source or gap |
|---|---|---|---|
| 1 | Student dashboard | `app/learner/dashboard/page.tsx` | Reuse with our course and progress contracts. |
| 2 | Catalogue, course page, preview | `app/learner/courses/`, `components/VideoPreviewPlayer.tsx` | Reuse and adapt UUID routes. |
| 3 | VdoCipher protected video | `app/learner/courses/[id]/learn/components/VideoPlayer.tsx` | New provider token and access enforcement; retain useful player UI only. |
| 4 | Moving watermark | Video player UI | New watermark payload and overlay. |
| 5 | Protected PDF notes | `ResourcesPanel.tsx`, `app/api/resources/download/route.ts` | Adapt: authorize lesson ownership before signing a short-lived URL. Do not copy the download route's URL-to-S3-key trust model. |
| 6 | Progress tracking | `app/api/progress/route.ts`, `lib/react-query/hooks/useProgress.ts` | Reuse interaction flow; replace service-role bypass with checked writes. |
| 7 | Leaderboards | No matching feature found | New; Frappe quiz results can inform scoring. |
| 8 | MCQ quizzes and explanations | `QuizComponent.tsx`, `admin/courses/new/components/QuizBuilder.tsx` | Reuse UI and question editing; adapt to our assessment contracts. |
| 9 | Scheduled mock exams, negative marking | `quiz_settings` has a time limit and attempt settings | Frappe `lms_quiz` supplies scheduling and negative-marking behaviour; build exam-specific server rules. |
| 10 | Tab switch and fullscreen controls | No matching feature found | Frappe quiz violation behaviour, then our API/UI. |
| 11 | Descriptive answer upload | Essay question editor exists | Frappe assignment submissions for file workflow; new signed upload path. |
| 12 | Faculty marks and PDF annotation | No matching annotation workflow found | Frappe evaluation behaviour; annotation is new. |
| 13 | AI quiz/exam generation | AI SDK dependency, no verified generator flow | New, after launch-critical features. |
| 14 | AI video summary | No verified flow | New, after launch-critical features. |
| 15 | AI notes | No verified flow | New, after launch-critical features. |
| 16 | Google Meet classes | No batch/live-class route found | Frappe `lms_live_class` and Meet settings. |
| 17 | Protected class recordings | Video lessons exist | Frappe recording workflow plus new VdoCipher protection. |
| 18 | Lesson doubts | README mentions discussions; no complete route found | Verify Ease UI; use Frappe lesson discussions where absent. |
| 19 | Announcements | Platform announcement setting exists | Frappe batch announcements for delivery and targeting. |
| 20 | Email and in-app notifications | `lib/email/`, `app/api/send-email-notification/route.ts` | Reuse email templates; Frappe notification behaviour for in-app feed. |
| 21 | WhatsApp and web push | No matching implementation found | New provider interfaces. |
| 22 | Razorpay checkout and enrolment | `app/api/payments/` has Stripe/Flutterwave flows | Reuse checkout state/UI only; Frappe Razorpay flow, then verified idempotent webhook. |
| 23 | GST invoice PDF | Payments and certificate PDF exist | Frappe GST calculation; invoice numbering and PDF are new. |
| 24 | Coupons and offers | No coupon table or route found | Frappe coupon rules and tests. |
| 25 | Phone OTP login | `app/api/auth/` handles password login and email reset OTP | New phone OTP provider and session flow. |
| 26 | Two-device limit and reset | No matching implementation found | New server rule and admin action. |
| 27 | Enrolment validity and view limits | `enrollments` and lesson progress exist | New validity and playback-grant enforcement. |
| 28 | Batches and offline enrolment | Course enrolments exist; no batch table found | Frappe batch and manual enrolment behaviour. |
| 29 | Course builder, students, faculty | `app/admin/courses/new/`, `app/admin/learners/`, `app/admin/settings/` | Reuse UI, adapt role checks and UUID contracts. |
| 30 | Reports, analytics, referrals | `app/admin/dashboard/`, `app/api/admin/stats/route.ts` | Reuse reports; referral programme is new. |

## Integration rules

1. Work in the existing owned paths and preserve other agents' changes. EaseLMS is the first implementation reference, not a second running backend. Do not copy its SQL migration into our database: EaseLMS uses integer course/lesson IDs and one Next app, while this repo uses UUID contracts and separate web/admin apps.
2. For each feature, inspect the EaseLMS component, route, hook and SQL/RLS policy together. Port useful code into the assigned path, adapt imports and data access to `@ca/contracts` and C1 tables, then add meaningful tests. Where EaseLMS lacks behaviour, inspect the corresponding Frappe implementation and tests before adding code.
3. Preserve attribution and record every reused EaseLMS or translated Frappe module in `docs/LICENCE_NOTES.md`. Both references are AGPL-3.0; review distribution and hosted-service obligations before release.
4. Do not carry over EaseLMS's `ignoreBuildErrors: true`, broad `any` usage, client-trusted values, or service-role bypasses. The checked-out `app/api/resources/download/route.ts` accepts a supplied URL and extracts an S3 key after authentication; resource ownership must be checked before serving notes here. Its progress route uses a service client; each write here requires a checked enrolment and lesson relationship. Payment callbacks need signature verification and idempotency tests.
5. Keep our Stage A shell and schema. Existing G2–G4 work continues; each owner compares its in-progress UI to the EaseLMS source and imports only the missing pieces. Publish an interface before another agent integrates against it.

## Order from here

1. G2, G3 and G4 inventory their owned EaseLMS screens and record reused source paths in their specs. C2–C5 do the same for their packages and routes. G5 adds security tests around each adapted route.
2. Land the EaseLMS-covered core flow first: catalogue → course detail → enrolment/progress → lesson player → quiz → admin course builder and reports. Use typed mock data only until the matching backend interface is available.
3. Fill missing behaviour from Frappe: batches, Meet, advanced quizzes and assignments, announcements, Razorpay/GST/coupons. Translate relevant Frappe tests.
4. Add CA-only controls: DRM/watermark, phone OTP/devices/view limits, GST invoice PDF, WhatsApp/push, referrals. AI remains Wave 3.
