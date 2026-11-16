'use client';

import Link from 'next/link';
import { AlertCircle, CheckCircle2 } from 'lucide-react';

type Props = {
  studentCount: number;
  packCount: number;
  ready: boolean;
};

export function ExamReadinessBanner({ studentCount, packCount, ready }: Props) {
  return (
    <div
      className={`rounded-lg border px-4 py-3 text-sm flex flex-col sm:flex-row sm:items-center gap-3 ${
        ready ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : 'bg-amber-50 border-amber-200 text-amber-950'
      }`}
    >
      <div className="flex items-start gap-2 flex-1">
        {ready ? <CheckCircle2 size={18} className="shrink-0 mt-0.5" /> : <AlertCircle size={18} className="shrink-0 mt-0.5" />}
        <div>
          <p className="font-medium">پیش‌نیاز ساخت آزمون</p>
          <ul className="text-xs mt-1 space-y-0.5 opacity-90">
            <li>دانش‌آموز با نقش صحیح: {studentCount > 0 ? `${studentCount} نفر` : 'ندارید'}</li>
            <li>بسته سؤال: {packCount > 0 ? `${packCount} بسته` : 'ندارید'}</li>
          </ul>
        </div>
      </div>
      {!ready ? (
        <div className="flex flex-wrap gap-2 text-xs">
          {studentCount === 0 ? (
            <Link href="/admin/users" className="underline font-medium">
              افزودن دانش‌آموز
            </Link>
          ) : null}
          {packCount === 0 ? (
            <Link href="/admin/packs" className="underline font-medium">
              ایجاد بسته سؤال
            </Link>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}