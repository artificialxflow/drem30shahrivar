'use client';

import { useEffect, useMemo, useState, useCallback } from 'react';
import { Card, Badge, Button } from '@/components/UIComponents';
import { Clock } from 'lucide-react';

type ExamListItem = {
  id: string;
  title: string;
  startAt: string;
  endAt: string;
  status: string;
  hasSubmitted: boolean;
  score: number | null;
  canTake: boolean;
  answerPdfUrl?: string | null;
};

export default function StudentExamsPage() {
  const [exams, setExams] = useState<ExamListItem[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [questionCount, setQuestionCount] = useState(0);
  const [answers, setAnswers] = useState<(string | null)[]>([]);
  const [submitScore, setSubmitScore] = useState<number | null>(null);
  const [questionPdfUrl, setQuestionPdfUrl] = useState<string | null>(null);

  const loadExams = useCallback(async () => {
    const d = await fetch('/api/student/exams').then((r) => r.json()).catch(() => ({ exams: [] }));
    setExams(d.exams || []);
  }, []);

  useEffect(() => {
    loadExams();
  }, [loadExams]);

  const startExam = async (id: string) => {
    const d = await fetch(`/api/student/exams/${id}`).then((r) => r.json());
    if (!d.exam?.canTake) return;
    const count = Math.max(d.exam.questionCount || 5, 1);
    setActiveId(id);
    setQuestionCount(count);
    setAnswers(Array(count).fill(null));
    setSubmitScore(null);
    setQuestionPdfUrl(d.exam.questionPdfUrl || null);
    await fetch(`/api/student/exams/${id}/progress`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ currentQuestionIndex: 0, answers: [] }),
    });
  };

  useEffect(() => {
    if (!activeId) return;
    const tick = () => {
      const idx = answers.findIndex((a) => a == null);
      const current = idx === -1 ? answers.length - 1 : idx;
      fetch(`/api/student/exams/${activeId}/progress`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentQuestionIndex: current,
          answers: answers.map((a) => a || ''),
        }),
      }).catch(() => {});
    };
    tick();
    const t = setInterval(tick, 15000);
    return () => clearInterval(t);
  }, [activeId, answers]);

  const handleSelect = (qIndex: number, value: string) => {
    const next = [...answers];
    next[qIndex] = value;
    setAnswers(next);
  };

  const handleSubmit = async () => {
    if (!activeId) return;
    const res = await fetch(`/api/student/exams/${activeId}/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ answers: answers.map((a) => a || '') }),
    });
    const data = await res.json();
    if (res.ok && data.result) {
      setSubmitScore(data.result.score ?? null);
      setActiveId(null);
      await loadExams();
    }
  };

  const activeTitle = useMemo(
    () => exams.find((e) => e.id === activeId)?.title,
    [exams, activeId],
  );

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">آزمون‌های من</h1>
        <p className="text-slate-500 mt-1">لیست آزمون‌های مرکز آزمون</p>
      </div>

      {activeId && (
        <Card>
          <h3 className="text-lg font-bold text-slate-900 mb-4">{activeTitle}</h3>
          {questionPdfUrl && (
            <a
              href={questionPdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm text-primary font-medium mb-4 inline-block"
            >
              باز کردن PDF سوالات
            </a>
          )}
          <div className="space-y-3">
            {Array.from({ length: questionCount }).map((_, idx) => (
              <div key={idx} className="p-3 rounded-lg border border-slate-200 bg-slate-50">
                <p className="text-sm font-medium text-slate-800 mb-2">سؤال {idx + 1}</p>
                <div className="flex flex-wrap gap-3">
                  {[1, 2, 3, 4].map((opt) => (
                    <label key={opt} className="flex items-center gap-2 text-sm text-slate-700">
                      <input
                        type="radio"
                        name={`q-${idx}`}
                        value={String(opt)}
                        className="h-4 w-4 text-primary"
                        onChange={() => handleSelect(idx, String(opt))}
                        checked={answers[idx] === String(opt)}
                      />
                      <span>گزینه {opt}</span>
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div className="flex items-center gap-3 mt-4">
            <Button onClick={handleSubmit}>ارسال پاسخ‌ها</Button>
            <Button variant="outline" onClick={() => setActiveId(null)}>انصراف</Button>
          </div>
        </Card>
      )}

      {submitScore !== null && (
        <Badge variant="success">آخرین نمره ثبت‌شده: {submitScore}%</Badge>
      )}

      <div className="space-y-4">
        {exams.length === 0 ? (
          <Card><p className="text-slate-500 text-sm text-center py-6">آزمونی برای نمایش نیست.</p></Card>
        ) : (
          exams.map((exam) => (
            <Card key={exam.id}>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="text-lg font-bold text-slate-900">{exam.title}</h3>
                    <Badge variant={exam.hasSubmitted ? 'success' : exam.status === 'ongoing' ? 'info' : 'neutral'}>
                      {exam.hasSubmitted ? 'ارسال شده' : exam.status}
                    </Badge>
                  </div>
                  <div className="flex flex-wrap items-center gap-4 text-sm text-slate-600">
                    <div className="flex items-center gap-1">
                      <Clock size={16} />
                      <span>{new Date(exam.startAt).toLocaleString('fa-IR')}</span>
                    </div>
                    {exam.score != null && (
                      <span className="font-bold text-emerald-600">نمره: {exam.score}%</span>
                    )}
                  </div>
                </div>
                <div className="flex flex-col sm:items-end gap-2">
                  {exam.canTake ? (
                    <Button onClick={() => startExam(exam.id)}>
                      {exam.hasSubmitted ? 'شرکت مجدد' : 'شروع آزمون'}
                    </Button>
                  ) : exam.hasSubmitted ? (
                    <Button variant="outline" disabled>کارنامه ثبت شد</Button>
                  ) : (
                    <Button variant="outline" disabled>خارج از بازه زمانی</Button>
                  )}
                  {exam.answerPdfUrl && (
                    <a
                      href={exam.answerPdfUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-primary font-medium"
                    >
                      پاسخ‌نامه PDF
                    </a>
                  )}
                </div>
              </div>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
