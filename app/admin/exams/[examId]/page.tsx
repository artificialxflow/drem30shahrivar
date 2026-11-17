'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import { Card, Button, Badge, Table } from '@/components/UIComponents';
import { AnswerCompareTable } from '@/components/admin/AnswerCompareTable';
import type { QuestionCompareRow } from '@/lib/managedExam/compareAnswers';
import { LiveExamMonitor } from '@/components/admin/LiveExamMonitor';

const ExamPdfViewer = dynamic(() => import('@/components/pdf/ExamPdfViewer'), {
  ssr: false,
  loading: () => <div className="text-xs text-slate-500 p-4">در حال بارگذاری PDF...</div>,
});

type ResultRow = {
  rank: number;
  studentId: string;
  name: string;
  score: number | null;
  compare?: QuestionCompareRow[];
};

export default function ExamDetailPage() {
  const params = useParams();
  const router = useRouter();
  const examId = String(params.examId || '');
  const [expandedStudent, setExpandedStudent] = useState<string | null>(null);
  const [previewKind, setPreviewKind] = useState<'question' | 'answer' | null>(null);
  const [data, setData] = useState<{
    exam?: {
      title: string;
      audience: string;
      startAt: string;
      endAt: string;
      entranceDeadlineMinutes: number;
      multiBooklet: boolean;
      includeInAverage: boolean;
      countAbsence: boolean;
      questionPdfName?: string | null;
      answerPdfName?: string | null;
      status?: string;
      enrollments?: {
        studentId: string;
        student: { name: string | null; phone: string };
      }[];
      stats?: { totalQuestions: number; totalMinutes: number; bookletCount: number; participantCount: number };
      packs?: { title: string; lesson: string; questionCount: number; durationMinutes: number; bookletIndex: number }[];
    };
    results?: ResultRow[];
  } | null>(null);

  const load = useCallback(async () => {
    const d = await fetch(`/api/admin/exams/${examId}`).then((r) => r.json()).catch(() => null);
    setData(d);
  }, [examId]);

  useEffect(() => {
    load();
  }, [load]);

  const exam = data?.exam;
  if (!exam) {
    return <p className="text-slate-500 p-8">در حال بارگذاری...</p>;
  }

  const stats = exam.stats;
  const packCount = exam.packs?.length ?? 0;
  const incomplete =
    packCount === 0 || (stats?.totalQuestions ?? 0) === 0 || (stats?.totalMinutes ?? 0) === 0;

  const questionFileUrl = exam.questionPdfName
    ? `/api/admin/exams/file?kind=question&fileName=${encodeURIComponent(exam.questionPdfName)}`
    : null;
  const answerFileUrl = exam.answerPdfName
    ? `/api/admin/exams/file?kind=answer&fileName=${encodeURIComponent(exam.answerPdfName)}`
    : null;

  const enrollmentRows = (exam.enrollments || []).map((e) => ({
    id: e.studentId,
    studentId: e.studentId,
    name: e.student.name || '(بدون نام)',
    phone: e.student.phone,
  }));

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3 flex-wrap justify-between">
        <div className="flex items-center gap-3 flex-wrap">
          <Link href="/admin/exams"><Button variant="outline" size="sm">بازگشت</Button></Link>
          <h1 className="text-2xl font-bold text-slate-900">مدیریت آزمون — {exam.title}</h1>
          {incomplete && (
            <>
              <Badge variant="warning">آزمون ناقص — بسته یا آمار سؤال/زمان را بررسی کنید</Badge>
              <Link href="/admin/packs">
                <Button variant="outline" size="sm">تکمیل در بانک بسته‌ها</Button>
              </Link>
            </>
          )}
        </div>
        <Button
          variant="outline"
          size="sm"
          className="text-amber-800 border-amber-200 hover:bg-amber-50"
          onClick={async () => {
            if (!window.confirm('آزمون لغو شود؟ دیگر برای دانش‌آموز نمایش داده نمی‌شود.')) return;
            const res = await fetch(`/api/admin/exams/${examId}`, {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ status: 'cancelled' }),
            });
            const e = await res.json().catch(() => ({}));
            if (!res.ok) {
              window.alert(e.error || 'لغو ناموفق بود');
              return;
            }
            router.push('/admin/exams');
          }}
        >
          لغو آزمون
        </Button>
        <Button
          variant="outline"
          size="sm"
          className="text-red-600 border-red-200 hover:bg-red-50"
          onClick={async () => {
            if (!window.confirm('حذف این آزمون؟ داده‌های نتیجه هم حذف می‌شود.')) return;
            const res = await fetch(`/api/admin/exams/${examId}`, { method: 'DELETE' });
            if (!res.ok) {
              const e = await res.json().catch(() => ({}));
              window.alert(e.error || 'خطا در حذف');
              return;
            }
            router.push('/admin/exams');
          }}
        >
          حذف آزمون
        </Button>
      </div>

      {exam.status === 'ongoing' ? (
        <LiveExamMonitor examId={examId} autoRefreshMs={6000} showViolations />
      ) : null}

      <Card className="space-y-3">
        <h2 className="font-bold text-slate-900">فایل‌های PDF آزمون</h2>
        <div className="flex flex-wrap gap-2">
          {questionFileUrl ? (
            <Button
              size="sm"
              variant={previewKind === 'question' ? 'primary' : 'outline'}
              onClick={() => setPreviewKind(previewKind === 'question' ? null : 'question')}
            >
              پیش‌نمایش PDF سوالات
            </Button>
          ) : (
            <p className="text-xs text-amber-700">PDF سوالات ثبت نشده یا روی دیسک نیست.</p>
          )}
          {answerFileUrl ? (
            <Button
              size="sm"
              variant={previewKind === 'answer' ? 'primary' : 'outline'}
              onClick={() => setPreviewKind(previewKind === 'answer' ? null : 'answer')}
            >
              پیش‌نمایش PDF پاسخ‌نامه
            </Button>
          ) : (
            <p className="text-xs text-slate-500">پاسخنامه PDF هنوز نیست (اختیاری).</p>
          )}
        </div>
        {previewKind && (previewKind === 'question' ? questionFileUrl : answerFileUrl) ? (
          <div className="h-96 border border-slate-200 rounded-lg overflow-hidden">
            <ExamPdfViewer
              fileUrl={previewKind === 'question' ? questionFileUrl : answerFileUrl}
              className="min-h-96"
            />
          </div>
        ) : null}
      </Card>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card className="text-center p-4"><p className="text-xs text-slate-500">سوالات</p><p className="text-xl font-bold">{stats?.totalQuestions ?? 0}</p></Card>
        <Card className="text-center p-4"><p className="text-xs text-slate-500">زمان (دقیقه)</p><p className="text-xl font-bold">{stats?.totalMinutes ?? 0}</p></Card>
        <Card className="text-center p-4"><p className="text-xs text-slate-500">دفترچه</p><p className="text-xl font-bold">{stats?.bookletCount ?? 1}</p></Card>
        <Card className="text-center p-4"><p className="text-xs text-slate-500">ثبت‌نام‌شده</p><p className="text-xl font-bold">{stats?.participantCount ?? 0}</p></Card>
      </div>

      <Card>
        <h2 className="font-bold mb-3">بسته‌های آزمون</h2>
        <div className="space-y-2">
          {(exam.packs || []).map((p, i) => (
            <div key={i} className="flex justify-between text-sm border-b border-slate-50 py-2">
              <span>{p.title} — {p.lesson}</span>
              <span>{p.questionCount} سوال · {p.durationMinutes} دقیقه · دفترچه {p.bookletIndex}</span>
            </div>
          ))}
        </div>
        <div className="flex gap-2 mt-4 flex-wrap">
          {exam.multiBooklet && <Badge variant="info">چند دفترچه‌ای</Badge>}
          {exam.includeInAverage && <Badge variant="success">میانگین</Badge>}
          {exam.countAbsence && <Badge variant="warning">محاسبه غیبت</Badge>}
        </div>
      </Card>

      <Card>
        <h2 className="font-bold mb-1">دانش‌آموزان دعوت‌شده</h2>
        <p className="text-xs text-slate-500 mb-3">
          {enrollmentRows.length === 0
            ? 'هیچ دانش‌آموز مشخصی انتخاب نشده — همه دانش‌آموزان واجد شرایط این آزمون را می‌بینند.'
            : 'فقط این افراد آزمون را در پنل خود می‌بینند؛ برای ورود همان شماره موبایل را چک کنید.'}
        </p>
        {enrollmentRows.length > 0 ? (
          <Table
            columns={[
              { header: 'نام', accessor: (r) => r.name },
              { header: 'موبایل', accessor: (r) => <span dir="ltr">{r.phone}</span> },
            ]}
            data={enrollmentRows}
          />
        ) : null}
      </Card>

      <Card>
        <h2 className="font-bold mb-1">نتایج و کارنامه</h2>
        <p className="text-xs text-slate-500 mb-3">برای هر دانش‌آموز، جزئیات سؤال‌به‌سؤال را باز کنید.</p>
        {(data?.results || []).length === 0 ? (
          <p className="text-sm text-slate-500 py-4 text-center">هنوز نتیجه‌ای ثبت نشده.</p>
        ) : (
          <div className="space-y-3">
            {(data?.results || []).map((r) => (
              <div key={r.studentId} className="border border-slate-200 rounded-lg overflow-hidden">
                <button
                  type="button"
                  className="w-full flex items-center justify-between gap-3 px-3 py-2 bg-slate-50 hover:bg-slate-100 text-sm text-right"
                  onClick={() =>
                    setExpandedStudent((prev) => (prev === r.studentId ? null : r.studentId))
                  }
                >
                  <span className="font-medium text-slate-800">
                    رتبه {r.rank} — {r.name}
                  </span>
                  <span className="text-emerald-700 font-bold">{r.score?.toFixed(2) ?? '—'}%</span>
                </button>
                {expandedStudent === r.studentId ? (
                  <div className="p-3">
                    <AnswerCompareTable rows={r.compare ?? []} showCorrect />
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}