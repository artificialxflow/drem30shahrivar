/** قرارداد زمان v8: ذخیره UTC/ISO در DB؛ نمایش Asia/Tehran */

export const TEHRAN_TIME_ZONE = 'Asia/Tehran';

export function formatInTehran(isoOrDate: string | Date): string {
  try {
    const d = typeof isoOrDate === 'string' ? new Date(isoOrDate) : isoOrDate;
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleString('fa-IR', { timeZone: TEHRAN_TIME_ZONE });
  } catch {
    return '—';
  }
}

/** مقدار `datetime-local` از فرم جلالی — تفسیر به‌عنوان زمان محلی مرورگر */
export function formatDatetimeLocalAsTehran(datetimeLocal: string): string {
  if (!datetimeLocal) return '—';
  const d = new Date(datetimeLocal);
  if (Number.isNaN(d.getTime())) return '—';
  return `${d.toLocaleString('fa-IR', { timeZone: TEHRAN_TIME_ZONE })} (تهران)`;
}

export function datetimeLocalRangeTehranLabel(start: string, end: string): string {
  if (!start || !end) return '—';
  return `${formatDatetimeLocalAsTehran(start)} تا ${formatDatetimeLocalAsTehran(end)}`;
}

export function isDatetimeLocalEndInPast(end: string): boolean {
  const d = new Date(end);
  return !Number.isNaN(d.getTime()) && d.getTime() < Date.now();
}
