#!/usr/bin/env node
/**
 * Check public API endpoints (no auth required)
 * BASE_URL from env or http://localhost:3000
 * Exit 0 on success, 1 on failure
 */
const baseUrl = process.env.BASE_URL || 'http://localhost:3000';

const endpoints = [
  { path: '/api/webrtc/health', expectStatus: 200 },
  { path: '/api/webrtc/test-server', expectStatus: 200 },
  { path: '/api/health/ready', expectStatus: 200 },
];

async function check(url) {
  try {
    const res = await fetch(url);
    return { ok: res.ok, status: res.status };
  } catch (err) {
    return { ok: false, status: null, error: err.message };
  }
}

async function main() {
  console.log(`Checking APIs at ${baseUrl}...\n`);

  let failed = false;
  for (const { path, expectStatus } of endpoints) {
    const url = baseUrl + path;
    const result = await check(url);

    if (result.status === expectStatus) {
      console.log(`[OK] ${path} -> ${result.status}`);
    } else {
      failed = true;
      if (result.error) {
        console.error(`[FAIL] ${path} -> ${result.error}`);
      } else {
        console.error(`[FAIL] ${path} -> expected ${expectStatus}, got ${result.status}`);
      }
    }
  }

  if (failed) {
    console.error('\nAPI checks failed. Ensure the server is running on', baseUrl);
    process.exit(1);
  }

  console.log('\n[SUCCESS] All API checks passed.');
  process.exit(0);
}

main();
