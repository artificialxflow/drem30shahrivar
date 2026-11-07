/**
 * چک‌لیست اپراتور v6 staging — migrate، seed، smoke، اسکرین.
 * استفاده:
 *   DATABASE_URL=... node scripts/operator-staging-v6.mjs
 *   BASE_URL=https://staging.example node scripts/operator-staging-v6.mjs --smoke-only
 */
import { spawnSync } from 'child_process';

const smokeOnly = process.argv.includes('--smoke-only');

function run(cmd, args, env = process.env) {
  const r = spawnSync(cmd, args, { stdio: 'inherit', shell: true, env });
  return r.status === 0;
}

if (!smokeOnly) {
  if (!process.env.DATABASE_URL) {
    console.error('DATABASE_URL required for migrate deploy');
    process.exit(1);
  }
  console.log('→ prisma migrate deploy');
  if (!run('npx', ['prisma', 'migrate', 'deploy'])) process.exit(1);
  console.log('→ seed:uat');
  if (!run('npm', ['run', 'seed:uat'])) {
    console.warn('seed:uat failed (DB unreachable?) — ادامه با smoke');
  }
}

console.log('→ smoke:health');
if (!run('npm', ['run', 'smoke:health'])) process.exit(1);

console.log('→ capture UAT screens (playwright، سرور باید روشن باشد)');
console.log('  npm run capture:uat-v6');
console.log('Done checklist steps invoked.');
