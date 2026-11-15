import type { QuestionPack } from '@prisma/client';
import { normalizePackMajor } from '@/lib/packs/major';

export type PackSeriesRow = {
  id: string;
  title: string;
  questionCount: number;
  durationMinutes: number;
  missingCount: number;
  fileName: string | null;
  originalFileName: string | null;
  answerPdfName: string | null;
  answerOriginalFileName: string | null;
  questionPdfSize?: string | null;
  booklets: number;
  coefficient: number;
};

export type PackGroupRow = {
  key: string;
  major: string;
  grade: string;
  lesson: string;
  bookletNumber: number;
  coefficient: number;
  seriesCount: number;
  missingCount: number;
  series: PackSeriesRow[];
};

function packMajor(p: QuestionPack): string {
  return normalizePackMajor(p.major);
}

export function groupQuestionPacks(packs: QuestionPack[], majorFilter?: string): PackGroupRow[] {
  const filtered = majorFilter
    ? packs.filter((p) => packMajor(p) === majorFilter)
    : packs;
  const map = new Map<string, PackGroupRow>();

  for (const p of filtered) {
    const key = `${p.major}|${p.grade}|${p.lesson}`;
    let group = map.get(key);
    if (!group) {
      group = {
        key,
        major: packMajor(p),
        grade: p.grade,
        lesson: p.lesson,
        bookletNumber: p.booklets,
        coefficient: p.coefficient,
        seriesCount: 0,
        missingCount: 0,
        series: [],
      };
      map.set(key, group);
    }
    group.seriesCount += 1;
    group.missingCount += p.missingCount;
    group.series.push({
      id: p.id,
      title: p.title,
      questionCount: p.questionCount,
      durationMinutes: p.durationMinutes,
      missingCount: p.missingCount,
      fileName: p.fileName,
      originalFileName: p.originalFileName,
      answerPdfName: p.answerPdfName,
      answerOriginalFileName: p.answerOriginalFileName,
      booklets: p.booklets,
      coefficient: p.coefficient,
    });
  }

  return Array.from(map.values()).sort((a, b) =>
    a.grade.localeCompare(b.grade, 'fa') || a.lesson.localeCompare(b.lesson, 'fa'),
  );
}
