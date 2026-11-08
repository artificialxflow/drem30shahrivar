/**
 * COPILOT UAT A3 فقط — بدون auth.
 *   BASE_URL=https://drem.ir node scripts/copilot-a3-smoke.mjs
 */
const base = (process.env.BASE_URL || 'http://localhost:3000').replace(/\/$/, '');
const res = await fetch(`${base}/api/ai/health`, { redirect: 'manual' });
const body = await res.json().catch(() => null);
if (!res.ok || !body?.success) {
  console.error('FAIL A3', res.status, body);
  process.exit(1);
}
const ok =
  body.pgvector === true &&
  typeof body.ragChunkCount === 'number' &&
  body.ragChunkCount >= 1;
console.log(
  ok ? 'PASS A3' : 'FAIL A3',
  { ragChunkCount: body.ragChunkCount, pgvector: body.pgvector, ragEnabled: body.ragEnabled },
);
process.exitCode = ok ? 0 : 1;
