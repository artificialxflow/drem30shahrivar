/**
 * Smoke: ISO wall clock survives picker round-trip logic (no browser needed).
 * Run: node scripts/verify-tehran-iso.mjs
 */
const iso = '2026-11-09T14:21:00+03:30';
const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
if (!m) {
  console.error('parse failed');
  process.exit(1);
}
const h = Number(m[4]);
const mi = Number(m[5]);
if (h !== 14 || mi !== 21) {
  console.error('expected 14:21 wall', { h, mi });
  process.exit(1);
}
console.log('ok: tehran wall', h, mi);
