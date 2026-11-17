'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Card, Button, Badge, Table } from '@/components/UIComponents';

export default function ExamDetailPage() {
  const params = useParams();
  const router = useRouter();
  const examId = String(params.examId || '');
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
      enrollments?: {
        studentId: string;
        student: { name: string | null; phone: string };
      }[];
      stats?: { totalQuestions: number; totalMinutes: number; bookletCount: number; participantCount: number };
      packs?: { title: string; lesson: string; questionCount: number; durationMinutes: number; bookletIndex: number }[];
    };
    results?: { rank: number; name: string; score: number | null }[];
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

  const enrollmentRows = (exam.enrollments || []).map((e) => ({
    id: e.studentId,
    studentId: e.studentId,
    name: e.student.name || '(بدون نام)',
    phone: e.student.phone,
  }));

  const resultTableRows = (data?.results || []).map((r, i) => ({
    id: r.rank ?? i + 1,
    rank: r.rank,
    name: r.name,
    score: r.score,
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
        <p className="text-xs text-slate-500 mb-3">پس از ارسال پاسخ توسط دانش‌آموز، نمره اینجا نمایش داده می‌شود.</p>
        {resultTableRows.length === 0 ? (
          <p className="text-sm text-slate-500 py-4 text-center">هنوز نتیجه‌ای ثبت نشده.</p>
        ) : (
          <Table
            columns={[
              { header: 'رتبه', accessor: (r) => r.rank },
              { header: 'نام', accessor: (r) => r.name },
              { header: 'نمره', accessor: (r) => r.score?.toFixed(2) ?? '—' },
            ]}
            data={resultTableRows}
          />
        )}
      </Card>
    </div>
  );
}