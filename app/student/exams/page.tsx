'use client';

import { useEffect, useMemo, useState, useCallback } from 'react';
import dynamic from 'next/dynamic';
import { Card, Badge, Button } from '@/components/UIComponents';
import { Clock, FileWarning } from 'lucide-react';
import { AnswerKeyGrid } from '@/components/admin/AnswerKeyGrid';
import { AnswerCompareTable } from '@/components/admin/AnswerCompareTable';
import { answersArrayToJson, jsonToAnswersArray } from '@/lib/managedExam/answerKey';
import type { QuestionCompareRow } from '@/lib/managedExam/compareAnswers';
import { formatInTehran } from '@/lib/datetime/tehran';

const ExamPdfViewer = dynamic(() => import('@/components/pdf/ExamPdfViewer'), {
  ssr: false,
  loading: () => <div className="text-xs text-slate-500 p-4">در حال بارگذاری PDF...</div>,
});

type ExamListItem = {
  id: string;
  title: string;
  audience?: string;
  startAt: string;
  endAt: string;
  status: string;
  statusLabel?: string;
  hasSubmitted: boolean;
  score: number | null;
  canTake: boolean;
  answerPdfUrl?: string | null;
  showAnswerAfterEnd?: boolean;
};

export default function StudentExamsPage() {
  const [exams, setExams] = useState<ExamListItem[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [questionCount, setQuestionCount] = useState(0);
  const [answers, setAnswers] = useState<(string | null)[]>([]);
  const [submitScore, setSubmitScore] = useState<number | null>(null);
  const [questionPdfUrl, setQuestionPdfUrl] = useState<string | null>(null);
  const [startError, setStartError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);
  const [workbookExamId, setWorkbookExamId] = useState<string | null>(null);
  const [workbookTitle, setWorkbookTitle] = useState('');
  const [workbookScore, setWorkbookScore] = useState<number | null>(null);
  const [workbookRows, setWorkbookRows] = useState<QuestionCompareRow[] | null>(null);
  const [workbookShowCorrect, setWorkbookShowCorrect] = useState(false);
  const [workbookLoading, setWorkbookLoading] = useState(false);

  const loadExams = useCallback(async () => {
    const d = await fetch('/api/student/exams').then((r) => r.json()).catch(() => ({ exams: [] }));
    setExams(d.exams || []);
  }, []);

  useEffect(() => {
    loadExams();
  }, [loadExams]);

  const startExam = async (id: string) => {
    setStartError(null);
    setStarting(true);
    try {
      const detailRes = await fetch(`/api/student/exams/${id}`);
      const d = await detailRes.json().catch(() => ({}));
      if (!detailRes.ok || !d.exam?.canTake) {
        setStartError(d.error || 'امکان شروع این آزمون در حال حاضر وجود ندارد');
        return;
      }
      const progressRes = await fetch(`/api/student/exams/${id}/progress`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentQuestionIndex: 0, answers: [] }),
      });
      const progressData = await progressRes.json().catch(() => ({}));
      if (!progressRes.ok) {
        setStartError(progressData.error || 'خطا در شروع آزمون؛ دوباره تلاش کنید');
        return;
      }
      const count = Math.max(d.exam.questionCount || 5, 1);
      setActiveId(id);
      setQuestionCount(count);
      setAnswers(Array(count).fill(null));
      setSubmitScore(null);
      setQuestionPdfUrl(d.exam.questionPdfUrl || null);
    } catch {
      setStartError('خطا در اتصال به سرور');
    } finally {
      setStarting(false);
    }
  };

  useEffect(() => {
    if (!activeId) return;
    const postEvent = (kind: string) => {
      fetch(`/api/student/exams/${activeId}/events`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind }),
      }).catch(() => {});
    };
    const onVis = () => {
      postEvent(document.hidden ? 'tab_hidden' : 'visibility_visible');
    };
    const onBlur = () => postEvent('window_blur');
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('blur', onBlur);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('blur', onBlur);
    };
  }, [activeId]);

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

  const answerJson = useMemo(
    () => answersArrayToJson(answers.map((a) => a || '')),
    [answers],
  );

  const openWorkbook = async (examId: string, title: string, score: number | null) => {
    setWorkbookLoading(true);
    setWorkbookExamId(examId);
    setWorkbookTitle(title);
    setWorkbookScore(score);
    try {
      const res = await fetch(`/api/student/exams/${examId}`);
      const d = await res.json().catch(() => ({}));
      if (!res.ok) {
        setWorkbookRows([]);
        return;
      }
      setWorkbookRows(Array.isArray(d.exam?.compare) ? d.exam.compare : []);
      setWorkbookShowCorrect(Boolean(d.exam?.showWorkbookCorrect));
    } finally {
      setWorkbookLoading(false);
    }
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
      setQuestionPdfUrl(null);
      await loadExams();
    }
  };

  const activeTitle = useMemo(
    () => exams.find((e) => e.id === activeId)?.title,
    [exams, activeId],
  );

  return (
    <div className="space-y-8 max-w-7xl mx-auto px-4 w-full">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">آزمون‌های من</h1>
        <p className="text-slate-500 mt-1">لیست آزمون‌های مرکز آزمون</p>
      </div>

      {startError && (
        <Card className="border-amber-200 bg-amber-50 flex items-start gap-3">
          <FileWarning className="text-amber-600 shrink-0 mt-0.5" size={20} />
          <p className="text-sm text-amber-900">{startError}</p>
        </Card>
      )}

      {activeId && (
        <Card className="space-y-4">
          <h3 className="text-lg font-bold text-slate-900">{activeTitle}</h3>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="w-full min-h-[320px] lg:min-h-[480px] border border-slate-200 rounded-lg overflow-hidden bg-slate-50">
              {questionPdfUrl ? (
                <ExamPdfViewer fileUrl={questionPdfUrl} className="min-h-[320px] lg:min-h-[480px]" />
              ) : (
                <p className="text-sm text-slate-600 p-6 text-center">
                  فایل PDF سؤالات برای این آزمون در دسترس نیست؛ از پاسخنامه زیر استفاده کنید.
                </p>
              )}
            </div>
            <div>
              <p className="text-sm text-slate-600 mb-3">
                برای هر سؤال یک گزینه ۱ تا ۴ انتخاب کنید.
              </p>
              <AnswerKeyGrid
                mode="student"
                questionCount={questionCount}
                value={answerJson}
                onChange={(next) =>
                  setAnswers(jsonToAnswersArray(next, questionCount).map((a) => a || null))
                }
              />
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 mt-4">
                <Button onClick={handleSubmit} className="min-h-11">
                  ارسال پاسخ‌ها
                </Button>
                <Button variant="outline" onClick={() => setActiveId(null)} className="min-h-11">
                  انصراف
                </Button>
              </div>
            </div>
          </div>
        </Card>
      )}

      {workbookExamId && (
        <Card className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-lg font-bold text-slate-900">کارنامه — {workbookTitle}</h3>
            {workbookScore != null ? (
              <Badge variant="success">نمره: {workbookScore}%</Badge>
            ) : null}
            <Button variant="outline" size="sm" onClick={() => setWorkbookExamId(null)}>
              بستن
            </Button>
          </div>
          {workbookLoading ? (
            <p className="text-sm text-slate-500">در حال بارگذاری کارنامه…</p>
          ) : (
            <AnswerCompareTable rows={workbookRows ?? []} showCorrect={workbookShowCorrect} />
          )}
          {!workbookShowCorrect && !workbookLoading ? (
            <p className="text-xs text-slate-500">
              گزینه‌های صحیح پس از پایان آزمون و در صورت فعال بودن «نمایش پاسخ‌نامه» نشان داده می‌شود.
            </p>
          ) : null}
        </Card>
      )}

      {submitScore !== null && (
        <Badge variant="success">آخرین نمره ثبت‌شده: {submitScore}%</Badge>
      )}

      <div className="space-y-4">
        {exams.length === 0 ? (
          <Card className="text-center py-8 space-y-2">
            <p className="text-slate-700 font-medium">آزمونی برای شما ثبت نشده یا هنوز فعال نشده.</p>
            <p className="text-slate-500 text-sm max-w-md mx-auto leading-relaxed">
              اگر ادمین شما را برای آزمون انتخاب کرده، از همان شماره موبایل وارد شوید (روی آواتار بالا شماره را ببینید).
              آزمون‌های زمان‌بندی‌شده هم اینجا با برچسب «زمان‌بندی شده» دیده می‌شوند.
            </p>
          </Card>
        ) : (
          exams.map((exam) => (
            <Card key={exam.id}>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex-1">
                  <div className="flex flex-wrap items-center gap-3 mb-2">
                    <h3 className="text-lg font-bold text-slate-900">{exam.title}</h3>
                    <Badge
                      variant={
                        exam.hasSubmitted
                          ? 'success'
                          : exam.status === 'ongoing'
                            ? 'info'
                            : exam.status === 'scheduled'
                              ? 'warning'
                              : 'neutral'
                      }
                    >
                      {exam.hasSubmitted ? 'ارسال شده' : exam.statusLabel || exam.status}
                    </Badge>
                  </div>
                  {exam.audience ? (
                    <p className="text-xs text-slate-500 mb-1">گروه: {exam.audience}</p>
                  ) : null}
                  <div className="flex flex-wrap items-center gap-4 text-sm text-slate-600">
                    <div className="flex items-center gap-1">
                      <Clock size={16} />
                      <span title="Asia/Tehran">{formatInTehran(exam.startAt)}</span>
                    </div>
                    {exam.score != null && (
                      <span className="font-bold text-emerald-600">نمره: {exam.score}%</span>
                    )}
                  </div>
                </div>
                <div className="flex flex-col sm:items-end gap-2">
                  {exam.canTake ? (
                    <Button
                      onClick={() => startExam(exam.id)}
                      disabled={starting}
                      className="min-h-11 w-full sm:w-auto"
                      title={starting ? 'در حال آماده‌سازی…' : undefined}
                    >
                      {exam.hasSubmitted ? 'شرکت مجدد' : 'شروع آزمون'}
                    </Button>
                  ) : exam.hasSubmitted ? (
                    <Button
                      variant="outline"
                      className="min-h-11 w-full sm:w-auto"
                      onClick={() => openWorkbook(exam.id, exam.title, exam.score)}
                    >
                      مشاهده کارنامه
                    </Button>
                  ) : exam.status === 'scheduled' ? (
                    <Button variant="outline" disabled className="min-h-11" title="هنوز شروع نشده">
                      شروع از {formatInTehran(exam.startAt)}
                    </Button>
                  ) : (
                    <Button variant="outline" disabled className="min-h-11" title="خارج از بازه">
                      {exam.status === 'finished' ? 'پایان یافته' : 'خارج از بازه زمانی'}
                    </Button>
                  )}
                  {exam.answerPdfUrl ? (
                    <a
                      href={exam.answerPdfUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-primary font-medium text-center sm:text-right"
                    >
                      پاسخ‌نامه PDF
                    </a>
                  ) : exam.status === 'finished' && exam.showAnswerAfterEnd ? (
                    <p className="text-xs text-slate-500 text-center sm:text-right">
                      پاسخنامه هنوز روی سرور نیست — از ادمین بسته/آزمون PDF پاسخ را تکمیل کنید.
                    </p>
                  ) : exam.status === 'finished' && !exam.showAnswerAfterEnd ? (
                    <p className="text-xs text-slate-500 text-center sm:text-right">
                      نمایش پاسخنامه برای این آزمون غیرفعال است.
                    </p>
                  ) : null}
                </div>
              </div>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
