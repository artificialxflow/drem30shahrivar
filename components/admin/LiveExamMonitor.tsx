'use client';

import { useCallback, useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { Card, Badge, Button } from '@/components/UIComponents';
import { RefreshCw, Maximize2, Radio } from 'lucide-react';
import type { ProgressStats } from '@/types';
import Link from 'next/link';
import type { LiveMonitorRow, LiveMonitorSummary } from '@/lib/managedExam/buildLiveMonitorPayload';
import { useExamMonitorSocket } from '@/lib/hooks/useExamMonitorSocket';
import { isHeartbeatStale } from '@/lib/managedExam/monitorProgress';

const ProgressDonutChart = dynamic(
  () => import('@/components/charts/ProgressDonutChart').then((mod) => ({ default: mod.ProgressDonutChart })),
  { ssr: false },
);

type LiveExam = {
  id: string;
  title: string;
  audience: string;
  endAt?: string;
};

type ViolationRow = {
  id: string;
  kind: string;
  studentName: string;
  at: string;
};

type OngoingExam = { id: string; title: string; audience: string };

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
  examId?: string | null;
  onExamIdChange?: (id: string) => void;
};

export function LiveExamMonitor({
  autoRefreshMs = 8000,
  compact = false,
  showViolations = false,
  examId: examIdProp = null,
  onExamIdChange,
}: Props) {
  const [exam, setExam] = useState<LiveExam | null>(null);
  const [rows, setRows] = useState<LiveMonitorRow[]>([]);
  const [summary, setSummary] = useState<LiveMonitorSummary | null>(null);
  const [ongoingExams, setOngoingExams] = useState<OngoingExam[]>([]);
  const [selectedExamId, setSelectedExamId] = useState<string | null>(examIdProp);
  const [violations, setViolations] = useState<ViolationRow[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (examIdProp != null) setSelectedExamId(examIdProp);
  }, [examIdProp]);

  const activeExamId = examIdProp ?? selectedExamId ?? exam?.id ?? null;

  const load = useCallback(async () => {
    setLoading(true);
    const id = examIdProp ?? selectedExamId;
    const q = id ? `?examId=${encodeURIComponent(id)}` : '';
    const d = await fetch(`/api/admin/monitoring/live${q}`)
      .then((r) => r.json())
      .catch(() => ({}));
    setExam(d.exam || null);
    setRows(d.rows || []);
    setSummary(d.summary || null);
    setOngoingExams(d.ongoingExams || []);
    setViolations(d.recentViolations || []);
    setMessage(d.message || null);
    if (d.exam?.id && !examIdProp && !selectedExamId) {
      setSelectedExamId(d.exam.id);
    }
    setLoading(false);
  }, [examIdProp, selectedExamId]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!autoRefreshMs || autoRefreshMs < 1000) return;
    const t = setInterval(load, autoRefreshMs);
    return () => clearInterval(t);
  }, [autoRefreshMs, load]);

  const handleProgressTick = useCallback(
    (payload: {
      studentId: string;
      progressPercent: number;
      answeredCount: number;
      currentQuestionIndex: number;
      at: string;
    }) => {
      setRows((prev) =>
        prev.map((row) =>
          row.id === payload.studentId
            ? {
                ...row,
                progress: payload.progressPercent,
                progressPercent: payload.progressPercent,
                answeredCount: payload.answeredCount,
                status: row.status === 'finished' ? 'finished' : 'running',
                lastHeartbeatAt: payload.at,
              }
            : row,
        ),
      );
    },
    [],
  );

  const handleViolation = useCallback((payload: ViolationRow) => {
    setViolations((prev) => [payload, ...prev.filter((v) => v.id !== payload.id)].slice(0, 20));
  }, []);

  const { connected: socketConnected } = useExamMonitorSocket({
    examId: activeExamId,
    enabled: Boolean(activeExamId),
    onProgressTick: handleProgressTick,
    onViolation: handleViolation,
  });

  const pickExam = (id: string) => {
    setSelectedExamId(id);
    onExamIdChange?.(id);
  };

  const now = new Date();

  if (compact && !exam && !loading && ongoingExams.length === 0) {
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
        <div className="min-w-0">
          <p className="text-sm font-semibold text-slate-800">پیشرفت زنده</p>
          <p className="text-xs text-slate-500">
            {exam ? `${exam.title} · ${exam.audience}` : 'بدون آزمون فعال'}
            {autoRefreshMs > 0 ? ` · polling هر ${Math.round(autoRefreshMs / 1000)} ثانیه` : ''}
            {socketConnected ? (
              <span className="text-emerald-600 mr-1 inline-flex items-center gap-0.5">
                <Radio size={12} /> زنده
              </span>
            ) : null}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {ongoingExams.length > 1 ? (
            <select
              className="text-xs border border-slate-200 rounded-lg px-2 py-1.5 bg-white max-w-[200px]"
              value={activeExamId || ''}
              onChange={(e) => pickExam(e.target.value)}
            >
              {ongoingExams.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.title}
                </option>
              ))}
            </select>
          ) : null}
          {activeExamId ? (
            <Link href={`/admin/monitoring?examId=${encodeURIComponent(activeExamId)}`}>
              <Button size="sm" variant="ghost" icon={<Maximize2 size={14} />}>
                تمام‌صفحه
              </Button>
            </Link>
          ) : null}
          <Button size="sm" variant="outline" icon={<RefreshCw size={14} />} onClick={load} disabled={loading}>
            به‌روزرسانی
          </Button>
        </div>
      </div>

      {summary && exam ? (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
          <div className="rounded-lg bg-slate-50 border border-slate-100 p-2">
            <p className="text-[10px] text-slate-500">ارسال شده</p>
            <p className="text-sm font-bold text-slate-800">{summary.submittedPercent}%</p>
          </div>
          <div className="rounded-lg bg-emerald-50 border border-emerald-100 p-2">
            <p className="text-[10px] text-slate-500">در حال پاسخ</p>
            <p className="text-sm font-bold text-emerald-800">{summary.running}</p>
          </div>
          <div className="rounded-lg bg-blue-50 border border-blue-100 p-2">
            <p className="text-[10px] text-slate-500">میانگین پیشرفت</p>
            <p className="text-sm font-bold text-blue-800">{summary.avgAnswerProgress}%</p>
          </div>
          <div className="rounded-lg bg-amber-50 border border-amber-100 p-2">
            <p className="text-[10px] text-slate-500">ثبت‌نام / غایب</p>
            <p className="text-sm font-bold text-amber-900">
              {summary.enrolled} · {summary.absent}
            </p>
          </div>
        </div>
      ) : null}

      {loading ? (
        <p className="text-center text-slate-500 py-4 text-sm">در حال بارگذاری...</p>
      ) : !exam ? (
        <p className="text-center text-slate-600 py-4 text-sm">{message || 'آزمون فعالی نیست.'}</p>
      ) : rows.length === 0 ? (
        <p className="text-center text-slate-600 py-4 text-sm">{message}</p>
      ) : (
        <div className="grid grid-cols-1 gap-2">
          {rows.map((row) => {
            const stale = isHeartbeatStale(
              row.lastHeartbeatAt ? new Date(row.lastHeartbeatAt) : null,
              now,
            );
            return (
              <div
                key={row.id}
                className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-lg border text-sm ${
                  row.status === 'running' ? 'bg-emerald-50 border-emerald-100' : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="min-w-0">
                  <p className="font-medium text-slate-800">{row.name}</p>
                  <p className="text-xs text-slate-500">{row.bookletLabel}</p>
                  <p className="text-[11px] text-slate-600">
                    {row.answeredCount}/{row.questionCount} سؤال
                    {stale && row.status === 'running' ? (
                      <span className="text-amber-700 mr-1"> · احتمال قطع ارتباط</span>
                    ) : null}
                  </p>
                </div>
                <div className="flex items-center gap-3 flex-wrap">
                  <div className="w-12 h-12 shrink-0">
                    <ProgressDonutChart
                      stats={getProgressStats(row.progressPercent)}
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
                  {row.violationCount > 0 ? (
                    <Badge variant="warning">{row.violationCount} هشدار</Badge>
                  ) : null}
                </div>
              </div>
            );
          })}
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