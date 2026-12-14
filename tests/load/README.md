# Load Tests (k6)

Targets from `MASTER_PLAN.md`:
1. **Mock test start spike:** 10,000 virtual students starting a mock test within 60 seconds (`mock-test-spike.k6.js`).
2. **Normal concurrent peak:** 2,000 virtual students browsing catalogue/lessons (`browsing-peak.k6.js`).

## Required Environment (Do NOT treat laptop numbers as production proof)
- Dedicated staging deployment matching production sizing:
  - Mumbai region Supabase Postgres + PgBouncer pooler
  - Production-tier Upstash Redis for cached exam payloads & rate limits
  - Next.js web instances + `apps/worker` scaled for test grading queues
- Mocked external providers (VdoCipher/Razorpay/OTP) enabled for staging load runs.
- Never point k6 scripts at production.

## Running
```bash
k6 run -e BASE_URL=https://staging.example.edu.in tests/load/browsing-peak.k6.js
k6 run -e BASE_URL=https://staging.example.edu.in -e QUIZ_ID=<id> tests/load/mock-test-spike.k6.js
```

> Wave 0 status: skeleton scripts with placeholder thresholds. Endpoints and payload shapes will be updated once C4 publishes `@ca/assessment` and `apps/web` API routes.
