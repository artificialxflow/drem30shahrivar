'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Card, Badge, Button } from '@/components/UIComponents';
import { Users, BookOpen, GraduationCap, TrendingUp, Eye, CalendarDays, AlertTriangle, X } from 'lucide-react';
import {
  clearDismissedAttention,
  dismissAttentionId,
  filterUndismissed,
  readDismissedAttentionIds,
} from '@/lib/admin/attentionDismiss';
import {
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
} from 'recharts';
import { AdminDataState } from '@/components/admin/AdminDataState';
import type { KpiTrend } from '@/lib/admin/dashboardStats';

interface AdminStats {
  studentCount: number;
  classCount: number;
  recordingCount: number;
  passRate: number;
}

interface ChartPoint {
  name: string;
  score: number;
  avg: number;
}

interface LiveExam {
  id: string;
  title: string;
  class: string;
  participants: string;
  progress: number;
  status: string;
}

interface LiveClass {
  id: string;
  title: string;
  subject: string;
  date: string;
  time: string;
  status: string;
}

interface AttentionItem {
  id: string;
  type: string;
  title: string;
  reason: string;
  href: string;
}

type StatsPayload = {
  success: boolean;
  error?: string;
  meta?: { updatedAt: string; rangeLabel: string; range: string; todayPersian: string };
  stats: AdminStats;
  trends: {
    studentCount: KpiTrend;
    classCount: KpiTrend;
    recordingCount: KpiTrend;
    passRate: KpiTrend;
  };
  chartData: ChartPoint[];
  liveExams: LiveExam[];
  liveClasses: LiveClass[];
  attention: AttentionItem[];
};

