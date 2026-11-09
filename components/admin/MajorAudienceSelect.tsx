'use client';

import type { MajorTab } from '@/components/admin/MajorTabs';

const MAJORS: MajorTab[] = ['تجربی', 'ریاضی', 'انسانی'];

type Props = {
  label?: string;
  value: string;
  onChange: (v: string) => void;
  allowCustom?: boolean;
};

const selectClass =
  'w-full h-10 rounded-lg border border-slate-300 px-3 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-primary/30';

export function MajorAudienceSelect({
  label = 'رشته / مخاطب',
  value,
  onChange,
  allowCustom = true,
}: Props) {
  const isPreset = (MAJORS as string[]).includes(value);
  const selectValue = isPreset ? value : allowCustom ? '__custom__' : MAJORS[0];

  return (
    <div className="space-y-1">
      <label className="text-xs text-slate-500">{label}</label>
      <select
        className={selectClass}
        value={selectValue}
        onChange={(e) => {
          const v = e.target.value;
          if (v === '__custom__') onChange('');
          else onChange(v);
        }}
      >
        {MAJORS.map((m) => (
          <option key={m} value={m}>
            {m}
          </option>
        ))}
        {allowCustom ? <option value="__custom__">سفارشی…</option> : null}
      </select>
      {allowCustom && selectValue === '__custom__' ? (
        <input
          className={selectClass}
          placeholder="نام مخاطب"
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : null}
    </div>
  );
}
