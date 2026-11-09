'use client';

import { useCallback, useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { Card, Badge, Button } from '@/components/UIComponents';
import { RefreshCw } from 'lucide-react';
import type { ProgressStats } from '@/types';
import Link from 'next/link';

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

type ViolationRow = {
  id: string;
  kind: string;
  studentName: string;
  at: string;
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

const kindLabel: Record<string, string> = {
  tab_hidden: 'خروج از تب',
  window_blur: 'از دست دادن فوکوس',
  visibility_visible: 'بازگشت به تب',
};

type Props = {
  autoRefreshMs?: number;
  compact?: boolean;
  showViolations?: boolean;
};

export function LiveExamMonitor({ autoRefreshMs = 0, compact = false, showViolations = false }: Props) {
  const [exam, setExam] = useState<LiveExam | null>(null);
  const [rows, setRows] = useState<MonitorRow[]>([]);
  const [violations, setViolations] = useState<ViolationRow[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const d = await fetch('/api/admin/monitoring/live')
      .then((r) => r.json())
      .catch(() => ({}));
    setExam(d.exam || null);
    setRows(d.rows || []);
    setViolations(d.recentViolations || []);
    setMessage(d.message || null);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!autoRefreshMs || autoRefreshMs < 1000) return;
    const t = setInterval(load, autoRefreshMs);
    return () => clearInterval(t);
  }, [autoRefreshMs, load]);

  if (compact && !exam && !loading) {
    return (
      <Card className="bg-slate-50 border-dashed">
        <p className="text-sm text-slate-600">
          پیشرفت زنده: آزمون ongoing نیست.{' '}
          <Link href="/admin/monitoring" className="text-primary underline">
            مانیتورینگ
          </Link>
        </p>
      </Card>
    );
  }

  return (
    <Card className={compact ? 'space-y-3' : 'space-y-4'}>
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div>
          <p className="text-sm font-semibold text-slate-800">پیشرفت زنده</p>
          <p className="text-xs text-slate-500">
            {exam ? `${exam.title} · ${exam.audience}` : 'بدون آزمون فعال'}
            {autoRefreshMs > 0 ? ` · به‌روزرسانی هر ${Math.round(autoRefreshMs / 1000)} ثانیه` : ''}
          </p>
        </div>
        <Button size="sm" variant="outline" icon={<RefreshCw size={14} />} onClick={load} disabled={loading}>
          به‌روزرسانی
        </Button>
      </div>

      {loading ? (
        <p className="text-center text-slate-500 py-4 text-sm">در حال بارگذاری...</p>
      ) : !exam ? (
        <p className="text-center text-slate-600 py-4 text-sm">{message || 'آزمون فعالی نیست.'}</p>
      ) : rows.length === 0 ? (
        <p className="text-center text-slate-600 py-4 text-sm">{message}</p>
      ) : (
        <div className="grid grid-cols-1 gap-2">
          {rows.map((row) => (
            <div
              key={row.id}
              className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-lg border text-sm ${
                row.status === 'running' ? 'bg-emerald-50 border-emerald-100' : 'bg-slate-50 border-slate-200'
              }`}
            >
              <div>
                <p className="font-medium text-slate-800">{row.name}</p>
                <p className="text-xs text-slate-500">{row.bookletLabel}</p>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 shrink-0">
                  <ProgressDonutChart
                    stats={getProgressStats(row.progress)}
                    size="xs"
                    showLegend={false}
                    showCenterText
                  />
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
                        ? 'وارد نشده'
                        : 'در حال اجرا'}
                </Badge>
                <span className="text-xs text-slate-500">{row.remaining} باقی</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {showViolations && exam && violations.length > 0 ? (
        <div className="border-t border-slate-100 pt-3 space-y-2">
          <p className="text-xs font-semibold text-rose-700">رویدادهای اخیر (تخلف احتمالی)</p>
          <ul className="text-xs text-slate-600 space-y-1 max-h-32 overflow-y-auto">
            {violations.map((v) => (
              <li key={v.id}>
                {v.studentName}: {kindLabel[v.kind] || v.kind}{' '}
                <span className="text-slate-400">· {new Date(v.at).toLocaleTimeString('fa-IR')}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </Card>
  );
}
