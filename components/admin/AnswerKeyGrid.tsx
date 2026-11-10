'use client';

import React from 'react';

type Props = {
  questionCount: number;
  value: Record<string, number>;
  onChange?: (next: Record<string, number>) => void;
  readOnly?: boolean;
  /** admin = کلید صحیح؛ student = پاسخ‌دهی */
  mode?: 'admin' | 'student';
};

export function AnswerKeyGrid({ questionCount, value, onChange, readOnly, mode = 'admin' }: Props) {
  const isStudent = mode === 'student';
  const count = Math.max(1, questionCount);
  const rows = Array.from({ length: count }, (_, i) => i + 1);

  const pick = (q: number, option: number) => {
    if (readOnly || !onChange) return;
    onChange({ ...value, [String(q)]: option });
  };

  return (
    <div className="rounded-xl border border-sky-100 bg-sky-50/50 p-4 space-y-3">
      <p className="text-sm text-slate-700 font-medium">
        {isStudent ? 'پاسخ‌دهی (گزینه ۱ تا ۴)' : 'انتخاب پاسخ‌های صحیح'}
      </p>
      <p className="text-xs text-slate-500">
        {isStudent
          ? 'برای هر سؤال یک گزینه انتخاب کنید.'
          : 'گزینه صحیح را برای هر سوال انتخاب کنید. گزینه‌های انتخاب‌شده سبز نمایش داده می‌شوند.'}
      </p>
      <div className="space-y-2">
        {rows.map((q) => (
          <div key={q} className="flex items-center gap-2 flex-row-reverse justify-end">
            <span className="text-sm font-bold text-slate-600 w-6 text-center">{q}</span>
            <div className="flex flex-row-reverse gap-2">
              {[4, 3, 2, 1].map((opt) => {
                const selected = value[String(q)] === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    disabled={readOnly}
                    onClick={() => pick(q, opt)}
                    className={`w-9 h-9 rounded-lg border text-sm font-bold transition-colors ${
                      selected
                        ? 'bg-emerald-500 border-emerald-600 text-white'
                        : 'bg-white border-slate-200 text-slate-700 hover:border-primary/40'
                    } ${readOnly ? 'cursor-default' : ''}`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
