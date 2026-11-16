import PersianDate from 'persian-date';
import { defaultIsoTehranNow, defaultIsoTehranPlusHours } from '@/lib/datetime/iran';

export type JalaliDateTimeParts = {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
};

export function defaultJalaliParts(): JalaliDateTimeParts {
  const p = new PersianDate();
  return {
    year: p.year(),
    month: p.month(),
    day: p.date(),
    hour: p.hour(),
    minute: p.minute(),
  };
}

export function defaultDatetimeLocalPlusHours(hours: number): string {
  return defaultIsoTehranPlusHours(hours);
}

export function defaultDatetimeLocalNow(): string {
  return defaultIsoTehranNow();
}

export function jalaliAt(year: number, month: number, day: number): PersianDate {
  return persianFromParts({ year, month, day, hour: 0, minute: 0 });
}

/** تعداد روزهای ماه شمسی */
export function jalaliDaysInMonth(year: number, month: number): number {
  const start = jalaliAt(year, month, 1);
  const next =
    month >= 12 ? jalaliAt(year + 1, 1, 1) : jalaliAt(year, month + 1, 1);
  const ms = next.toDate().getTime() - start.toDate().getTime();
  return Math.max(28, Math.round(ms / 86400000));
}

export function shiftJalaliMonth(year: number, month: number, delta: number): { year: number; month: number } {
  let y = year;
  let m = month + delta;
  while (m < 1) {
    m += 12;
    y -= 1;
  }
  while (m > 12) {
    m -= 12;
    y += 1;
  }
  return { year: y, month: m };
}

export function jalaliMonthTitle(year: number, month: number): string {
  return jalaliAt(year, month, 1).format('MMMM YYYY');
}

/** `datetime-local` value (local Gregorian) from form state */
export function persianFromParts(parts: JalaliDateTimeParts): PersianDate {
  const pd = new PersianDate() as PersianDate & {
    year(n: number): PersianDate;
    month(n: number): PersianDate;
    date(n: number): PersianDate;
    hour(n: number): PersianDate;
    minute(n: number): PersianDate;
    second(n: number): PersianDate;
  };
  pd.year(parts.year);
  pd.month(parts.month);
  pd.date(parts.day);
  pd.hour(parts.hour);
  pd.minute(parts.minute);
  pd.second(0);
  return pd;
}

export function jalaliPartsToDatetimeLocal(parts: JalaliDateTimeParts): string {
  const dt = persianFromParts(parts).toDate();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}T${pad(dt.getHours())}:${pad(dt.getMinutes())}`;
}

export function datetimeLocalToJalaliParts(value: string): JalaliDateTimeParts | null {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  const p = new PersianDate(d);
  return {
    year: p.year(),
    month: p.month(),
    day: p.date(),
    hour: p.hour(),
    minute: p.minute(),
  };
}

export function formatJalaliDateTime(value: string): string {
  const parts = datetimeLocalToJalaliParts(value);
  if (!parts) return '—';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${parts.year}/${pad(parts.month)}/${pad(parts.day)} ${pad(parts.hour)}:${pad(parts.minute)}`;
}
