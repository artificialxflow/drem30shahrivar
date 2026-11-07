#!/usr/bin/env node
const { readFileSync } = require('fs');
const { join } = require('path');

const root = join(__dirname, '../..');
const files = ['app/api/ai/analyze/route.ts', 'app/api/ai/advise/route.ts'];
const ui = ['app/parent/dashboard/page.tsx', 'app/student/dashboard/page.tsx'];

let failed = false;
for (const rel of [...files, ...ui]) {
  const text = readFileSync(join(root, rel), 'utf8');
  if (rel.includes('api/') && !text.includes('ragCitations')) {
    failed = true;
    console.error(`[FAIL] ${rel} بدون ragCitations در پاسخ`);
  } else if (rel.includes('dashboard') && !text.includes('ragCitations')) {
    failed = true;
    console.error(`[FAIL] ${rel} بدون مصرف ragCitations`);
  } else {
    console.log(`[OK] ${rel}`);
  }
}
process.exit(failed ? 1 : 0);