export default function AdminDashboardPage() {
  const router = useRouter();
  const [data, setData] = useState<StatsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [chartRange, setChartRange] = useState<'6m' | '1y'>('6m');
  const [chartReady, setChartReady] = useState(false);
  const [dismissedAttention, setDismissedAttention] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    setChartReady(false);
    const id = requestAnimationFrame(() => setChartReady(true));
    return () => cancelAnimationFrame(id);
  }, [chartRange, data?.chartData]);

  useEffect(() => {
    setDismissedAttention(readDismissedAttentionIds());
  }, []);

  const fetchStats = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/stats?range=${chartRange}`, { credentials: 'include' });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json.error || 'خطا در دریافت آمار');
        setData(null);
        return;
      }
      setData(json);
    } catch {
      setError('اتصال برقرار نشد');
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [chartRange]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  const formatNumber = (n: number) => (n >= 1000 ? n.toLocaleString('fa-IR') : String(n));

  const formatTrend = (t: KpiTrend | undefined, suffix = '٪') => {
    if (!t?.trendAvailable || t.percent == null) return null;
    const positive = t.percent >= 0;
    const detail =
      t.currentPeriod != null && t.previousPeriod != null
        ? `۳۰ روز اخیر: ${t.currentPeriod} · قبل: ${t.previousPeriod}${
            t.absoluteDelta != null ? ` (${t.absoluteDelta >= 0 ? '+' : ''}${t.absoluteDelta})` : ''
          }`
        : t.periodLabel;
    return {
      text: `${positive ? '+' : ''}${t.percent}${suffix}`,
      positive,
      label: t.periodLabel,
      detail,
    };
  };

  const updatedLabel = data?.meta?.updatedAt
    ? new Date(data.meta.updatedAt).toLocaleString('fa-IR', { hour: '2-digit', minute: '2-digit' })
    : null;

  const attention = filterUndismissed(data?.attention ?? [], dismissedAttention);

  const handleDismissAttention = (id: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDismissedAttention(dismissAttentionId(id));
  };

  const handleClearDismissed = () => {
    clearDismissedAttention();
    setDismissedAttention(new Set());
  };

  const handleCancelExamAttention = async (examId: string) => {
    if (
      !window.confirm(
        'آزمون لغو شود؟ از لیست دانش‌آموز حذف می‌شود و دیگر در «نیازمند توجه» نمی‌آید (مگر دوباره زمان‌بندی کنید).',
      )
    ) {
      return;
    }
    const res = await fetch(`/api/admin/exams/${examId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'cancelled' }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      window.alert((json.error as string) || 'لغو آزمون ناموفق بود');
      return;
    }
    let next = dismissAttentionId(`incomplete-${examId}`);
    next = dismissAttentionId(`ongoing-${examId}`);
    next = dismissAttentionId(`today-exam-${examId}`);
    setDismissedAttention(new Set(next));
    await fetchStats();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs text-primary font-medium mb-1">
            امروز، {data?.meta?.todayPersian ?? '…'}
          </p>
          <h1 className="text-2xl font-bold text-slate-900">داشبورد مدیریت</h1>
          <p className="text-slate-500 mt-1 text-sm">وضعیت امروز و کارهایی که نیاز به اقدام دارند</p>
          {updatedLabel ? (
            <p className="text-[11px] text-slate-400 mt-1">آخرین به‌روزرسانی: {updatedLabel}</p>
          ) : null}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => fetchStats()} disabled={loading}>
            به‌روزرسانی
          </Button>
          <Button variant="outline" onClick={() => router.push('/admin/progress')}>
            گزارش پیشرفت دانش‌آموزان
          </Button>
          <Button
            variant="outline"
            icon={<CalendarDays size={18} />}
            onClick={() => router.push('/admin/classes?status=scheduled&date=today')}
          >
            کلاس‌های امروز
          </Button>
          <Button variant="secondary" icon={<BookOpen size={18} />} onClick={() => router.push('/admin/exams')}>
            آزمون جدید
          </Button>
        </div>
      </div>

      <Card className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <AlertTriangle size={18} className="text-amber-600" />
            <h2 className="font-bold text-slate-800 text-sm">نیازمند توجه</h2>
          </div>
          <p className="text-[11px] text-slate-500 w-full mb-1">
            پنهان‌کردن فقط از نمای شما حذف می‌کند. برای رفع دائمی: آزمون را در{' '}
            <Link href="/admin/exams" className="text-primary underline">
              مرکز آزمون
            </Link>{' '}
            تکمیل، لغو یا حذف کنید؛ بسته‌های قدیمی را در{' '}
            <Link href="/admin/packs" className="text-primary underline">
              بانک بسته‌ها
            </Link>{' '}
            بایگانی کنید.
          </p>
          {dismissedAttention.size > 0 ? (
            <Button type="button" variant="ghost" size="sm" onClick={handleClearDismissed}>
              نمایش همه ({dismissedAttention.size} پنهان)
            </Button>
          ) : null}
        </div>
        <AdminDataState loading={loading && !data} error={error} onRetry={fetchStats}>
          {attention.length === 0 ? (
            <p className="text-sm text-slate-500 py-2">موردی برای رسیدگی فوری نیست.</p>
          ) : (
            <ul className="space-y-2">
              {attention.map((item) => {
                const examId =
                  item.type.startsWith('exam_') && item.id.includes('-')
                    ? item.id.replace(/^(incomplete|ongoing|today-exam)-/, '')
                    : null;
                return (
                  <li key={item.id}>
                    <div className="p-3 rounded-lg bg-amber-50 border border-amber-100 space-y-2">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-800">{item.title}</p>
                        <p className="text-xs text-slate-500 leading-relaxed">{item.reason}</p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Link href={item.href}>
                          <Button type="button" size="sm" variant="outline">
                            {examId ? 'مدیریت آزمون' : 'مشاهده'}
                          </Button>
                        </Link>
                        {examId ? (
                          <>
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              className="text-amber-900"
                              onClick={() => handleCancelExamAttention(examId)}
                            >
                              لغو آزمون
                            </Button>
                            <Link href={`/admin/exams?tab=drafts&highlight=${examId}`}>
                              <Button type="button" size="sm" variant="ghost">
                                مرکز آزمون
                              </Button>
                            </Link>
                          </>
                        ) : null}
                        <button
                          type="button"
                          onClick={(e) => handleDismissAttention(item.id, e)}
                          className="mr-auto p-2 rounded-lg text-slate-500 hover:bg-amber-100 hover:text-slate-800 min-h-10 min-w-10 flex items-center justify-center"
                          aria-label={`پنهان‌کردن «${item.title}»`}
                          title="فقط از این لیست پنهان — تا رفع مشکل دوباره می‌آید"
                        >
                          <X size={18} />
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </AdminDataState>
      </Card>

      <AdminDataState loading={loading && !data} error={error} onRetry={fetchStats}>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          <StatCard
            title="دانش‌آموزان"
            value={formatNumber(data?.stats.studentCount ?? 0)}
            trend={formatTrend(data?.trends.studentCount)}
            icon={<Users className="text-blue-600" size={24} />}
            bg="bg-blue-50"
            onClick={() => router.push('/admin/users?role=student')}
          />
          <StatCard
            title="کلاس‌ها"
            value={formatNumber(data?.stats.classCount ?? 0)}
            trend={formatTrend(data?.trends.classCount)}
            icon={<TrendingUp className="text-emerald-600" size={24} />}
            bg="bg-emerald-50"
            onClick={() => router.push('/admin/classes')}
          />
          <StatCard
            title="رکوردها"
            value={formatNumber(data?.stats.recordingCount ?? 0)}
            trend={formatTrend(data?.trends.recordingCount)}
            icon={<BookOpen className="text-amber-600" size={24} />}
            bg="bg-amber-50"
            onClick={() => router.push('/admin/classes?status=finished')}
          />
          <StatCard
            title="نرخ قبولی"
            value={`${data?.stats.passRate ?? 0}٪`}
            trend={formatTrend(data?.trends.passRate)}
            icon={<GraduationCap className="text-purple-600" size={24} />}
            bg="bg-purple-50"
            onClick={() => router.push('/admin/progress')}
          />
        </div>
      </AdminDataState>

      <div className="grid lg:grid-cols-2 gap-4">
        <LiveList
          title="کلاس‌های جاری"
          empty="کلاس فعالی وجود ندارد"
          loading={loading}
          items={(data?.liveClasses ?? []).map((c) => ({
            key: c.id,
            title: c.title,
            sub: `${c.subject} · ${c.date} ${c.time}`,
            href: `/admin/classes/${c.id}`,
          }))}
        />
        <LiveList
          title="آزمون‌های در حال اجرا"
          empty="آزمون فعالی نیست"
          loading={loading}
          items={(data?.liveExams ?? []).map((exam) => ({
            key: exam.id,
            title: exam.title,
            sub: `${exam.class} · پیشرفت ${exam.progress}٪`,
            href: `/admin/exams?tab=ongoing&highlight=${exam.id}`,
          }))}
        />
      </div>

      <Card>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="font-bold text-lg text-slate-800">روند نمرات</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              میانگین ماهانه نمرات · مقیاس ۰–۲۰ (کلاسیک) و ۰–۱۰۰ (آزمون مرکز)
            </p>
          </div>
          <select
            className="bg-slate-50 border border-slate-200 rounded-lg text-sm p-2 outline-none w-full sm:w-auto"
            value={chartRange}
            onChange={(e) => setChartRange(e.target.value as '6m' | '1y')}
            disabled={loading}
          >
            <option value="6m">۶ ماه اخیر</option>
            <option value="1y">یک سال اخیر</option>
          </select>
        </div>
        <AdminDataState
          loading={loading && !data}
          error={error}
          onRetry={fetchStats}
          empty={!loading && !!data && (data.chartData?.length ?? 0) === 0}
          emptyMessage="هنوز داده کافی برای نمودار ثبت نشده است."
        >
          <div className="flex flex-wrap gap-4 text-xs text-slate-600 mb-2">
            <span className="flex items-center gap-1">
              <span className="w-3 h-0.5 bg-blue-600 inline-block" /> میانگین مدرسه
            </span>
            <span className="flex items-center gap-1">
              <span className="w-3 h-0.5 bg-emerald-500 border-dashed border border-emerald-500 inline-block" /> میانگین کل
            </span>
          </div>
          <div className="h-[240px] sm:h-[280px] w-full min-w-0" dir="ltr">
            {chartReady ? (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data?.chartData ?? []}>
                <defs>
                  <linearGradient id="colorScore" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.1} />
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 11 }} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 11 }} />
                <Tooltip
                  contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                />
                <Area type="monotone" dataKey="score" stroke="#2563eb" strokeWidth={2} fillOpacity={1} fill="url(#colorScore)" name="میانگین مدرسه" />
                <Line type="monotone" dataKey="avg" stroke="#10b981" strokeWidth={2} strokeDasharray="5 5" dot={false} name="میانگین کل" />
              </AreaChart>
            </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-sm text-slate-400">…</div>
            )}
          </div>
        </AdminDataState>
      </Card>

      <Card className="bg-slate-50">
        <h3 className="font-bold text-slate-800 text-sm mb-3">دسترسی سریع</h3>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/packs" className="text-xs px-3 py-2 rounded-lg bg-white border border-slate-200 hover:border-primary/30">
            بسته‌های سؤال
          </Link>
          <Link href="/admin/schedule" className="text-xs px-3 py-2 rounded-lg bg-white border border-slate-200 hover:border-primary/30">
            رویدادهای مدرسه
          </Link>
          <Link href="/admin/attendance" className="text-xs px-3 py-2 rounded-lg bg-white border border-slate-200 hover:border-primary/30">
            حضور و غیاب
          </Link>
        </div>
      </Card>
    </div>
  );
}

