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

## 2026-12-14 06:16 UTC from C2 to C1
- What is needed: an additive `devices.active_session_hash` (or a dedicated device sessions table with one active session per device) and a `playback_grants` table keyed by student, lesson and idempotency key, with issued_at and an index for counting views. Add RLS and contracts for both.
- Why: C2 must enforce one session per device, a two-device limit under concurrent login, and per-lecture view limits without trusting browser counters or double-counting retries. `watch_events` records viewing activity but is not a reliable token-issuance count.
- Blocking me: no for the interface and pure tests; yes for persistent device and playback endpoints.
- Status: open
