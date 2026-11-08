/**
 * اطمینان از نبود leak کلید در GET /api/ai/health (بدون auth).
 *   BASE_URL=https://drem.ir node scripts/smoke-ai-leak.mjs
 */
const base = (process.env.BASE_URL || 'http://localhost:3000').replace(/\/$/, '');
const url = `${base}/api/ai/health`;

const res = await fetch(url, { redirect: 'manual' });
const text = await res.text();
let body;
try {
  body = JSON.parse(text);
} catch {
  console.error('FAIL non-JSON', text.slice(0, 120));
  process.exitCode = 1;
  throw new Error('done');
}

if (!res.ok || !body?.success) {
  console.error('FAIL health', res.status, JSON.stringify(body));
  process.exitCode = 1;
} else {
  const blob = JSON.stringify(body);
  const leaks = [
    /sk-[a-zA-Z0-9]{16,}/,
    /AIza[a-zA-Z0-9_-]{20,}/,
    /GAPGPT_API_KEY/i,
    /gapgptApiKey/i,
    /googleApiKey/i,
  ];
  let failed = false;
  for (const re of leaks) {
    if (re.test(blob)) {
      console.error('FAIL possible secret in /api/ai/health', re);
      failed = true;
    }
  }
  if (failed) {
    process.exitCode = 1;
  } else {
    console.log('OK ai/health no leak', {
      ragChunkCount: body.ragChunkCount,
      ragEnabled: body.ragEnabled,
    });
    process.exitCode = 0;
  }
}
