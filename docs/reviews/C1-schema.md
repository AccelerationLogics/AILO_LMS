# Read-Only QA & Security Review: C1 (`schema`, `contracts`, `db`, `tests/support`)

Reviewed against `integration` (`supabase/migrations/0001_core.sql`, `packages/db/src/*`, `packages/contracts/src/*`, `tests/support/rls.test.ts`).

## Summary
- **Strengths:** RLS is enabled on all 40 `public` tables; `private.*` helpers use `SECURITY DEFINER` with `SET search_path = ''`; prices/marks/GST use integers (`*_paise`, integer scores); `questions`/`options` are closed to students; `live_classes.meet_url` is gated to enrolled batch students inside `[starts_at - 15m, ends_at]`.
- **Action needed before Wave 2 / launch:** Several medium RLS edge cases and missing `faculty` matrix tests need additive migration/test follow-ups.

## Findings

### [Medium] `visible_announcements` does not check `valid_until` expiry
- **Location:** `supabase/migrations/0001_core.sql` line 328–331
- **Detail:** `visible_announcements` checks `e.revoked_at is null` but omits `(e.valid_until is null or e.valid_until > now())`, unlike `private.can_study_course` and `visible_live_classes`.
- **Impact:** A student whose batch enrolment has expired continues to see that batch's announcements.
- **Recommendation:** Request an additive migration from `C1` adding `(e.valid_until is null or e.valid_until > now())` to `visible_announcements`.

### [Medium] Faculty read gap on assessment & evaluation tables
- **Location:** `supabase/migrations/0001_core.sql` lines 305–321
- **Detail:** `faculty` can read `quizzes` and `assignments` via `private.teaches_course`, but has no RLS `SELECT` policy on `submissions`, `evaluations`, `attempts`, `results`, `violations`, `questions`, `options`, or `quiz_questions`.
- **Impact:** `C4` and `G4` must either authorize and serve every faculty evaluation/grading query through verified server/service-role endpoints (with explicit batch-scope checks) or request additive faculty RLS policies from `C1`.

### [Low] `visible_batches` omits active enrolment filters and `anon` read
- **Location:** `supabase/migrations/0001_core.sql` lines 292–294
- **Detail:** `visible_batches` checks `e.batch_id = batches.id and e.student_id = auth.uid()` without checking `revoked_at is null`, and is scoped `to authenticated` only (unlike `published_courses` which allows `anon`).

### [Low] `visible_leaderboard` excludes faculty and untimed quizzes (`ends_at IS NULL`)
- **Location:** `supabase/migrations/0001_core.sql` lines 347–349
- **Detail:** `q.ends_at <= now()` evaluates falsy when `q.ends_at` is `NULL`, and `private.teaches_course(q.course_id)` is not included.

### [Info / Hardening] `packages/db` service-core export & client bundle guard
- **Location:** `packages/db/package.json`, `packages/db/src/service-core.ts`, `packages/db/src/worker.ts`
- **Detail:** `service-core.ts` intentionally omits `import 'server-only'` so Node workers (`./worker`) can import it. Keep `./worker` and `./service-core` blocked from browser/client bundles in G5's bundle scan.

### [Missing Tests] Incomplete RLS matrix in `tests/support/rls.test.ts`
- **Detail:** Current 6 tests cover `anon`, `student`, `other_student`, and `admin`, with only one write-denial check (`UPDATE public.courses`). Missing:
  1. `faculty` role isolation (assigned batch vs. unassigned batch).
  2. `INSERT` / `UPDATE` / `DELETE` denial assertions across all 40 tables for non-admin roles.
  3. Expiry checks on `announcements` and `live_classes`.