function LiveList({
  title,
  empty,
  items,
  loading,
}: {
  title: string;
  empty: string;
  items: { key: string; title: string; sub: string; href: string }[];
  loading: boolean;
}) {
  return (
    <Card>
      <h3 className="font-bold text-slate-800 mb-3">{title}</h3>
      {loading ? (
        <p className="text-sm text-slate-500">…</p>
      ) : items.length === 0 ? (
        <p className="text-sm text-slate-500">{empty}</p>
      ) : (
        <div className="space-y-2">
          {items.map((item) => (
            <div key={item.key} className="p-3 rounded-lg bg-slate-50 border border-slate-100">
              <div className="flex justify-between gap-2">
                <div>
                  <h4 className="text-sm font-bold text-slate-800">{item.title}</h4>
                  <p className="text-xs text-slate-500 mt-0.5">{item.sub}</p>
                </div>
                <Link href={item.href} className="text-xs text-primary flex items-center gap-1 shrink-0">
                  جزئیات <Eye size={12} />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}

function StatCard({
  title,
  value,
  trend,
  icon,
  bg,
  onClick,
}: {
  title: string;
  value: string;
  trend: { text: string; positive: boolean; label: string; detail?: string } | null;
  icon: React.ReactNode;
  bg: string;
  onClick?: () => void;
}) {
  return (
    <div className="cursor-pointer" role="button" tabIndex={0} onClick={onClick} onKeyDown={(e) => e.key === 'Enter' && onClick?.()}>
    <Card className="flex items-start justify-between !p-4 sm:!p-6 hover:shadow-md transition-shadow">
      <div>
        <p className="text-sm font-medium text-slate-500 mb-1">{title}</p>
        <h3 className="text-xl sm:text-2xl font-bold text-slate-900">{value}</h3>
        {trend ? (
          <div
            className={`flex flex-col mt-2 text-xs font-medium ${trend.positive ? 'text-emerald-600' : 'text-rose-600'}`}
            title={trend.detail ?? trend.label}
          >
            <div className="flex items-center gap-1">
              <span>{trend.text}</span>
              <span className="text-slate-400">{trend.label}</span>
            </div>
            {trend.detail ? <span className="text-[10px] text-slate-500 font-normal mt-0.5">{trend.detail}</span> : null}
          </div>
        ) : (
          <p className="text-xs text-slate-400 mt-2">بدون داده مقایسه‌ای</p>
        )}
      </div>
      <div className={`p-3 rounded-xl ${bg}`}>{icon}</div>
    </Card>
    </div>
  );
}
