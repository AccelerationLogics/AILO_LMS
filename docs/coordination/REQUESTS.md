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
- Status: open

## 2026-12-14 06:10 UTC from operator to G5
- What is needed: merge `integration` into `agent/g5-qa`, run the integrated CI commands, and update the workflow. The `db-tests` job currently calls `pnpm test:rls`, which is not defined at the root. Ensure the quality job handles the DB test environment and that E2E has its required app services.
- Why: G1 and C1 are merged, so the conditional placeholder path now executes and would fail CI.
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
