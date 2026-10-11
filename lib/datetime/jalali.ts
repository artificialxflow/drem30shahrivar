import PersianDate from 'persian-date';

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
  const p = new PersianDate();
  p.add(hours, 'hour');
  const parts: JalaliDateTimeParts = {
    year: p.year(),
    month: p.month(),
    day: p.date(),
    hour: p.hour(),
    minute: p.minute(),
  };
  return jalaliPartsToDatetimeLocal(parts);
}

export function defaultDatetimeLocalNow(): string {
  return jalaliPartsToDatetimeLocal(defaultJalaliParts());
}

/** `datetime-local` value (local Gregorian) from form state */
function persianFromParts(parts: JalaliDateTimeParts): PersianDate {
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
