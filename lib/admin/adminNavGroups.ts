import type { ReactNode } from 'react';

export type AdminNavItem = {
  label: string;
  path: string;
  icon: ReactNode;
};

export type AdminNavGroup = {
  id: string;
  label: string;
  items: AdminNavItem[];
};

/** تعریف گروه‌ها در `AdminLayout` با آیکن‌های lucide پر می‌شود */
export const ADMIN_NAV_GROUP_META: { id: string; label: string; paths: string[] }[] = [
  {
    id: 'education',
    label: 'آموزش',
    paths: ['/admin/dashboard', '/admin/curriculum', '/admin/classes', '/admin/books'],
  },
  {
    id: 'exams',
    label: 'آزمون و محتوا',
    paths: ['/admin/packs', '/admin/exams', '/admin/faq'],
  },
  {
    id: 'people',
    label: 'مدیریت کاربران',
    paths: ['/admin/users', '/admin/schedules', '/admin/schedule'],
  },
  {
    id: 'ops',
    label: 'گزارش‌ها و عملیات',
    paths: [
      '/admin/progress',
      '/admin/monitoring',
      '/admin/leaderboard',
      '/admin/messages',
      '/admin/attendance',
      '/admin/accounting',
    ],
  },
  {
    id: 'settings',
    label: 'تنظیمات',
    paths: ['/admin/ai', '/admin/settings/ai'],
  },
];