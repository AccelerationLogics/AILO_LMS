# Read-Only QA & Security Review: C1 (`schema`, `contracts`, `db`, `tests/support`)

Reviewed against `integration` (`supabase/migrations/0001_core.sql`, `packages/db/src/*`, `packages/contracts/src/*`, `tests/support/rls.test.ts`).

## Summary
- **Strengths:** RLS is enabled on all 40 `public` tables; `private.*` helpers use `SECURITY DEFINER` with `SET search_path = ''`; prices/marks/GST use integers (`*_paise`, integer scores); `questions`/`options` are closed to students; `live_classes.meet_url` is gated to enrolled batch students inside `[starts_at - 15m, ends_at]`.
- **Action needed before Wave 2 / launch:** Several medium RLS edge cases and missing `faculty` matrix tests need additive migration/test follow-ups.

## Findings

### [Medium -> Resolved in `0002`] `visible_announcements` does not check `valid_until` expiry
- **Location:** `supabase/migrations/0001_core.sql` line 328–331 (fixed in `supabase/migrations/0002_announcements_enrolment_expiry.sql`)
- **Status:** Verified passing on PostgreSQL 18 via `tests/support/rls.test.ts` (`revokes batch announcements when enrolment expires`).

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

### [Missing Tests -> Extended in G5 Wave 1] Incomplete RLS matrix in `tests/support/rls.test.ts`
- **Status:** Extended `tests/support/rls.test.ts` to 11 tests (all passing on fresh PostgreSQL 18): added `faculty` assigned-batch isolation, `live_classes.meet_url` time window checks, `revoked_at` revocation, and `anon`/`student`/`faculty` `INSERT`/`UPDATE`/`DELETE` denials across `pg_policies` and live queries.
- **Remaining:** Test `C2` additive tables (`playback_grants`, `devices.active_session_hash`) once C1 adds them.
