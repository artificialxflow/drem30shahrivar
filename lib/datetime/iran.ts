import { DateObject } from 'react-multi-date-picker';
import gregorian from 'react-date-object/calendars/gregorian';
import persian from 'react-date-object/calendars/persian';
import type { JalaliDateTimeParts } from '@/lib/datetime/jalali';

export const TEHRAN_OFFSET = '+03:30';

const pad2 = (n: number) => String(n).padStart(2, '0');

/** ساعت دیواری گریگوری در Asia/Tehran برای لحظهٔ UTC */
export function gregorianWallClockInTehran(d: Date): {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
} {
  const fmt = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Tehran',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  const parts = fmt.formatToParts(d);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? '0');
  return {
    year: get('year'),
    month: get('month'),
    day: get('day'),
    hour: get('hour'),
    minute: get('minute'),
  };
}

/** ISO ذخیره‌شده: تاریخ گریگوری + ساعت دیواری تهران در رشته */
export function parseIsoTehranWall(iso: string): {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
} | null {
  if (!iso) return null;
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
  if (!m) return null;
  return {
    year: Number(m[1]),
    month: Number(m[2]),
    day: Number(m[3]),
    hour: Number(m[4]),
    minute: Number(m[5]),
  };
}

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
  const w = gregorianWallClockInTehran(new Date());
  const g = new DateObject({
    calendar: gregorian,
    year: w.year,
    month: w.month,
    day: w.day,
    hour: w.hour,
    minute: w.minute,
    second: 0,
  });
  return dateObjectToIsoTehran(g.convert(persian));
}

export function defaultIsoTehranPlusHours(hours: number): string {
  const base = parseStoredDatetime(defaultIsoTehranNow());
  const shifted = new Date(base.getTime() + hours * 3600 * 1000);
  const w = gregorianWallClockInTehran(shifted);
  const g = new DateObject({
    calendar: gregorian,
    year: w.year,
    month: w.month,
    day: w.day,
    hour: w.hour,
    minute: w.minute,
    second: 0,
  });
  return dateObjectToIsoTehran(g.convert(persian));
}

export function isoTehranToDateObject(iso: string): DateObject | null {
  const wall = parseIsoTehranWall(iso);
  if (!wall) return null;
  const g = new DateObject({
    calendar: gregorian,
    year: wall.year,
    month: wall.month,
    day: wall.day,
    hour: wall.hour,
    minute: wall.minute,
    second: 0,
  });
  return g.convert(persian);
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
