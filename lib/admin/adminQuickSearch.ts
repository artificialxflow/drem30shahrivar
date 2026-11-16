/** مسیرهای قابل جستجو در هدر ادمین (v12-4) */
export type AdminSearchHit = {
  type: 'page' | 'user';
  label: string;
  href: string;
  hint?: string;
};

export const ADMIN_SEARCH_PAGES: { label: string; path: string; keywords?: string[] }[] = [
  { label: 'داشبورد', path: '/admin/dashboard', keywords: ['dashboard', 'خانه'] },
  { label: 'کلاس‌های آنلاین', path: '/admin/classes', keywords: ['class', 'ویدئو'] },
  { label: 'مرکز آزمون', path: '/admin/exams', keywords: ['exam', 'آزمون'] },
  { label: 'گزارش پیشرفت', path: '/admin/progress', keywords: ['progress', 'نمره'] },
  { label: 'کاربران', path: '/admin/users', keywords: ['users', 'دانش‌آموز'] },
  { label: 'رویدادهای مدرسه', path: '/admin/schedule', keywords: ['تقویم', 'رویداد'] },
  { label: 'بانک سؤال', path: '/admin/packs', keywords: ['pack', 'بسته'] },
  { label: 'حضور و غیاب', path: '/admin/attendance' },
  { label: 'حسابداری', path: '/admin/accounting', keywords: ['اقساط', 'بدهکار'] },
  { label: 'مانیتورینگ', path: '/admin/monitoring' },
  { label: 'تنظیمات AI', path: '/admin/settings/ai' },
];

export function matchAdminPages(query: string): AdminSearchHit[] {
  const q = query.trim().toLowerCase();
  if (q.length < 1) return [];
  return ADMIN_SEARCH_PAGES.filter((p) => {
    if (p.label.includes(query.trim())) return true;
    return (p.keywords || []).some((k) => k.toLowerCase().includes(q) || q.includes(k.toLowerCase()));
  }).map((p) => ({ type: 'page', label: p.label, href: p.path }));
}