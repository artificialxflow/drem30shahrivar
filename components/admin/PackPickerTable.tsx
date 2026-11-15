'use client';

import React, { useMemo } from 'react';
import { Input } from '@/components/UIComponents';

export type PackPickRow = {
  id: string;
  title: string;
  lesson: string;
  grade: string;
  questionCount: number;
  durationMinutes: number;
};

type Props = {
  packs: PackPickRow[];
  selectedIds: Set<string>;
  durationOverrides: Record<string, number>;
  onToggle: (id: string) => void;
  onDurationChange: (id: string, minutes: number) => void;
  search: string;
  onSearchChange: (v: string) => void;
};

export function PackPickerTable({
  packs,
  selectedIds,
  durationOverrides,
  onToggle,
  onDurationChange,
  search,
  onSearchChange,
}: Props) {
  const filtered = useMemo(() => {
    const q = search.trim();
    if (!q) return packs;
    return packs.filter((p) => `${p.title} ${p.lesson} ${p.grade}`.includes(q));
  }, [packs, search]);

  return (
    <div className="space-y-2">
      <Input placeholder="جستجوی بسته سوال" value={search} onChange={(e) => onSearchChange(e.target.value)} />
      <p className="text-xs text-primary">{selectedIds.size} بسته انتخاب شده</p>
      <div className="max-h-64 overflow-y-auto border border-slate-200 rounded-lg">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 sticky top-0">
            <tr className="text-slate-500 text-xs">
              <th className="p-2 w-8" />
              <th className="p-2 text-right">شناسه</th>
              <th className="p-2 text-right">نام</th>
              <th className="p-2">درس</th>
              <th className="p-2">تعداد</th>
              <th className="p-2">زمان</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((p) => (
              <tr key={p.id} className="border-t border-slate-100">
                <td className="p-2">
                  <input type="checkbox" checked={selectedIds.has(p.id)} onChange={() => onToggle(p.id)} />
                </td>
                <td className="p-2 text-[10px] text-slate-400 font-mono" dir="ltr">{p.id.slice(0, 8)}</td>
                <td className="p-2 font-medium text-slate-800">{p.title}</td>
                <td className="p-2 text-xs">{p.lesson} {p.grade}</td>
                <td className="p-2 text-center">{p.questionCount}</td>
                <td className="p-2">
                  <input
                    type="number"
                    className="w-16 border rounded px-1 py-0.5 text-center"
                    value={durationOverrides[p.id] ?? p.durationMinutes}
                    disabled={!selectedIds.has(p.id)}
                    onChange={(e) => onDurationChange(p.id, Number(e.target.value) || 0)}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
