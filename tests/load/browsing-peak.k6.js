import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://127.0.0.1:3000';

/**
 * Wave 0 skeleton for normal peak load (~2,000 concurrent students browsing).
 * Thresholds are placeholders pending staging calibration.
 */
export const options = {
  scenarios: {
    browsing_peak: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: '1m', target: 500 },
        { duration: '2m', target: 2000 },
        { duration: '1m', target: 0 },
      ],
    },
  },
  thresholds: {
    http_req_failed: ['rate<0.01'], // placeholder threshold
    http_req_duration: ['p(95)<500', 'p(99)<1000'], // placeholder threshold
  },
};

export default function () {
  const home = http.get(`${BASE_URL}/`);
  check(home, { 'home status 200': (r) => r.status === 200 });

  const courses = http.get(`${BASE_URL}/courses`);
  check(courses, { 'courses status 200': (r) => r.status === 200 });

  sleep(2);
}
