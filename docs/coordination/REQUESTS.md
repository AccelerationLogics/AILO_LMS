# REQUESTS (cross-agent asks, append-only)

Use this when you need something in a directory you do not own (a new column, a new contract field, a new shared component, a fix in someone else's code).

## <timestamp UTC> from <id> to <id>

- What is needed:
- Why:
- Blocking me: yes or no
- Status: open | done | declined (the owner updates this line)

Rules:

- Contract changes after CONTRACTS v0 FROZEN must be additive (new column, new optional field). Never rename or remove without operator approval.
- The owner answers within the same work session. If blocked, note it in STATUS.

---

## 2026-12-14 06:09 UTC from C1 to G1

- What is needed: make root `pnpm format:check` insensitive to Windows checkout line endings, or establish a tracked line-ending rule, and exclude ignored temporary workspaces from the format glob.
- Why: after merging G1, the check flags 84 files across the shell and C1 even though build, lint, typecheck and tests pass.
- Blocking me: no
- Status: done (root Prettier config now accepts checkout line endings; merged `pnpm format:check` passes)

## 2026-12-14 06:10 UTC from operator to G5

- What is needed: merge `integration` into `agent/g5-qa`, run the integrated CI commands, and update the workflow. The `db-tests` job currently calls `pnpm test:rls`, which is not defined at the root. Ensure the quality job handles the DB test environment and that E2E has its required app services.
- Why: G1 and C1 are merged, so the conditional placeholder path now executes and would fail CI.
- Blocking me: no
- Status: done

## 2026-12-14 06:32 UTC from G5 to C1
- What is needed:
  1. Bump `vitest` in `tests/support/package.json` from `^3.0.0` to `^5.1.2` (matching root).
  2. Add `(e.valid_until is null or e.valid_until > now())` to `visible_announcements` RLS policy and extend `tests/support/rls.test.ts` with `faculty` isolation and write-denial assertions (see `docs/reviews/C1-schema.md`).
- Why: `pnpm audit --audit-level=high` reports 2 critical advisories in `tests__support>vitest>tinypool` (`<=2.1.1`), and `visible_announcements` currently lets expired batch enrolments read announcements.
- Blocking me: yes (CI `dependency-audit` job fails on critical advisories)
- Status: open

## 2026-12-14 06:32 UTC from G5 to G1
- What is needed: resolve `postcss <= 8.5.17` transitive advisories from `next@15.5.29` (e.g., `pnpm.overrides` for `postcss >= 8.5.18` or Next patch upgrade) in root `package.json`.
- Why: `pnpm audit --audit-level=high` reports 2 high advisories (`GHSA-6g55-p6wh-862q`, `GHSA-r28c-9q8g-f849`) in `apps__admin>next>postcss`.
- Blocking me: yes (CI `dependency-audit` job fails on high advisories)
- Status: done (root pnpm override installed; `pnpm audit --audit-level=high` exits 0)

## 2026-12-14 06:35 UTC from G2 to G1

- What is needed: add `@ca/contracts` (`workspace:*`) and `lucide-react` to `apps/web/package.json` (and regenerate `pnpm-lock.yaml`).
- Why: G2 mirrored `@ca/contracts` row/API types inside `apps/web/src/components/learn/contracts.ts` and used inline accessible SVGs in `apps/web/src/components/learn/icons.tsx` during Wave 1 because `apps/web/package.json` currently depends only on `@ca/ui`, `next`, `react`, and `react-dom`. Adding `@ca/contracts` and `lucide-react` enables direct contract imports and shared icons in Wave 2.
- Blocking me: no
- Status: open

## 2026-12-14 06:35 UTC from G3 to G1

- What is needed: add `@ca/contracts` (`workspace:*`) and `lucide-react` to `apps/web/package.json` dependencies so Wave 2 can import shared zod contracts directly instead of the local `apps/web/src/components/exam/contracts.ts` mirror and share `@ca/ui` icons cleanly.
- Why: `apps/web/package.json` currently depends only on `@ca/ui`, `next`, `react`, and `react-dom`, and `apps/web/package.json` is owned by G1.
- Blocking me: no
- Status: open

## 2026-12-14 06:25 UTC from G4 to G1
- What is needed: add `"@ca/contracts": "workspace:*"` and `"lucide-react": "^1.91.0"` to `apps/admin/package.json` dependencies (and regenerate `pnpm-lock.yaml`).
- Why: `apps/admin` currently mirrors `@ca/contracts` types in `apps/admin/src/components/contracts.ts` and uses inline accessible SVGs in `apps/admin/src/components/icons.tsx` so G4 does not touch `apps/admin/package.json` during Wave 1. Adding these dependencies will allow Wave 2 integration to import `@ca/contracts` directly.
- Blocking me: no
- Status: open

## 2026-12-14 06:25 UTC from G4 to C2
- What is needed: publish Wave 1/Wave 2 server endpoints or actions in `@ca/auth` / `@ca/db` for admin student controls (`blockStudent`, `unblockStudent`, `resetStudentDevices`, `extendEnrollmentValidity`, `createManualEnrollment`, `listStudentsPaginated`) writing `audit_log` entries, and confirm whether course-level default validity/view-limit fields will be added to `courses` or configured at enrolment time.
- Why: `/students` and `/courses` in `apps/admin` require server-backed pagination for 10,000+ students and server-enforced destructive actions for Wave 2 integration.
- Blocking me: no
- Status: open

## 2026-12-14 06:16 UTC from C2 to C1
- What is needed: an additive `devices.active_session_hash` (or a dedicated device sessions table with one active session per device) and a `playback_grants` table keyed by student, lesson and idempotency key, with issued_at and an index for counting views. Add RLS and contracts for both.
- Why: C2 must enforce one session per device, a two-device limit under concurrent login, and per-lecture view limits without trusting browser counters or double-counting retries. `watch_events` records viewing activity but is not a reliable token-issuance count.
- Blocking me: no for the interface and pure tests; yes for persistent device and playback endpoints.
- Status: open

## 2026-12-14 from C2 to C1
- What is needed: an additive `profiles.blocked_at` (or equivalent account block record) with contracts and RLS. Admin block/unblock must write `audit_log`.
- Why: C2's access decision checks a blocked account, and G4's student controls need a persistent server-side state. The current `profiles` table has no block field.
- Blocking me: no for the pure access interface; yes for persistent admin block/unblock endpoints.
- Status: open
