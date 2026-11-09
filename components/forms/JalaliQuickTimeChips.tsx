'use client';

import { defaultJalaliParts, jalaliPartsToDatetimeLocal } from '@/lib/datetime/jalali';
import { isoTehranToParts, isoTehranWithHour, jalaliPartsToIsoTehran } from '@/lib/datetime/iran';

const HOURS = [9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23];

type Props = {
  value: string;
  onChange: (datetimeLocal: string) => void;
  label?: string;
};

/** سریع‌تر کردن انتخاب ساعت شروع شبیه emamiac (۰۹–۲۳). */
export function JalaliQuickTimeChips({ value, onChange, label = 'ساعت سریع' }: Props) {
  const parts = value.includes('+') || value.includes('Z') ? isoTehranToParts(value) : null;
  const activeHour = parts?.hour;

  const pick = (hour: number) => {
    if (value.includes('+')) {
      onChange(isoTehranWithHour(value, hour, parts?.minute ?? 0));
      return;
    }
    const base = defaultJalaliParts();
    onChange(jalaliPartsToIsoTehran({ ...base, hour, minute: base.minute || 0 }));
  };

  return (
    <div>
      <p className="text-xs text-slate-500 mb-1.5">{label}</p>
      <div className="flex flex-wrap gap-1.5">
        {HOURS.map((h) => (
          <button
            key={h}
            type="button"
            onClick={() => pick(h)}
            className={`px-2.5 py-1 rounded-lg text-xs border transition-colors ${
              activeHour === h
                ? 'bg-primary text-white border-primary'
                : 'bg-white text-slate-700 border-slate-200 hover:border-primary/40'
            }`}
          >
            {String(h).padStart(2, '0')}:۰۰
          </button>
        ))}
      </div>
    </div>
  );
}
