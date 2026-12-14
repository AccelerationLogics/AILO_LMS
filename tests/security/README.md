# Security Test Suite

Covers mandatory security rules from `MASTER_PLAN.md` Section 10 and `agents/G5-qa.md`:

1. **Five-Role API Access Matrix (`access-matrix.scaffold.ts`):** Every API route must be verified as:
   - `anon` (unauthenticated)
   - `student` (enrolled in target course/batch)
   - `unenrolled_student` (authenticated, not enrolled in target)
   - `faculty` (assigned to batch vs. unassigned batch)
   - `admin`
2. **IDOR Checks:** Mutating record IDs in URLs/payloads (orders, invoices, attempts, descriptive submissions, signed URLs).
3. **Rate-Limit Verification:** OTP request/verify, login, and payment order endpoints.
4. **Client Bundle Secret Scan (`bundle-secret-scan.test.ts`):** Ensures `SUPABASE_SERVICE_ROLE_KEY` and provider secrets never appear in browser-reachable components (`'use client'`), `packages/ui`, or built `.next/static` assets.
