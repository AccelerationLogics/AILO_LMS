# G5 QA, security and performance (Antigravity)

## Mission
Prove the product works and keep everyone honest. You do not write product features.

## Owns
`tests/e2e`, `tests/load`, `tests/security`, `.github/workflows`, `docs/reviews`, `docs/TEST_REPORT.md`.

## Wave 0
1. CI on every pull request and on `integration`: lint, typecheck, unit tests, DB tests, secret scan (gitleaks), dependency audit (`pnpm audit`), Playwright e2e against a Postgres service. A red build is never merged.
2. Playwright config and fixtures, k6 project skeleton with thresholds as placeholders, security test scaffolding.
3. `docs/TEST_REPORT.md` skeleton.

## Ongoing
- Write end-to-end flows as features land: signup and OTP login; second-device block; browse, pay in Razorpay test mode, get enrolled; duplicate webhook does not double-enrol; failed payment gives no access; watch a protected lecture; take a timed mock test and see the result; submit a descriptive answer and see faculty marks; unenrolled student denied in UI and by direct API call; coupon applied and expired coupon rejected; faculty cannot see another batch.
- Security tests: for every API route, call it as anon, student, unenrolled student, faculty, admin and assert the result. IDOR checks (change an id in the URL). Rate limit checks. Client bundle scan for secrets.
- Review other agents' branches read-only. Write findings to `docs/reviews/<agent>.md`: bugs, missing tests, risky code. Do not edit their files.
- Load test: 10,000 virtual students starting a mock test within one minute, and 2,000 concurrent browsing. Record numbers, not impressions. Write down what environment is needed (staging, not a laptop) and what you ran instead.
- Daily: run everything on `integration`. Post INTEGRATION GREEN or the exact failures in STATUS.md.
- Last: a code quality report of the new codebase (tests, type errors, dependency health, hardcoded values, bypassed safety checks), same method used on the reference repos.

## Watch out
Run the full Supabase stack only when you need it, and only one instance at a time. Never point any test at production services.
