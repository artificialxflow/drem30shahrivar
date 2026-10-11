/**
 * Always run preflight before `prisma migrate deploy` (P3015 orphan 202502 on Runflare volumes).
 */
/* eslint-disable no-console */

const { execSync } = require('child_process');
const path = require('path');
const { runPreflight } = require('./prisma-preflight-migrate');

const ROOT = path.resolve(__dirname, '..');

console.log('[prisma-migrate-deploy] preflight...');
const { removed, stillOrphan } = runPreflight();
if (stillOrphan) {
  console.error('[prisma-migrate-deploy] orphan 202502 could not be removed — check volume permissions');
  process.exit(1);
}
console.log(`[prisma-migrate-deploy] preflight done (removed=${removed})`);

execSync('npx prisma migrate deploy', {
  cwd: ROOT,
  stdio: 'inherit',
  env: process.env,
});
