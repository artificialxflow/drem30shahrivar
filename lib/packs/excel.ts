import * as XLSX from 'xlsx';
import type { GradeOption, SubjectOption } from '@/lib/packs/curriculumLookup';

export const PACK_IMPORT_HEADERS = [
  'پایه',
  'درس',
  'عنوان بسته',
  'رشته',
  'تعداد بسته',
  'دفترچه',
  'ضریب',
  'تعداد سوال',
  'زمان (دقیقه)',
] as const;

export type PackImportRow = {
  grade: string;
  lesson: string;
  title: string;
  major: string;
  packages: number;
  booklets: number;
  coefficient: number;
  questionCount: number;
  durationMinutes: number;
};

export function buildPackImportTemplate(
  grades: GradeOption[],
  subjectsByGradeTitle: Record<string, SubjectOption[]>,
): Buffer {
  const wb = XLSX.utils.book_new();

  const dataSheet: (string | number)[][] = [
    [...PACK_IMPORT_HEADERS],
    ['یازدهم', 'زمین‌شناسی', 'نمونه — این سطر را حذف کنید', 'تجربی', 1, 1, 1, 10, 15],
  ];
  const wsData = XLSX.utils.aoa_to_sheet(dataSheet);
  wsData['!cols'] = [
    { wch: 14 },
    { wch: 18 },
    { wch: 28 },
    { wch: 10 },
    { wch: 12 },
    { wch: 10 },
    { wch: 8 },
    { wch: 10 },
    { wch: 12 },
  ];
  XLSX.utils.book_append_sheet(wb, wsData, 'بسته‌ها');

  const refRows: string[][] = [['پایه', 'درس']];
  for (const g of grades) {
    const subjects = subjectsByGradeTitle[g.title] || [];
    if (subjects.length === 0) {
      refRows.push([g.title, '']);
    } else {
      for (const s of subjects) {
        refRows.push([g.title, s.title]);
      }
    }
  }
  const wsRef = XLSX.utils.aoa_to_sheet(refRows);
  wsRef['!cols'] = [{ wch: 16 }, { wch: 22 }];
  XLSX.utils.book_append_sheet(wb, wsRef, 'لیست پایه و درس');

  return Buffer.from(XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }));
}

function cellString(v: unknown): string {
  if (v == null) return '';
  return String(v).trim();
}

function cellNumber(v: unknown, fallback: number): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

export function parsePackImportWorkbook(buffer: Buffer): PackImportRow[] {
  const wb = XLSX.read(buffer, { type: 'buffer' });
  const sheetName = wb.SheetNames.find((n) => n === 'بسته‌ها') || wb.SheetNames[0];
  const sheet = wb.Sheets[sheetName];
  if (!sheet) return [];

  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });
  const out: PackImportRow[] = [];

  for (const row of rows) {
    const grade = cellString(row['پایه'] ?? row.grade);
    const lesson = cellString(row['درس'] ?? row.lesson);
    const title = cellString(row['عنوان بسته'] ?? row.title);
    if (!grade && !lesson && !title) continue;
    if (title.includes('نمونه') && title.includes('حذف')) continue;

    const major = cellString(row['رشته'] ?? row.major) || 'تجربی';
    const packages = cellNumber(row['تعداد بسته'] ?? row.packages, 1);
    const booklets = cellNumber(row['دفترچه'] ?? row.booklets, 1);
    const coefficient = cellNumber(row['ضریب'] ?? row.coefficient, 1);
    const questionCount = cellNumber(row['تعداد سوال'] ?? row.questionCount, 0);
    const durationMinutes = cellNumber(row['زمان (دقیقه)'] ?? row.durationMinutes, 15);

    out.push({
      grade,
      lesson,
      title: title || `${lesson} ${grade}`.trim(),
      major,
      packages,
      booklets,
      coefficient,
      questionCount,
      durationMinutes,
    });
  }

  return out;
}
