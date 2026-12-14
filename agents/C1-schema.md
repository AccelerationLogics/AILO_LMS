# C1 Schema, RLS, contracts, test harness (Codex)

You unblock everyone. Speed on the first deliverable matters more than completeness.

## Mission
Port the Frappe data model into Postgres with Row Level Security, publish typed contracts, and provide the DB test harness.

## Owns
`supabase/migrations`, `supabase/seed`, `packages/contracts`, `packages/db`, `tests/support`. Nothing else.

## Wave 0 deliverable: CONTRACTS v0 FROZEN
Target about 90 minutes. Do not gold-plate.
1. Read the doctype JSON files under `../../ref/frappe-lms/lms/lms/doctype/` for the in-scope tables only. Write `docs/specs/schema.md` mapping each Frappe doctype to our table, and listing doctypes you intentionally skip.
2. Migration v0 covering at least: profiles (name, phone, email, role), courses, chapters, lessons, lesson_assets, batches, batch_courses, enrollments (with `valid_until`, `view_limit_per_lesson`), lesson_progress, watch_events, quizzes, questions, options, quiz_questions, attempts, answers, results, violations, assignments, submissions, evaluations (marks, annotation json), discussion_topics, discussion_replies, announcements, coupons, coupon_redemptions, orders, payments, webhook_events (unique provider event id), invoices, devices, live_classes, notifications, notification_preferences, ai_jobs, referrals, leaderboard_entries, audit_log.
3. RLS on every table. Roles: student, faculty (only assigned batches), admin. A student reads only their own rows. Unenrolled students cannot read lesson content rows.
4. `packages/contracts`: zod schemas and exported TS types for every table and for the main API payloads. `packages/db`: typed client factories (browser client with anon key, server client, service client marked server-only).
5. `tests/support`: Postgres testcontainer harness that applies migrations on top of a stub Supabase `auth` schema (`auth.users`, `auth.uid()`, `auth.role()`), plus helpers to act as a given user.
6. Seed: 1 admin, 1 faculty, 3 students, 2 courses, 1 batch, 1 quiz.
7. Append `CONTRACTS v0 FROZEN` to STATUS.md and request an operator merge.

## Wave 1 and 2
- Handle REQUESTS.md for contract changes. Additive only.
- `pnpm test:rls`: for every table and role (anon, student, other student, faculty, admin), prove who can read and write what.
- Indexes for the mock-test spike: attempts, answers, results, enrollments. Explain each index in `docs/specs/schema.md`.
- Views for dashboard and reports. Document backup and point-in-time recovery steps.

## Done means
RLS test matrix green, migrations apply cleanly from empty, types generate without errors, harness usable by other agents with one import.

## Watch out
Frappe stores many things as loosely typed fields. Choose real types and constraints. Do not copy its naming if it hurts clarity.
