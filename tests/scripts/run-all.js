#!/usr/bin/env node
/**
 * Run all checks: static first, then APIs (requires server)
 */
const { spawnSync } = require('child_process');
const path = require('path');

const root = path.resolve(__dirname, '../..');

function run(cmd, args) {
  const r = spawnSync(cmd, args, { cwd: root, stdio: 'inherit', shell: true });
  return r.status;
}

console.log('=== Phase 1: Static checks ===');
if (run('node', ['tests/scripts/check-static.js']) !== 0) {
  process.exit(1);
}

console.log('\n=== Phase 2: API checks ===');
console.log('(Ensure server is running: npm run dev)');
if (run('node', ['tests/scripts/check-apis.js']) !== 0) {
  process.exit(1);
}

console.log('\n=== All checks passed ===');
process.exit(0);
