'use client';

import React, { useState } from 'react';
import { ChevronDown, ChevronUp, GraduationCap, BookOpen } from 'lucide-react';
import { Badge } from '@/components/UIComponents';
import type { PackGroupRow } from '@/lib/packs/groupPacks';

type Props = {
  group: PackGroupRow;
  onEditSeries?: (id: string) => void;
};

export function ExpandableLessonRow({ group, onEditSeries }: Props) {
  const [open, setOpen] = useState(false);

  return (
    <div className="border border-slate-100 rounded-xl bg-white overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="w-full flex flex-wrap items-center gap-3 p-4 text-right hover:bg-slate-50/80"
      >
        <span className="text-slate-400">{open ? <ChevronUp size={18} /> : <ChevronDown size={18} />}</span>
        <span className="flex items-center gap-1 text-sm text-slate-600">
          <GraduationCap size={16} /> {group.grade}
        </span>
        <span className="flex items-center gap-1 text-sm font-medium text-slate-800">
          <BookOpen size={16} /> {group.lesson}
        </span>
        <Badge variant="neutral">{group.major}</Badge>
        <span className="text-sm text-slate-500">{group.seriesCount} بسته</span>
        {group.missingCount > 0 && (
          <Badge variant="warning">{group.missingCount} ناقص</Badge>
        )}
        <span className="text-xs text-slate-500 mr-auto">دفترچه: {group.bookletNumber}</span>
        <span className="text-xs text-slate-500">ضریب: {group.coefficient}</span>
      </button>
      {open && (
        <div className="border-t border-slate-100 px-4 pb-4">
          <table className="w-full text-sm mt-3">
            <thead>
              <tr className="text-slate-500 text-xs border-b">
                <th className="py-2 text-right">نام بسته</th>
                <th className="py-2">سوالات</th>
                <th className="py-2">زمان</th>
                <th className="py-2">PDF</th>
                <th className="py-2 w-12" />
              </tr>
            </thead>
            <tbody>
              {group.series.map((s) => (
                <tr key={s.id} className="border-b border-slate-50 last:border-0">
                  <td className="py-2 font-medium text-slate-800">{s.title}</td>
                  <td className="py-2 text-center">{s.questionCount || '—'}</td>
                  <td className="py-2 text-center">{s.durationMinutes} دقیقه</td>
                  <td className="py-2 text-primary text-xs">
                    {s.originalFileName || s.fileName || '—'}
                    {s.questionPdfSize ? (
                      <span className="text-slate-400 block">{s.questionPdfSize}</span>
                    ) : null}
                  </td>
                  <td className="py-2">
                    {onEditSeries ? (
                      <button type="button" className="text-primary text-xs" onClick={() => onEditSeries(s.id)}>
                        ویرایش
                      </button>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
