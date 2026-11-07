'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { Card, Button, Badge, Table } from '@/components/UIComponents';

export default function ExamDetailPage() {
  const params = useParams();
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
  const resultTableRows = (data?.results || []).map((r, i) => ({
    id: r.rank ?? i + 1,
    rank: r.rank,
    name: r.name,
    score: r.score,
  }));

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3 flex-wrap">
        <Link href="/admin/exams"><Button variant="outline" size="sm">بازگشت</Button></Link>
        <h1 className="text-2xl font-bold text-slate-900">مدیریت آزمون — {exam.title}</h1>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card className="text-center p-4"><p className="text-xs text-slate-500">سوالات</p><p className="text-xl font-bold">{stats?.totalQuestions ?? 0}</p></Card>
        <Card className="text-center p-4"><p className="text-xs text-slate-500">زمان (دقیقه)</p><p className="text-xl font-bold">{stats?.totalMinutes ?? 0}</p></Card>
        <Card className="text-center p-4"><p className="text-xs text-slate-500">دفترچه</p><p className="text-xl font-bold">{stats?.bookletCount ?? 1}</p></Card>
        <Card className="text-center p-4"><p className="text-xs text-slate-500">شرکت‌کننده</p><p className="text-xl font-bold">{stats?.participantCount ?? 0}</p></Card>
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
        <h2 className="font-bold mb-3">دانش‌آموزان</h2>
        <Table
          columns={[
            { header: 'رتبه', accessor: (r) => r.rank },
            { header: 'نام', accessor: (r) => r.name },
            { header: 'میانگین', accessor: (r) => r.score?.toFixed(2) ?? '—' },
          ]}
          data={resultTableRows}
        />
      </Card>
    </div>
  );
}
