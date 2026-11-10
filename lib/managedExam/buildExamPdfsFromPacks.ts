import { join } from 'path';
import { readFile, writeFile, mkdir } from 'fs/promises';
import { PDFDocument } from 'pdf-lib';
import { getUploadBaseDir } from '@/lib/upload/baseDir';

type PackPdfRef = {
  id: string;
  title: string;
  fileName?: string | null;
  answerPdfName?: string | null;
};

export type BuildExamPdfsResult = {
  questionPdfName: string | null;
  answerPdfName: string | null;
  questionOriginalLabel: string | null;
  answerOriginalLabel: string | null;
  warnings: string[];
};

async function mergePdfFiles(
  baseDir: string,
  subDir: 'packs',
  fileNames: string[],
  outDir: 'questions' | 'answers',
  outPrefix: string,
): Promise<{ fileName: string; label: string } | null> {
  if (fileNames.length === 0) return null;

  const merged = await PDFDocument.create();
  for (const name of fileNames) {
    const path = join(baseDir, subDir, name);
    const bytes = await readFile(path);
    const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
    const pages = await merged.copyPages(doc, doc.getPageIndices());
    pages.forEach((p) => merged.addPage(p));
  }

  const outBytes = await Uint8Array.from(await merged.save());
  const safeOut = `${outPrefix}-${Date.now()}-merged.pdf`;
  const destDir = join(baseDir, 'exams', outDir);
  await mkdir(destDir, { recursive: true });
  await writeFile(join(destDir, safeOut), outBytes);

  return {
    fileName: safeOut,
    label: fileNames.length === 1 ? fileNames[0] : `${fileNames.length} بسته ادغام‌شده`,
  };
}

/**
 * از PDF بسته‌ها در packs/ یک فایل سوال (و در صورت کامل بودن همه بسته‌ها، پاسخ) در exams/ می‌سازد.
 */
export async function buildExamPdfsFromPacks(
  examId: string,
  orderedPacks: PackPdfRef[],
): Promise<BuildExamPdfsResult> {
  const baseDir = getUploadBaseDir();
  const warnings: string[] = [];
  if (!baseDir) {
    return {
      questionPdfName: null,
      answerPdfName: null,
      questionOriginalLabel: null,
      answerOriginalLabel: null,
      warnings: ['UPLOAD_BASE_DIR تنظیم نشده'],
    };
  }

  const questionFiles: string[] = [];
  for (const p of orderedPacks) {
    if (!p.fileName) {
      warnings.push(`بسته «${p.title}» فاقد PDF سوال است`);
      continue;
    }
    questionFiles.push(p.fileName);
  }

  let questionPdfName: string | null = null;
  let questionOriginalLabel: string | null = null;
  if (questionFiles.length > 0) {
    try {
      const built = await mergePdfFiles(baseDir, 'packs', questionFiles, 'questions', `exam-${examId}-q`);
      if (built) {
        questionPdfName = built.fileName;
        questionOriginalLabel = built.label;
      }
    } catch (err) {
      warnings.push(
        `ادغام PDF سوال ناموفق: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  }

  const allHaveAnswer = orderedPacks.length > 0 && orderedPacks.every((p) => Boolean(p.answerPdfName));
  let answerPdfName: string | null = null;
  let answerOriginalLabel: string | null = null;
  if (allHaveAnswer) {
    const answerFiles = orderedPacks.map((p) => p.answerPdfName as string);
    try {
      const built = await mergePdfFiles(baseDir, 'packs', answerFiles, 'answers', `exam-${examId}-a`);
      if (built) {
        answerPdfName = built.fileName;
        answerOriginalLabel = built.label;
      }
    } catch (err) {
      warnings.push(
        `ادغام PDF پاسخ ناموفق: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  } else if (orderedPacks.some((p) => p.answerPdfName)) {
    warnings.push('برای merge پاسخنامه، همهٔ بسته‌ها باید PDF پاسخ داشته باشند');
  }

  return {
    questionPdfName,
    answerPdfName,
    questionOriginalLabel,
    answerOriginalLabel,
    warnings,
  };
}
