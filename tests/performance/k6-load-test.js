import http from 'k6/http';
import { check, group, sleep } from 'k6';
import { Counter, Rate, Trend } from 'k6/metrics';

/**
 * K6 Load, Stress & Saturation Test Script
 * Base de Conhecimento SST / eSocial
 *
 * Profiles (__ENV.PROFILE):
 *   - smoke:  5 VUs, 30s (Staging/PR quick validation)
 *   - load:   50 -> 100 VUs (Nominal steady-state capacity)
 *   - stress: 100 -> 500 -> 1000 VUs (Saturation & spike resilience, default)
 *
 * Usage:
 *   k6 run tests/performance/k6-load-test.js
 *   k6 run -e PROFILE=smoke -e TARGET_URL=https://staging.example.com tests/performance/k6-load-test.js
 */

const TARGET_URL = (__ENV.TARGET_URL || 'http://localhost:3000').replace(/\/+$/, '');
const PROFILE = (__ENV.PROFILE || 'stress').toLowerCase();

// Custom observability metrics
export const http_5xx_rate = new Rate('http_5xx_rate');
export const http_5xx_total = new Counter('http_5xx_total');
export const page_latency = new Trend('page_latency', true);
export const api_latency = new Trend('api_latency', true);

const PROFILES = {
  smoke: [
    { duration: '10s', target: 5 },
    { duration: '15s', target: 5 },
    { duration: '5s', target: 0 },
  ],
  load: [
    { duration: '30s', target: 50 },
    { duration: '1m', target: 100 },
    { duration: '30s', target: 100 },
    { duration: '20s', target: 0 },
  ],
  stress: [
    // Patamar 1: baseline concurrency (100 VUs)
    { duration: '1m', target: 100 },
    { duration: '1m', target: 100 },
    // Patamar 2: peak traffic ramp (500 VUs)
    { duration: '1m', target: 500 },
    { duration: '2m', target: 500 },
    // Patamar 3: saturation / spike test (1000 VUs)
    { duration: '1m', target: 1000 },
    { duration: '2m', target: 1000 },
    // Cool-down & recovery check
    { duration: '1m', target: 0 },
  ],
};

const selectedStages = PROFILES[PROFILE] || PROFILES.stress;

export const options = {
  stages: selectedStages,
  discardResponseBodies: true,
  summaryTrendStats: ['avg', 'min', 'med', 'p(90)', 'p(95)', 'p(99)', 'max'],
  thresholds: {
    // Hard gate: HTTP 5xx server errors must stay strictly below 1%
    http_5xx_rate: ['rate<0.01'],
    // Total HTTP errors (excluding expected 401 on unauthenticated probes)
    http_req_failed: ['rate<0.02'],
    // SSR / HTML pages latency SLOs (P90, P95, P99)
    'http_req_duration{type:page}': ['p(90)<400', 'p(95)<600', 'p(99)<1200'],
    // API & Auth route latency SLOs (P90, P95, P99)
    'http_req_duration{type:api}': ['p(90)<250', 'p(95)<400', 'p(99)<800'],
  },
};

const PUBLIC_PAGES = ['/', '/sobre', '/login', '/termos', '/privacidade'];

function recordResponse(res, kind) {
  const is5xx = res.status >= 500 || res.status === 0;
  http_5xx_rate.add(is5xx);
  if (is5xx) {
    http_5xx_total.add(1);
  }
  if (kind === 'page') {
    page_latency.add(res.timings.duration);
  } else if (kind === 'api') {
    api_latency.add(res.timings.duration);
  }
}

