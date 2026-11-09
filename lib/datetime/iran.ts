import { DateObject } from 'react-multi-date-picker';
import gregorian from 'react-date-object/calendars/gregorian';
import persian from 'react-date-object/calendars/persian';
import type { JalaliDateTimeParts } from '@/lib/datetime/jalali';

export const TEHRAN_OFFSET = '+03:30';

const pad2 = (n: number) => String(n).padStart(2, '0');

/** لحظهٔ انتخاب‌شده توسط کاربر به‌عنوان ساعت دیواری تهران → ISO با offset */
export function dateObjectToIsoTehran(obj: DateObject): string {
  const g = obj.convert(gregorian);
  return `${g.year}-${pad2(g.month.number)}-${pad2(g.day)}T${pad2(g.hour)}:${pad2(g.minute)}:00${TEHRAN_OFFSET}`;
}

export function jalaliPartsToIsoTehran(parts: JalaliDateTimeParts): string {
  const d = new DateObject({
    calendar: persian,
    year: parts.year,
    month: parts.month,
    day: parts.day,
    hour: parts.hour,
    minute: parts.minute,
    second: 0,
  });
  return dateObjectToIsoTehran(d);
}

export function defaultIsoTehranNow(): string {
  const now = new DateObject({ calendar: persian });
  return dateObjectToIsoTehran(now);
}

export function defaultIsoTehranPlusHours(hours: number): string {
  const d = new DateObject({ calendar: persian });
  d.add(hours, 'hours');
  return dateObjectToIsoTehran(d);
}

export function isoTehranToDateObject(iso: string): DateObject | null {
  if (!iso) return null;
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return null;
  return new DateObject({ date: parsed, calendar: persian });
}

export function isoTehranToParts(iso: string): JalaliDateTimeParts | null {
  const obj = isoTehranToDateObject(iso);
  if (!obj) return null;
  return {
    year: obj.year,
    month: obj.month.number,
    day: obj.day,
    hour: obj.hour,
    minute: obj.minute,
  };
}

export function formatIsoTehranLabel(iso: string): string {
  const obj = isoTehranToDateObject(iso);
  if (!obj) return '—';
  return `${obj.year}/${pad2(obj.month.number)}/${pad2(obj.day)} ${pad2(obj.hour)}:${pad2(obj.minute)}`;
}

export function isoTehranWithHour(iso: string, hour: number, minute = 0): string {
  const parts = isoTehranToParts(iso) ?? {
    year: new DateObject({ calendar: persian }).year,
    month: new DateObject({ calendar: persian }).month.number,
    day: new DateObject({ calendar: persian }).day,
    hour: 9,
    minute: 0,
  };
  return jalaliPartsToIsoTehran({ ...parts, hour, minute });
}

/** سازگاری با API که قبلاً datetime-local می‌گرفت */
export function parseStoredDatetime(value: string): Date {
  if (!value) return new Date(NaN);
  if (value.includes('T') && !value.includes('+') && value.length === 16) {
    return new Date(`${value}:00${TEHRAN_OFFSET}`);
  }
  return new Date(value);
}
