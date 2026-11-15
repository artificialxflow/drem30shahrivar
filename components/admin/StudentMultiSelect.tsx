'use client';

import React, { useMemo } from 'react';
import { Input } from '@/components/UIComponents';

export type StudentOption = { id: string; name: string | null; phone: string; gradeKey?: string | null; major?: string | null };

type Props = {
  students: StudentOption[];
  selected: Set<string>;
  onToggle: (id: string) => void;
  search: string;
  onSearchChange: (v: string) => void;
  majorFilter?: string;
};

export function StudentMultiSelect({
  students,
  selected,
  onToggle,
  search,
  onSearchChange,
  majorFilter,
}: Props) {
  const filtered = useMemo(() => {
    const q = search.trim();
    return students.filter((s) => {
      if (majorFilter && s.major && s.major !== majorFilter) return false;
      if (!q) return true;
      const label = `${s.name || ''} ${s.phone}`;
      return label.includes(q);
    });
  }, [students, search, majorFilter]);

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <Input
          placeholder="جستجوی دانش‌آموز"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
        />
        <span className="text-xs text-primary font-medium whitespace-nowrap">
          {selected.size} انتخاب
        </span>
      </div>
      <div className="max-h-56 overflow-y-auto border border-slate-200 rounded-lg divide-y divide-slate-100">
        {filtered.map((s) => (
          <label
            key={s.id}
            className="flex items-center gap-3 px-3 py-2 cursor-pointer hover:bg-slate-50 text-sm"
          >
            <input
              type="checkbox"
              checked={selected.has(s.id)}
              onChange={() => onToggle(s.id)}
              className="rounded border-slate-300"
            />
            <span className="flex-1 text-slate-800">
              {s.name?.trim() ? s.name : '(بدون نام)'}
              <span className="text-xs text-slate-500 block" dir="ltr">
                {s.phone.replace(/(\d{4})\d+(\d{3})/, '$1…$2')}
                {s.major ? ` · ${s.major}` : ''}
              </span>
            </span>
            <span className="text-[10px] text-slate-400 font-mono" dir="ltr">{s.id.slice(0, 6)}</span>
            <span className="text-xs text-slate-500">{s.gradeKey || '—'}</span>
          </label>
        ))}
        {filtered.length === 0 && (
          <p className="text-center text-slate-500 text-sm py-6">
            {students.length === 0
              ? 'دانش‌آموزی یافت نشد. نقش کاربر را در مدیریت کاربران روی «دانش‌آموز» بگذارید.'
              : 'موردی با این جستجو نیست.'}
          </p>
        )}
      </div>
    </div>
  );
}
