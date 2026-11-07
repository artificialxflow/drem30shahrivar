'use client';

import React from 'react';

export type AssignmentCounts = {
  overdue: number;
  done: number;
  inProgress: number;
  pending: number;
};

const COLORS = {
  overdue: 'bg-red-500 text-white',
  done: 'bg-indigo-700 text-white',
  inProgress: 'bg-amber-400 text-slate-900',
  pending: 'bg-sky-300 text-slate-900',
};

export function AssignmentStatusBadges({ counts }: { counts: AssignmentCounts }) {
  const items: { key: keyof AssignmentCounts; label: string }[] = [
    { key: 'overdue', label: 'عقب' },
    { key: 'done', label: 'انجام' },
    { key: 'inProgress', label: 'جاری' },
    { key: 'pending', label: 'منتظر' },
  ];
  return (
    <div className="flex gap-1.5 flex-row-reverse justify-end">
      {items.map(({ key }) => (
        <span
          key={key}
          className={`min-w-[2rem] h-8 px-2 rounded-full text-xs font-bold inline-flex items-center justify-center ${COLORS[key]}`}
          title={key}
        >
          {counts[key]}
        </span>
      ))}
    </div>
  );
}
