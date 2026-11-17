'use client';

import type { QuestionCompareRow } from '@/lib/managedExam/compareAnswers';

type Props = {
  rows: QuestionCompareRow[];
  /** نمایش گزینهٔ صحیح (ادمین یا پس از پایان با showAnswer) */
  showCorrect?: boolean;
};

export function AnswerCompareTable({ rows, showCorrect = true }: Props) {
  if (rows.length === 0) {
    return <p className="text-xs text-slate-500 py-2">دادهٔ پاسخ برای مقایسه نیست.</p>;
  }
  return (
    <div className="overflow-x-auto rounded-lg border border-slate-200">
      <table className="w-full text-xs text-right">
        <thead className="bg-slate-50 text-slate-600">
          <tr>
            <th className="px-2 py-1.5 font-medium">سؤال</th>
            <th className="px-2 py-1.5 font-medium">پاسخ شما</th>
            {showCorrect ? <th className="px-2 py-1.5 font-medium">گزینه صحیح</th> : null}
            <th className="px-2 py-1.5 font-medium">وضعیت</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr
              key={r.questionNumber}
              className={
                r.isCorrect === true
                  ? 'bg-emerald-50/80'
                  : r.isCorrect === false
                    ? 'bg-rose-50/80'
                    : ''
              }
            >
              <td className="px-2 py-1.5 border-t border-slate-100 font-bold">{r.questionNumber}</td>
              <td className="px-2 py-1.5 border-t border-slate-100" dir="ltr">
                {r.studentOption ?? '—'}
              </td>
              {showCorrect ? (
                <td className="px-2 py-1.5 border-t border-slate-100" dir="ltr">
                  {r.correctOption ?? '—'}
                </td>
              ) : null}
              <td className="px-2 py-1.5 border-t border-slate-100">
                {r.isCorrect === true ? (
                  <span className="text-emerald-700">درست</span>
                ) : r.isCorrect === false ? (
                  <span className="text-rose-700">غلط</span>
                ) : (
                  <span className="text-slate-500">—</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}