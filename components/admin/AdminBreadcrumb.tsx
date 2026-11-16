'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const LABELS: Record<string, string> = {
  admin: 'ادمین',
  dashboard: 'داشبورد',
  curriculum: 'مدیریت دروس',
  users: 'کاربران',
  schedules: 'برنامه‌ریزی دانش‌آموزان',
  schedule: 'رویدادهای مدرسه',
  books: 'کتابخانه و منابع',
  packs: 'بانک سؤال و بسته‌ها',
  exams: 'آزمون‌ها',
  classes: 'کلاس‌های آنلاین',
  progress: 'گزارش پیشرفت',
  ai: 'دستیار آموزشی',
  faq: 'سؤالات متداول AI',
  monitoring: 'مانیتورینگ',
  leaderboard: 'لیدربورد',
  messages: 'پیام‌های آماده',
  attendance: 'حضور و غیاب',
  accounting: 'حسابداری',
  settings: 'تنظیمات',
  new: 'جدید',
  recordings: 'رکوردها',
};

export function AdminBreadcrumb() {
  const pathname = usePathname() || '';
  const segments = pathname.split('/').filter(Boolean);
  if (pathname === '/admin/dashboard' || segments.length <= 1) return null;

  const crumbs: { href: string; label: string }[] = [];
  let acc = '';
  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    acc += `/${seg}`;
    if (seg === 'admin') continue;
    if (seg === 'settings' && segments[i + 1] === 'ai') {
      crumbs.push({ href: '/admin/settings/ai', label: 'تنظیمات AI' });
      acc += '/ai';
      i += 1;
      continue;
    }
    const label = LABELS[seg] ?? (seg.length > 20 ? 'جزئیات' : 'صفحه');
    crumbs.push({ href: acc, label });
  }

  if (crumbs.length === 0) return null;

  return (
    <nav className="text-xs text-slate-500 mb-4 flex flex-wrap items-center gap-1" aria-label="مسیر">
      <Link href="/admin/dashboard" className="hover:text-primary">
        داشبورد
      </Link>
      {crumbs.map((c, i) => (
        <span key={c.href} className="flex items-center gap-1">
          <span className="text-slate-300">/</span>
          {i === crumbs.length - 1 ? (
            <span className="text-slate-800 font-medium">{c.label}</span>
          ) : (
            <Link href={c.href} className="hover:text-primary">
              {c.label}
            </Link>
          )}
        </span>
      ))}
    </nav>
  );
}