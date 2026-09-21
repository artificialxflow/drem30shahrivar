 'use client';

import { useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { Card, Badge, Button, Input } from '@/components/UIComponents';
import { Clock, Timer, Hourglass, Pause, Play } from 'lucide-react';

const PdfViewer = dynamic(() => import('@/components/pdf/ExamPdfViewer'), {
  ssr: false,
  loading: () => <div className="text-xs text-slate-500">در حال بارگذاری PDF...</div>,
});

export default function StudentExamsPage() {
  const answerKey = useMemo(() => ['A', 'B', 'C', 'D', 'B'], []);
  const [answers, setAnswers] = useState<(string | null)[]>(Array(5).fill(null));
  const [score, setScore] = useState<number | null>(null);

  // Timer state
  const [secondsLeft, setSecondsLeft] = useState(25 * 60); // 25 min sample
  const [isRunning, setIsRunning] = useState(true);
  const [autoSaveStatus, setAutoSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [autoSubmit, setAutoSubmit] = useState(false);

  useEffect(() => {
    if (!isRunning) return;
    const id = setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, [isRunning]);

  useEffect(() => {
    const autoSaveId = setInterval(() => {
      setAutoSaveStatus('saving');
      // Placeholder for API save
      setTimeout(() => setAutoSaveStatus('saved'), 400);
    }, 30_000); // every 30s
    return () => clearInterval(autoSaveId);
  }, []);

  const handleSubmit = (isAuto = false) => {
    let correct = 0;
    answers.forEach((ans, idx) => {
      if (ans && ans === answerKey[idx]) correct += 1;
    });
    const computed = Math.round((correct / answerKey.length) * 100);
    setScore(computed);
    if (isAuto) {
      alert('زمان آزمون پایان یافت و پاسخ‌ها به‌صورت خودکار ارسال شد.');
    }
  };

  useEffect(() => {
    if (secondsLeft === 0 && !autoSubmit) {
      setAutoSubmit(true);
      setIsRunning(false);
      handleSubmit(true);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps -- handleSubmit intentionally excluded to avoid loop
  }, [secondsLeft, autoSubmit]);

  const formattedTime = useMemo(() => {
    const m = Math.floor(secondsLeft / 60).toString().padStart(2, '0');
    const s = (secondsLeft % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  }, [secondsLeft]);

  const handleSelect = (qIndex: number, value: string) => {
    const next = [...answers];
    next[qIndex] = value;
    setAnswers(next);
  };

  const exams = [
    {
      id: 1,
      title: 'ریاضی جامع دهم',
      date: '۱۴۰۳/۰۸/۱۵',
      time: '۱۰:۰۰',
      duration: '۹۰ دقیقه',
      status: 'upcoming',
    },
    {
      id: 2,
      title: 'فیزیک فصل ۲',
      date: '۱۴۰۳/۰۸/۲۰',
      time: '۱۴:۰۰',
      duration: '۶۰ دقیقه',
      status: 'upcoming',
    },
    {
      id: 3,
      title: 'زیست‌شناسی گیاهی',
      date: '۱۴۰۳/۰۸/۱۰',
      time: '۱۰:۰۰',
      duration: '۷۵ دقیقه',
      status: 'completed',
      score: 18.5,
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">آزمون‌های من</h1>
        <p className="text-slate-500 mt-1">لیست آزمون‌های پیش‌رو و گذشته</p>
      </div>

      {/* پاسخ‌نامه الکترونیک و درصدگیری فوری */}
      <Card>
        <div className="flex flex-col lg:flex-row lg:items-start gap-6">
          <div className="flex-1 space-y-2">
            <div className="flex items-center gap-2 text-slate-700">
              <Hourglass size={16} /> <span className="text-sm">زمان باقی‌مانده</span>
              <Badge variant={secondsLeft < 60 ? 'error' : 'info'}>{formattedTime}</Badge>
              <Button size="sm" variant="outline" onClick={() => setIsRunning((r) => !r)} icon={isRunning ? <Pause size={14} /> : <Play size={14} />}>
                {isRunning ? 'توقف' : 'ادامه'}
              </Button>
              <Badge variant={autoSaveStatus === 'saving' ? 'warning' : 'success'}>
                {autoSaveStatus === 'saving' ? 'در حال ذخیره...' : 'ذخیره خودکار فعال'}
              </Badge>
            </div>
            <h3 className="text-lg font-bold text-slate-900">مثال پاسخ‌نامه الکترونیک</h3>
            <p className="text-sm text-slate-500">گزینه‌ها را انتخاب کنید، درصد بلافاصله محاسبه می‌شود.</p>
            <div className="space-y-3 mt-3">
              {answerKey.map((_, idx) => (
                <div key={idx} className="p-3 rounded-lg border border-slate-200 bg-slate-50">
                  <p className="text-sm font-medium text-slate-800 mb-2">سؤال {idx + 1}</p>
                  <div className="flex flex-wrap gap-3">
                    {['A', 'B', 'C', 'D'].map((opt) => (
                      <label key={opt} className="flex items-center gap-2 text-sm text-slate-700">
                        <input
                          type="radio"
                          name={`q-${idx}`}
                          value={opt}
                          className="h-4 w-4 text-primary"
                          onChange={() => handleSelect(idx, opt)}
                          checked={answers[idx] === opt}
                        />
                        <span>گزینه {opt}</span>
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <div className="flex items-center gap-3">
              <Button onClick={() => handleSubmit(false)}>ارسال و محاسبه درصد</Button>
              {score !== null && (
                <Badge variant="success">درصد شما: {score}%</Badge>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-1">پاسخ‌نامه واقعی بعد از پایان زمان نمایش داده می‌شود.</p>
          </div>
          <div className="w-full lg:w-72 space-y-3">
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-100">
              <p className="text-sm font-bold text-emerald-700">درصدگیری فوری</p>
              <p className="text-xs text-emerald-600 mt-1">نتیجه بلافاصله بعد از ارسال پاسخ‌ها محاسبه می‌شود.</p>
            </div>
            <div className="p-3 rounded-xl bg-blue-50 border border-blue-100">
              <p className="text-sm font-bold text-blue-700">قفل پاسخ‌نامه</p>
              <p className="text-xs text-blue-600 mt-1">پاسخ‌نامه اصلی بعد از پایان آزمون نمایش داده می‌شود.</p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
              <p className="text-sm font-bold text-slate-800 mb-2">نمایش PDF سوالات</p>
              <div className="h-48 border border-dashed border-slate-300 rounded-lg overflow-hidden bg-white">
                <PdfViewer fileUrl="/sample-exam.pdf" />
              </div>
              <p className="text-[11px] text-slate-500 mt-2">PDF به صورت lazy لود می‌شود.</p>
            </div>
          </div>
        </div>
      </Card>

      <div className="space-y-4">
        {exams.map((exam) => (
          <Card key={exam.id}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <h3 className="text-lg font-bold text-slate-900">{exam.title}</h3>
                  {exam.status === 'completed' ? (
                    <Badge variant="success">تمام شده</Badge>
                  ) : (
                    <Badge variant="info">پیش‌رو</Badge>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-4 text-sm text-slate-600">
                  <div className="flex items-center gap-1">
                    <Clock size={16} />
                    <span>{exam.date} - {exam.time}</span>
                  </div>
                  <span>مدت زمان: {exam.duration}</span>
                  {exam.score && (
                    <span className="font-bold text-emerald-600">نمره: {exam.score}</span>
                  )}
                </div>
              </div>
              <div>
                {exam.status === 'upcoming' ? (
                  <Button>شروع آزمون</Button>
                ) : (
                  <Button variant="outline">مشاهده کارنامه</Button>
                )}
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

