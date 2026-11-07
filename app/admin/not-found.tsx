import Link from 'next/link';
import { Button } from '@/components/UIComponents';

export default function AdminNotFound() {
  return (
    <div className="flex flex-col items-center justify-center py-24 text-center">
      <h1 className="text-2xl font-bold text-slate-900">صفحهٔ ادمین یافت نشد</h1>
      <p className="text-slate-500 mt-2 text-sm">مسیر اشتباه یا حذف‌شده است.</p>
      <Link href="/admin/dashboard" className="mt-6">
        <Button>بازگشت به داشبورد</Button>
      </Link>
    </div>
  );
}
