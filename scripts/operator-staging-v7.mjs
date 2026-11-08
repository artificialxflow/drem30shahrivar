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

console.log('→ smoke:health (JSON required)');
if (!run('npm', ['run', 'smoke:health'])) {
  console.error(
    'smoke failed — اگر /api/health HTML برگرداند، build جدید با whitelist middleware را deploy کنید.',
  );
  process.exit(1);
}

console.log('→ capture: npm run capture:uat-v6  (با سرور و playwright)');
console.log('Done v7 operator checklist.');
