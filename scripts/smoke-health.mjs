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
    const res = await fetch(url, { redirect: 'manual' });
    if (res.status >= 300 && res.status < 400) {
      const loc = res.headers.get('location') || '';
      console.log('FAIL', res.status, path, `redirect → ${loc || '(no location)'}`);
      return false;
    }
    const text = await res.text();
    let body;
    try {
      body = JSON.parse(text);
    } catch {
      console.log(
        'FAIL',
        res.status,
        path,
        'non-JSON body',
        text.slice(0, 120).replace(/\s+/g, ' '),
      );
      return false;
    }
    const ok = res.ok && body && typeof body === 'object' && !body.error;
    console.log(
      ok ? 'OK' : 'FAIL',
      res.status,
      path,
      typeof body === 'object' ? JSON.stringify(body) : body,
    );
    return ok;
  } catch (e) {
    console.log('FAIL', path, e instanceof Error ? e.message : e);
    return false;
  }
}

const results = [];
for (const path of paths) {
  results.push(await check(path));
}
process.exitCode = results.every(Boolean) ? 0 : 1;
