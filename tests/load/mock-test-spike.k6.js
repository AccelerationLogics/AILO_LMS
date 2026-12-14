import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://127.0.0.1:3000';
const QUIZ_ID = __ENV.QUIZ_ID || 'placeholder-quiz-id';

/**
 * Wave 0 skeleton for the 10,000-students-in-one-minute mock exam spike.
 * Thresholds are placeholders pending staging calibration and C4 endpoint specs.
 */
export const options = {
  scenarios: {
    start_exam_spike: {
      executor: 'ramping-arrival-rate',
      startRate: 10,
      timeUnit: '1s',
      preAllocatedVUs: 500,
      maxVUs: 2500,
      stages: [
        { target: 170, duration: '30s' }, // ~10,000 starts over a 60s window
        { target: 170, duration: '30s' },
        { target: 0, duration: '15s' },
      ],
    },
  },
  thresholds: {
    http_req_failed: ['rate<0.01'], // placeholder threshold
    http_req_duration: ['p(95)<800', 'p(99)<1500'], // placeholder threshold
  },
};

export default function () {
  // Wave 0 checks public exam shell route; replace with POST /api/assessment/attempts/start
  // and 30s autosave payload once C4 publishes INTERFACE @ca/assessment v1.
  const res = http.get(`${BASE_URL}/exams?quiz=${QUIZ_ID}`, {
    tags: { endpoint: 'exam_shell_placeholder' },
  });

  check(res, {
    'status is 200': (r) => r.status === 200,
  });

  sleep(1);
}
