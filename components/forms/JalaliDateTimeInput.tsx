'use client';

import { useEffect, useState } from 'react';
import { Input } from '@/components/UIComponents';
import {
  datetimeLocalToJalaliParts,
  defaultJalaliParts,
  formatJalaliDateTime,
  jalaliPartsToDatetimeLocal,
  type JalaliDateTimeParts,
} from '@/lib/datetime/jalali';

type Props = {
  label: string;
  value: string;
  onChange: (datetimeLocal: string) => void;
};

export function JalaliDateTimeInput({ label, value, onChange }: Props) {
  const [parts, setParts] = useState<JalaliDateTimeParts>(() =>
    datetimeLocalToJalaliParts(value) ?? defaultJalaliParts(),
  );

  useEffect(() => {
    const parsed = datetimeLocalToJalaliParts(value);
    if (parsed) setParts(parsed);
  }, [value]);

  const emit = (next: JalaliDateTimeParts) => {
    setParts(next);
    onChange(jalaliPartsToDatetimeLocal(next));
  };

  const field = (key: keyof JalaliDateTimeParts, placeholder: string, max: number) => (
    <Input
      type="number"
      min={1}
      max={max}
      placeholder={placeholder}
      value={parts[key]}
      onChange={(e) => {
        const n = Number(e.target.value);
        if (!Number.isFinite(n)) return;
        emit({ ...parts, [key]: n });
      }}
      className="text-center"
    />
  );

  return (
    <div>
      <label className="text-xs text-slate-500">{label}</label>
      <p className="text-[10px] text-slate-400 mt-0.5">تقویم شمسی؛ ذخیره UTC؛ نمایش رسمی به وقت تهران</p>
      <div className="grid grid-cols-5 gap-1.5 mt-0.5">
        {field('year', 'سال', 1500)}
        {field('month', 'ماه', 12)}
        {field('day', 'روز', 31)}
        {field('hour', 'ساعت', 23)}
        {field('minute', 'دقیقه', 59)}
      </div>
      {value ? (
        <p className="text-[11px] text-slate-500 mt-1" dir="rtl">
          {formatJalaliDateTime(value)}
        </p>
      ) : null}
    </div>
  );
}
