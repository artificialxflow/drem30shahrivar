'use client';

import { Card, Badge, Button } from '@/components/UIComponents';
import dynamic from 'next/dynamic';
import { Play, Pause, Clock3 } from 'lucide-react';
import { ProgressStats } from '@/types';

// Lazy loading برای نمودار
const ProgressDonutChart = dynamic(() => import('@/components/charts/ProgressDonutChart').then(mod => ({ default: mod.ProgressDonutChart })), {
  ssr: false,
});

type MonitorRow = {
  id: number;
  name: string;
  grade: string;
  status: 'running' | 'finished' | 'absent';
  remaining: string;
  total: string;
  progress?: number; // درصد پیشرفت در آزمون
};

const monitorRows: MonitorRow[] = [
  { id: 1, name: 'الهه داودیان', grade: 'یازدهم _ 12', status: 'absent', remaining: '00:20:00', total: '00:20:00', progress: 0 },
  { id: 2, name: 'آتوسا نیا', grade: 'دوازدهم _ 12', status: 'running', remaining: '00:30:00', total: '00:30:00', progress: 65 },
  { id: 3, name: 'آرتین حبیب زاده', grade: 'دوازدهم _ 12', status: 'running', remaining: '00:30:00', total: '00:30:00', progress: 45 },
  { id: 4, name: 'آرین خلیلیان', grade: 'یازدهم _ 12', status: 'running', remaining: '00:30:00', total: '00:30:00', progress: 80 },
  { id: 5, name: 'آنتیا نیکو مرام', grade: 'دوازدهم _ 12', status: 'running', remaining: '00:30:00', total: '00:30:00', progress: 30 },
];

// تابع برای تبدیل progress به stats
const getProgressStats = (progress: number): ProgressStats => {
  return {
    completed: progress,
    inProgress: 0,
    pending: 100 - progress,
    needsPractice: 0,
    total: 100,
  };
};

export default function MonitoringPage() {
  return (
    <div className="space-y-6">
      <Card className="bg-amber-50 border-amber-200">
        <p className="text-sm text-amber-900">
          <strong>به‌زودی:</strong> مانیتورینگ زنده به signaling و جلسات آزمون متصل می‌شود. دکمه‌های کنترل تا آن زمان غیرفعال هستند.
        </p>
      </Card>
      <div className="flex flex-col sm:flex-row justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">مانیتورینگ آزمون</h1>
          <p className="text-slate-500 text-sm mt-1">نمایش نمونه UI — داده mock</p>
        </div>
        <Button size="sm" variant="outline" icon={<Clock3 size={16} />} disabled title="به‌روزرسانی زنده در فاز بعدی فعال می‌شود">به‌روزرسانی زنده</Button>
      </div>

      <Card>
        <div className="grid grid-cols-1 gap-3">
          {monitorRows.map((row) => (
            <div
              key={row.id}
              className={`flex flex-col md:flex-row md:items-center md:justify-between gap-3 p-4 rounded-xl border ${
                row.status === 'absent' ? 'bg-rose-50 border-rose-100' : 'bg-emerald-50 border-emerald-100'
              }`}
            >
              <div className="flex items-center gap-3">
                <Button size="sm" variant="ghost" icon={row.status === 'running' ? <Pause size={14} /> : <Play size={14} />} disabled title="کنترل آزمون در این نسخه فقط نمایشی است">
                  {row.status === 'running' ? 'توقف' : 'شروع'}
                </Button>
                <div>
                  <p className="font-bold text-slate-800 text-sm">{row.name}</p>
                  <p className="text-xs text-slate-500">{row.grade}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                {row.progress !== undefined && row.status === 'running' && (
                  <div className="w-16 h-16 flex-shrink-0">
                    <ProgressDonutChart
                      stats={getProgressStats(row.progress)}
                      size="sm"
                      showLegend={false}
                      showCenterText={true}
                    />
                  </div>
                )}
              </div>
              <div className="flex items-center gap-3 text-xs text-slate-600">
                <div className="bg-white/60 border border-white/70 rounded-lg px-3 py-2 shadow-sm">
                  <span className="text-slate-500">کل</span> • <span className="font-bold">{row.total}</span>
                </div>
                <div className="bg-white/60 border border-white/70 rounded-lg px-3 py-2 shadow-sm">
                  <span className="text-slate-500">باقی‌مانده</span> • <span className="font-bold">{row.remaining}</span>
                </div>
                <Badge variant={row.status === 'absent' ? 'error' : row.status === 'finished' ? 'neutral' : 'success'}>
                  {row.status === 'absent' ? 'غایب' : row.status === 'finished' ? 'پایان' : 'درحال اجرا'}
                </Badge>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