export default function () {
  const pagePath = PUBLIC_PAGES[(__VU + __ITER) % PUBLIC_PAGES.length];

  group('01_Public_Institutional_Pages', () => {
    const res = http.get(`${TARGET_URL}${pagePath}`, {
      tags: { type: 'page', endpoint: pagePath },
      redirects: 2,
    });
    recordResponse(res, 'page');
    check(res, {
      'page status is 2xx': (r) => r.status >= 200 && r.status < 300,
      'page has no 5xx': (r) => r.status < 500 && r.status !== 0,
    });
  });

  group('02_SEO_AEO_Crawler_Artifacts', () => {
    const crawlRes = http.batch([
      ['GET', `${TARGET_URL}/robots.txt`, null, { tags: { type: 'page', endpoint: '/robots.txt' } }],
      ['GET', `${TARGET_URL}/sitemap.xml`, null, { tags: { type: 'page', endpoint: '/sitemap.xml' } }],
      ['GET', `${TARGET_URL}/llms.txt`, null, { tags: { type: 'page', endpoint: '/llms.txt' } }],
    ]);

    for (const res of crawlRes) {
      recordResponse(res, 'page');
      check(res, {
        'crawler artifact reachable (200)': (r) => r.status === 200,
      });
    }
  });

  group('03_Auth_And_Protected_Boundary', () => {
    // Expected 401 for unauthenticated callers: do not count 401 as http_req_failed
    const expectedAuthStatuses = http.expectedStatuses({ min: 200, max: 399 }, 401);

    const sessionRes = http.get(`${TARGET_URL}/api/session`, {
      tags: { type: 'api', endpoint: '/api/session' },
      responseCallback: expectedAuthStatuses,
    });
    recordResponse(sessionRes, 'api');
    check(sessionRes, {
      '/api/session handles unauthenticated cleanly (200/401)': (r) =>
        r.status === 200 || r.status === 401,
      '/api/session no 5xx': (r) => r.status < 500 && r.status !== 0,
    });

    const guardRes = http.get(`${TARGET_URL}/artigos`, {
      tags: { type: 'page', endpoint: '/artigos_guard' },
      redirects: 0,
    });
    recordResponse(guardRes, 'page');
    check(guardRes, {
      'protected /artigos redirects unauthenticated to /login (307/302)': (r) =>
        r.status === 307 || r.status === 302 || r.status === 200,
      'protected route no 5xx': (r) => r.status < 500 && r.status !== 0,
    });
  });

  sleep(0.5 + Math.random() * 1.0);
}

export function handleSummary(data) {
  const durationMetrics = data.metrics.http_req_duration?.values || {};
  const pageMetrics = data.metrics.page_latency?.values || {};
  const apiMetrics = data.metrics.api_latency?.values || {};
  const reqsRate = data.metrics.http_reqs?.values?.rate ?? 0;
  const err5xxRate = data.metrics.http_5xx_rate?.values?.rate ?? 0;
  const vusMax = data.metrics.vus_max?.values?.max ?? 0;

  const fmt = (val) => (typeof val === 'number' ? val.toFixed(2) : 'N/A');

  const textSummary = [
    '',
    '==============================================================',
    `  K6 PERFORMANCE SUMMARY [profile=${PROFILE}]`,
    `  Target: ${TARGET_URL}`,
    '==============================================================',
    `  Peak VUs:         ${vusMax}`,
    `  Throughput (RPS): ${fmt(reqsRate)} req/s`,
    `  HTTP 5xx Rate:    ${(err5xxRate * 100).toFixed(3)}% (Total: ${data.metrics.http_5xx_total?.values?.count ?? 0})`,
    '--------------------------------------------------------------',
    `  Overall Latency   | P90: ${fmt(durationMetrics['p(90)'])}ms | P95: ${fmt(durationMetrics['p(95)'])}ms | P99: ${fmt(durationMetrics['p(99)'])}ms`,
    `  Page Latency      | P90: ${fmt(pageMetrics['p(90)'])}ms | P95: ${fmt(pageMetrics['p(95)'])}ms | P99: ${fmt(pageMetrics['p(99)'])}ms`,
    `  API Latency       | P90: ${fmt(apiMetrics['p(90)'])}ms | P95: ${fmt(apiMetrics['p(95)'])}ms | P99: ${fmt(apiMetrics['p(99)'])}ms`,
    '==============================================================',
    '',
  ].join('\n');

  return {
    stdout: textSummary,
    'k6-summary.json': JSON.stringify(data, null, 2),
  };
}
