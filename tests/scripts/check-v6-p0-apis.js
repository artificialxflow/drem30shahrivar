#!/usr/bin/env node
/** P0 admin APIs: باید 401/403 بدون کوکی برگردند (نه 500). */
const baseUrl = process.env.BASE_URL || 'http://localhost:3000';

const endpoints = [
  { method: 'GET', path: '/api/admin/packs' },
  { method: 'GET', path: '/api/admin/books' },
  { method: 'GET', path: '/api/admin/schedules' },
  { method: 'GET', path: '/api/admin/exams' },
  { method: 'GET', path: '/api/admin/attendance' },
  { method: 'GET', path: '/api/admin/leaderboard' },
  { method: 'GET', path: '/api/admin/accounting/services' },
  { method: 'GET', path: '/api/admin/monitoring/live' },
];

async function check({ method, path }) {
  try {
    const res = await fetch(`${baseUrl}${path}`, { method });
    return res.status;
  } catch (e) {
    return e instanceof Error ? e.message : 'error';
  }
}

(async () => {
  let failed = false;
  for (const ep of endpoints) {
    const status = await check(ep);
    const ok = status === 401 || status === 403;
    if (!ok) {
      failed = true;
      console.error(`[FAIL] ${ep.method} ${ep.path} -> ${status}`);
    } else {
      console.log(`[OK] ${ep.method} ${ep.path} -> ${status}`);
    }
  }
  process.exit(failed ? 1 : 0);
})();
