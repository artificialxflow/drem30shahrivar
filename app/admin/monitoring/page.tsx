'use client';

import Link from 'next/link';
import { LiveExamMonitor } from '@/components/admin/LiveExamMonitor';

export default function MonitoringPage() {
  return (
    <div className="space-y-6" dir="rtl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">مانیتورینگ آزمون</h1>
        <p className="text-slate-500 text-sm mt-1">
          پیشرفت از پایگاه داده به‌روز می‌شود؛ رویداد تخلف با blur/تب در حین آزمون ثبت می‌شود.
        </p>
      </div>
      <LiveExamMonitor autoRefreshMs={8000} showViolations />
      <p className="text-xs text-slate-500">
        <Link href="/admin/exams" className="text-primary underline">
          مرکز آزمون
        </Link>{' '}
        — تب «در حال برگزاری» همان نمای زنده را نشان می‌دهد.
      </p>
    </div>
  );
}
