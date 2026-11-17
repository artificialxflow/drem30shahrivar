/**
 * Smoke: آخرین آزمون‌های scheduled/ongoing و وجود PDF روی دیسک (v13-15).
 * Usage (داخل pod با volume):
 *   node scripts/smoke-exam-pdfs.mjs
 * Env: DATABASE_URL, UPLOAD_BASE_DIR (پیش‌فرض ./uploads)
 */
import { access } from 'node:fs/promises';
import { join } from 'node:path';
import { PrismaClient } from '@prisma/client';

const base =
  (process.env.UPLOAD_BASE_DIR || './uploads').replace(/\/$/, '') || './uploads';
const prisma = new PrismaClient();

async function exists(fileName, kind) {
  if (!fileName?.trim()) return false;
  const sub = kind === 'answer' ? 'answers' : 'questions';
  const path = join(base, 'exams', sub, fileName.trim());
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

try {
  const rows = await prisma.managedExam.findMany({
    where: { status: { in: ['scheduled', 'ongoing', 'finished'] } },
    orderBy: { updatedAt: 'desc' },
    take: 10,
    select: { id: true, title: true, status: true, questionPdfName: true, answerPdfName: true },
  });

  let allOk = true;
  console.log(`UPLOAD_BASE_DIR=${base}`);
  if (rows.length === 0) {
    console.log('OK no exams to check');
    process.exitCode = 0;
  } else {
    for (const e of rows) {
      const q = await exists(e.questionPdfName, 'question');
      const a = e.answerPdfName ? await exists(e.answerPdfName, 'answer') : true;
      const ok = e.questionPdfName ? q : false;
      const label = ok && a ? 'OK' : 'MISSING';
      if (!ok || !a) allOk = false;
      console.log(
        label,
        e.id.slice(0, 8),
        e.status,
        e.title.slice(0, 40),
        `q=${e.questionPdfName || '—'}`,
        q ? 'q:disk' : 'q:MISSING',
        e.answerPdfName ? (a ? 'a:disk' : 'a:MISSING') : 'a:—',
      );
    }
    process.exitCode = allOk ? 0 : 1;
  }
} catch (err) {
  console.error('FAIL', err instanceof Error ? err.message : err);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}