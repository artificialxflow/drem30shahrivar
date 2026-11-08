import type { LucideIcon } from 'lucide-react';
import {
  BookOpen,
  ClipboardCheck,
  ClipboardList,
  Package,
  Settings,
  Users,
} from 'lucide-react';

export type AdminQuickNavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
};

/** میان‌برهای داشبورد — برچسب‌ها با سایدبار [`AdminLayout`](components/layouts/AdminLayout.tsx) یکسان است. */
export const ADMIN_QUICK_NAV: AdminQuickNavItem[] = [
  { href: '/admin/users', label: 'کاربران', icon: Users },
  { href: '/admin/books', label: 'کتابخانه و منابع', icon: BookOpen },
  { href: '/admin/packs', label: 'بانک سؤال و بسته‌ها', icon: Package },
  { href: '/admin/exams', label: 'آزمون‌ها', icon: ClipboardList },
  { href: '/admin/settings/ai', label: 'تنظیمات', icon: Settings },
  { href: '/admin/attendance', label: 'حضور و غیاب', icon: ClipboardCheck },
];
