#!/usr/bin/env node
/**
 * Static checks: lint, TypeScript, build
 * Exit 0 on success, 1 on failure
 */
const { spawnSync } = require('child_process');
const path = require('path');

const root = path.resolve(__dirname, '../..');

function run(cmd, args, label) {
  console.log(`\n> ${label}...`);
  const r = spawnSync(cmd, args, { cwd: root, stdio: 'inherit', shell: true });
  if (r.status !== 0) {
    console.error(`\n[FAIL] ${label} failed with code ${r.status}`);
    process.exit(1);
  }
  console.log(`[OK] ${label}`);
}

console.log('Running static checks...');

run('npm', ['run', 'lint', '.'], 'ESLint');
run('npx', ['tsc', '--noEmit'], 'TypeScript');
run('npm', ['run', 'build'], 'Next.js build');

console.log('\n[SUCCESS] All static checks passed.');
process.exit(0);
