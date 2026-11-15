'use client';

import { defaultJalaliParts, jalaliPartsToDatetimeLocal } from '@/lib/datetime/jalali';
import { isoTehranToParts, isoTehranWithHour, jalaliPartsToIsoTehran } from '@/lib/datetime/iran';

const MORNING = [9, 10, 11, 12];
const AFTERNOON = [13, 14, 15, 16, 17];
const EVENING = [18, 19, 20, 21, 22, 23];

type Props = {
  value: string;
  onChange: (datetimeLocal: string) => void;
  label?: string;
};

function ChipRow({
  title,
  hours,
  activeHour,
  onPick,
}: {
  title: string;
  hours: number[];
  activeHour: number | undefined;
  onPick: (h: number) => void;
}) {
  return (
    <div>
      <p className="text-[10px] text-slate-500 mb-1">{title}</p>
      <div className="flex flex-wrap gap-1.5">
        {hours.map((h) => (
          <button
            key={h}
            type="button"
            onClick={() => onPick(h)}
            className={`px-2.5 py-1 rounded-lg text-xs border transition-colors shrink-0 ${
              activeHour === h
                ? 'bg-primary text-white border-primary shadow-sm'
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

/** سریع‌تر کردن انتخاب ساعت شروع (۰۹–۲۳) با گروه صبح/عصر/شب. */
export function JalaliQuickTimeChips({ value, onChange, label = 'ساعت سریع' }: Props) {
  const parts = value.includes('+') || value.includes('Z') ? isoTehranToParts(value) : null;
  const activeHour = parts?.hour;

  const pick = (hour: number) => {
    if (value.includes('+')) {
      onChange(isoTehranWithHour(value, hour, 0));
      return;
    }
    const base = defaultJalaliParts();
    onChange(jalaliPartsToIsoTehran({ ...base, hour, minute: 0 }));
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3 space-y-2.5 overflow-x-auto">
      <p className="text-xs font-medium text-slate-600">{label}</p>
      <p className="text-[10px] text-slate-500">با انتخاب ساعت، دقیقه روی :۰۰ تنظیم می‌شود.</p>
      <ChipRow title="صبح" hours={MORNING} activeHour={activeHour} onPick={pick} />
      <ChipRow title="بعدازظهر" hours={AFTERNOON} activeHour={activeHour} onPick={pick} />
      <ChipRow title="شب" hours={EVENING} activeHour={activeHour} onPick={pick} />
    </div>
  );
}
