'use client';

import { Card, Badge, Button } from '@/components/UIComponents';
import dynamic from 'next/dynamic';
import { Play, Pause, Clock3, RefreshCw } from 'lucide-react';
import { ProgressStats } from '@/types';
import { useCallback, useEffect, useState } from 'react';

const ProgressDonutChart = dynamic(
  () => import('@/components/charts/ProgressDonutChart').then((mod) => ({ default: mod.ProgressDonutChart })),
  { ssr: false },
);

type MonitorRow = {
  id: string;
  name: string;
  audience: string;
  status: 'running' | 'finished' | 'absent' | 'idle';
  remaining: string;
  total: string;
  progress: number;
  bookletLabel?: string;
};

type LiveExam = {
  id: string;
  title: string;
  audience: string;
};

const getProgressStats = (progress: number): ProgressStats => ({
  completed: progress,
  inProgress: 0,
  pending: 100 - progress,
  needsPractice: 0,
  total: 100,
});

export default function MonitoringPage() {
  const [exam, setExam] = useState<LiveExam | null>(null);
  const [rows, setRows] = useState<MonitorRow[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const d = await fetch('/api/admin/monitoring/live')
      .then((r) => r.json())
      .catch(() => ({}));
    setExam(d.exam || null);
    setRows(d.rows || []);
    setMessage(d.message || null);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-6" dir="rtl">
      <Card className="bg-amber-50 border-amber-200">
        <p className="text-sm text-amber-900">
          <strong>به‌زودی:</strong> پیشرفت زنده حین آزمون (قبل از ارسال) و کنترل شروع/توقف از signaling. دادهٔ فعلی از{' '}
          <code className="text-xs">managed_exams</code> و <code className="text-xs">managed_exam_results</code> است.
        </p>
      </Card>

      <div className="flex flex-col sm:flex-row justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">مانیتورینگ آزمون</h1>
          <p className="text-slate-500 text-sm mt-1">
            {exam ? `${exam.title} — ${exam.audience}` : 'بدون آزمون ongoing'}
          </p>
        </div>
        <Button size="sm" variant="outline" icon={<RefreshCw size={16} />} onClick={load} disabled={loading}>
          به‌روزرسانی
        </Button>
      </div>

      <Card>
        {loading ? (
          <p className="text-center text-slate-500 py-8">در حال بارگذاری...</p>
        ) : !exam ? (
          <p className="text-center text-slate-600 py-8">{message || 'آزمون فعالی نیست.'}</p>
        ) : rows.length === 0 ? (
          <p className="text-center text-slate-600 py-8">{message}</p>
        ) : (
          <div className="grid grid-cols-1 gap-3">
            {rows.map((row) => (
              <div
                key={row.id}
                className={`flex flex-col md:flex-row md:items-center md:justify-between gap-3 p-4 rounded-xl border ${
                  row.status === 'finished'
                    ? 'bg-blue-50 border-blue-100'
                    : row.status === 'absent'
                      ? 'bg-slate-100 border-slate-200'
                      : row.status === 'idle'
                        ? 'bg-amber-50/80 border-amber-100'
                        : 'bg-emerald-50 border-emerald-100'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Button
                    size="sm"
                    variant="ghost"
                    icon={row.status === 'running' ? <Pause size={14} /> : <Play size={14} />}
                    disabled
                    title="کنترل در فاز بعد"
                  >
                    {row.status === 'running' ? 'توقف' : 'شروع'}
                  </Button>
                  <div>
                    <p className="font-bold text-slate-800 text-sm">{row.name}</p>
                    <p className="text-xs text-slate-500">{row.audience}</p>
                    {row.bookletLabel && (
                      <p className="text-xs text-primary font-medium">{row.bookletLabel}</p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex-shrink-0">
                    <ProgressDonutChart
                      stats={getProgressStats(row.progress)}
                      size="xs"
                      showLegend={false}
                      showCenterText={true}
                    />
                  </div>
                </div>
                <div className="flex items-center gap-3 text-xs text-slate-600">
                  <div className="bg-white/60 border border-white/70 rounded-lg px-3 py-2 shadow-sm">
                    <span className="text-slate-500">کل</span> • <span className="font-bold">{row.total}</span>
                  </div>
                  <div className="bg-white/60 border border-white/70 rounded-lg px-3 py-2 shadow-sm">
                    <span className="text-slate-500">باقی‌مانده</span> • <span className="font-bold">{row.remaining}</span>
                  </div>
                  <Badge
                    variant={
                      row.status === 'finished'
                        ? 'info'
                        : row.status === 'absent'
                          ? 'neutral'
                          : row.status === 'idle'
                            ? 'warning'
                            : 'success'
                    }
                  >
                    {row.status === 'finished'
                      ? 'ارسال شده'
                      : row.status === 'absent'
                        ? 'غایب'
                        : row.status === 'idle'
                          ? 'هنوز وارد نشده'
                          : 'در حال اجرا'}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
