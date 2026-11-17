'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { LiveExamMonitor } from '@/components/admin/LiveExamMonitor';

export default function MonitoringPage() {
  const searchParams = useSearchParams();
  const examId = searchParams.get('examId')?.trim() || null;

  return (
    <div className="space-y-6" dir="rtl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">مانیتورینگ آزمون</h1>
        <p className="text-slate-500 text-sm mt-1">
          درصد پیشرفت از پاسخ‌های ذخیره‌شده دانش‌آموز (هر ~۱۵ ثانیه) + به‌روزرسانی فوری با سوکت برای ادمین.
        </p>
      </div>
      <LiveExamMonitor examId={examId} autoRefreshMs={6000} showViolations />
      <p className="text-xs text-slate-500">
        <Link href="/admin/exams" className="text-primary underline">
          مرکز آزمون
        </Link>{' '}
        — تب «در حال برگزاری» نمای فشرده همین مانیتور را دارد.
      </p>
    </div>
  );
}