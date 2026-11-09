/** نمایش زمان برای UI ادمین — همهٔ برچسب‌ها به وقت تهران */

import { formatIsoTehranLabel } from '@/lib/datetime/iran';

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

/** نمایش بازهٔ زمانی ذخیره‌شده (ISO تهران یا datetime-local قدیمی) */
export function formatDatetimeLocalAsTehran(value: string): string {
  if (!value) return '—';
  const d = new Date(value.length === 16 ? `${value}:00+03:30` : value);
  if (Number.isNaN(d.getTime())) return '—';
  return `${d.toLocaleString('fa-IR', { timeZone: TEHRAN_TIME_ZONE })} (تهران)`;
}

export function datetimeLocalRangeTehranLabel(start: string, end: string): string {
  if (!start || !end) return '—';
  if (start.includes('+') || start.includes('Z') || end.includes('+') || end.includes('Z')) {
    return `${formatIsoTehranLabel(start)} — ${formatIsoTehranLabel(end)}`;
  }
  return `${formatDatetimeLocalAsTehran(start)} تا ${formatDatetimeLocalAsTehran(end)}`;
}

export function isDatetimeLocalEndInPast(end: string): boolean {
  if (!end) return false;
  const d = new Date(end.length === 16 ? `${end}:00+03:30` : end);
  return !Number.isNaN(d.getTime()) && d.getTime() < Date.now();
}
