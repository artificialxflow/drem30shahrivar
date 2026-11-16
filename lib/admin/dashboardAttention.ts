import PersianDate from 'persian-date';
import { validateExamPacksFromRecords } from '@/lib/managedExam/validateExamPacks';
import { resolveManagedExamStatus } from '@/lib/managedExam/status';

export type AttentionItem = {
  id: string;
  type: 'exam_incomplete' | 'exam_ongoing' | 'class_today' | 'exam_today';
  title: string;
  reason: string;
  href: string;
};

export function persianTodaySlash(): string {
  const p = new PersianDate();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${p.year()}/${pad(p.month())}/${pad(p.date())}`;
}

type ExamRow = {
  id: string;
  title: string;
  status: string;
  startAt: Date;
  endAt: Date;
  incomplete: boolean;
  resolvedStatus: ReturnType<typeof resolveManagedExamStatus>;
};

type ClassRow = {
  id: string;
  name: string;
  date: string;
  status: string;
};

export function buildAttentionItems(exams: ExamRow[], classes: ClassRow[], todayPersian: string): AttentionItem[] {
  const items: AttentionItem[] = [];
  for (const e of exams) {
    if (e.incomplete) {
      items.push({
        id: `incomplete-${e.id}`,
        type: 'exam_incomplete',
        title: e.title,
        reason: 'آزمون ناقص — بسته یا مدت نامعتبر',
        href: `/admin/exams?highlight=${e.id}`,
      });
    }
    if (e.resolvedStatus === 'ongoing') {
      items.push({
        id: `ongoing-${e.id}`,
        type: 'exam_ongoing',
        title: e.title,
        reason: 'آزمون در حال برگزاری',
        href: `/admin/exams?tab=ongoing&highlight=${e.id}`,
      });
    }
    const startDay = new Date(e.startAt);
    if (!Number.isNaN(startDay.getTime()) && e.resolvedStatus === 'scheduled') {
      const p = new PersianDate(startDay);
      const pad = (n: number) => String(n).padStart(2, '0');
      const startSlash = `${p.year()}/${pad(p.month())}/${pad(p.date())}`;
      if (startSlash === todayPersian) {
        items.push({
          id: `today-exam-${e.id}`,
          type: 'exam_today',
          title: e.title,
          reason: 'شروع امروز',
          href: `/admin/exams?highlight=${e.id}`,
        });
      }
    }
  }
  for (const c of classes) {
    if (c.date === todayPersian && (c.status === 'scheduled' || c.status === 'ongoing')) {
      items.push({
        id: `class-${c.id}`,
        type: 'class_today',
        title: c.name,
        reason: c.status === 'ongoing' ? 'کلاس در حال برگزاری' : 'کلاس برنامه‌ریزی‌شده امروز',
        href: `/admin/classes/${c.id}`,
      });
    }
  }
  return items.slice(0, 12);
}

export function examIncompleteFromPacks(
  packRows: { questionCount: number | null; durationMinutes: number | null; durationOverrideMinutes?: number | null }[],
): boolean {
  const validation = validateExamPacksFromRecords(packRows);
  return !validation.ok;
}