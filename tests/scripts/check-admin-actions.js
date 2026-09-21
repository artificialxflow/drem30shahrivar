#!/usr/bin/env node
const baseUrl = process.env.BASE_URL || 'http://localhost:3000';

const endpoints = [
  { path: '/api/admin/curriculum', method: 'GET' },
  { path: '/api/admin/schedule/events', method: 'GET' },
  { path: '/api/admin/exams', method: 'GET' },
  { path: '/api/admin/action-events', method: 'POST', body: { action: 'health', status: 'info', page: 'test' } },
];

async function check({ path, method, body }) {
  try {
    const res = await fetch(`${baseUrl}${path}`, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
    });
    return { status: res.status };
  } catch (error) {
    return { status: null, error: error.message };
  }
}

(async () => {
  let failed = false;
  for (const endpoint of endpoints) {
    const result = await check(endpoint);
    const ok = result.status === 401 || result.status === 403 || result.status === 200;
    if (!ok) {
      failed = true;
      console.error(`[FAIL] ${endpoint.method} ${endpoint.path} -> ${result.status ?? result.error}`);
    } else {
      console.log(`[OK] ${endpoint.method} ${endpoint.path} -> ${result.status}`);
    }
  }
  process.exit(failed ? 1 : 0);
})();
