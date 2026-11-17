import { access } from 'fs/promises';
import { join } from 'path';
import { getUploadBaseDir } from '@/lib/upload/baseDir';

export type ExamPdfKind = 'question' | 'answer';

export function examPdfPath(fileName: string, kind: ExamPdfKind): string | null {
  const base = getUploadBaseDir();
  if (!base || !fileName || fileName.includes('..') || fileName.includes('/')) return null;
  const sub = kind === 'answer' ? 'answers' : 'questions';
  return join(base, 'exams', sub, fileName);
}

export async function examPdfExists(fileName: string | null | undefined, kind: ExamPdfKind): Promise<boolean> {
  if (!fileName?.trim()) return false;
  const path = examPdfPath(fileName.trim(), kind);
  if (!path) return false;
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

export async function validateExamPdfsOnDisk(
  questionPdfName: string | null | undefined,
  answerPdfName?: string | null | undefined,
): Promise<{ ok: boolean; missing: string[] }> {
  const missing: string[] = [];
  if (questionPdfName && !(await examPdfExists(questionPdfName, 'question'))) {
    missing.push('فایل PDF سوالات روی دیسک نیست');
  }
  if (answerPdfName && !(await examPdfExists(answerPdfName, 'answer'))) {
    missing.push('فایل PDF پاسخ‌نامه روی دیسک نیست');
  }
  return { ok: missing.length === 0, missing };
}

export function packPdfPath(fileName: string): string | null {
  const base = getUploadBaseDir();
  if (!base || !fileName || fileName.includes('..') || fileName.includes('/')) return null;
  return join(base, 'packs', fileName);
}