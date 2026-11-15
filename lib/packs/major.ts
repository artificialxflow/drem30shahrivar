export const PACK_MAJORS = ['تجربی', 'ریاضی', 'انسانی'] as const;
export type PackMajor = (typeof PACK_MAJORS)[number];

export function normalizePackMajor(raw: string | null | undefined): PackMajor {
  const m = (raw || '').trim();
  if (m === 'ریاضی' || m === 'انسانی' || m === 'تجربی') return m;
  return 'تجربی';
}

export function isPackMajor(value: string): value is PackMajor {
  return PACK_MAJORS.includes(value as PackMajor);
}

export function assertValidPackMajor(raw: unknown): PackMajor | null {
  const m = String(raw ?? '').trim();
  return isPackMajor(m) ? m : null;
}

/** نگاشت خشن برای backfill ops — فقط وقتی عنوان/درس صریحاً رشته را نشان می‌دهد. */
export function inferPackMajorFromLabels(grade: string, lesson: string, title: string): PackMajor | null {
  const blob = `${grade} ${lesson} ${title}`;
  if (/ریاضی|حساب|هندسه|گسسته/i.test(blob)) return 'ریاضی';
  if (/انسانی|ادبیات|عربی|دینی|فلسفه|اقتصاد/i.test(blob)) return 'انسانی';
  if (/زیست|شیمی|فیزیک|تجربی/i.test(blob)) return 'تجربی';
  return null;
}