/**
 * چک سبک ماژول merge PDF (بدون نیاز به fixture).
 * اپراتور: merge واقعی را روی prod با updates/04/04/1.txt می‌گیرد.
 */
import { pathToFileURL } from 'url';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { existsSync } from 'fs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const modPath = join(root, 'lib/managedExam/buildExamPdfsFromPacks.ts');

if (!existsSync(modPath)) {
  console.error('FAIL: buildExamPdfsFromPacks.ts یافت نشد');
  process.exit(1);
}

const src = await import('fs/promises').then((fs) => fs.readFile(modPath, 'utf8'));
if (!src.includes('PDFDocument')) {
  console.error('FAIL: pdf-lib در merge استفاده نشده');
  process.exit(1);
}

if (!existsSync(join(root, 'node_modules/pdf-lib/package.json'))) {
  console.error('FAIL: پکیج pdf-lib نصب نیست — npm install pdf-lib');
  process.exit(1);
}

console.log('OK: verify-exam-pdf-merge (ساختار + pdf-lib)');
