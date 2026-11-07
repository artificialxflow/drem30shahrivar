'use client';

import React from 'react';

const MAJORS = ['تجربی', 'ریاضی', 'انسانی'] as const;
export type MajorTab = (typeof MAJORS)[number];

type Props = {
  value: MajorTab;
  onChange: (m: MajorTab) => void;
};

export function MajorTabs({ value, onChange }: Props) {
  return (
    <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 gap-1">
      {MAJORS.map((m) => (
        <button
          key={m}
          type="button"
          onClick={() => onChange(m)}
          className={`px-4 py-2 text-sm rounded-lg transition-colors ${
            value === m ? 'bg-primary text-white font-medium' : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          {m}
        </button>
      ))}
    </div>
  );
}
