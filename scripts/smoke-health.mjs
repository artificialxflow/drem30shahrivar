/**
 * Smoke health endpoints (v5-0). Usage:
 *   node scripts/smoke-health.mjs
 *   BASE_URL=https://drem.ir node scripts/smoke-health.mjs
 */
const base = (process.env.BASE_URL || 'http://localhost:3000').replace(/\/$/, '');

const paths = ['/api/health/ready', '/api/ai/health', '/api/webrtc/health'];

async function check(path) {
  const url = `${base}${path}`;
  try {
    const res = await fetch(url);
    const text = await res.text();
    let body;
    try {
      body = JSON.parse(text);
    } catch {
      body = text.slice(0, 200);
    }
    const ok = res.ok;
    console.log(ok ? 'OK' : 'FAIL', res.status, path, typeof body === 'object' ? JSON.stringify(body) : body);
    return ok;
  } catch (e) {
    console.log('FAIL', path, e instanceof Error ? e.message : e);
    return false;
  }
}

const results = await Promise.all(paths.map(check));
process.exit(results.every(Boolean) ? 0 : 1);
