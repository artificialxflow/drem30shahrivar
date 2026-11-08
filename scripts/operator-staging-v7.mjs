/**
 * اپراتور v7 — migrate، seed اختیاری، smoke سخت‌گیر (JSON).
 *   DATABASE_URL=... node scripts/operator-staging-v7.mjs
 *   BASE_URL=https://drem.ir node scripts/operator-staging-v7.mjs --smoke-only
 *
 * seed در production: SEED_UAT_ALLOW=true
 */
import { spawnSync } from 'child_process';

const smokeOnly = process.argv.includes('--smoke-only');

function run(cmd, args, env = process.env) {
  const r = spawnSync(cmd, args, { stdio: 'inherit', shell: false, env });
  return r.status === 0;
}

if (!smokeOnly) {
  if (!process.env.DATABASE_URL) {
    console.error('DATABASE_URL required for migrate deploy');
    process.exit(1);
  }
  console.log('→ prisma migrate deploy');
  if (!run('npx', ['prisma', 'migrate', 'deploy'])) process.exit(1);

  const allowSeed =
    process.env.SEED_UAT_ALLOW === 'true' ||
    (process.env.NODE_ENV !== 'production' && process.env.SKIP_SEED_UAT !== '1');
  if (allowSeed) {
    console.log('→ seed:uat');
    const seedEnv = { ...process.env };
    if (process.env.NODE_ENV === 'production') seedEnv.SEED_UAT_ALLOW = 'true';
    if (!run('npm', ['run', 'seed:uat'], seedEnv)) {
      console.warn('seed:uat failed — ادامه با smoke');
    }
  } else {
    console.warn('→ seed:uat skipped (production بدون SEED_UAT_ALLOW=true)');
  }
}

const baseUrl = process.env.BASE_URL || 'http://localhost:3000';
const nodeEnv = { ...process.env, BASE_URL: baseUrl };

console.log('→ smoke:health (JSON required)', baseUrl);
if (!run('node', ['scripts/smoke-health.mjs'], nodeEnv)) {
  console.error(
    'smoke failed — اگر /api/health HTML برگرداند، build جدید با whitelist middleware را deploy کنید.',
  );
  process.exit(1);
}

console.log('→ smoke:ai-leak');
if (!run('node', ['scripts/smoke-ai-leak.mjs'], nodeEnv)) process.exit(1);

console.log('→ smoke:copilot-a3');
if (!run('node', ['scripts/copilot-a3-smoke.mjs'], nodeEnv)) process.exit(1);

console.log('→ capture (دور دوم): npm run capture:uat-v7');
console.log('→ re-UAT e2e: npm run test:e2e:v7-uat');
console.log('Done v7 operator checklist.');
