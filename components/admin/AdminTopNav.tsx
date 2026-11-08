'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Users, BookOpen, Package, ClipboardList, Settings, ClipboardCheck } from 'lucide-react';

const items = [
  { href: '/admin/users', label: 'کاربران', icon: Users },
  { href: '/admin/books', label: 'کتابخانه و منابع', icon: BookOpen },
  { href: '/admin/packs', label: 'بانک سؤال و بسته‌ها', icon: Package },
  { href: '/admin/exams', label: 'آزمون‌ها', icon: ClipboardList },
  { href: '/admin/settings/ai', label: 'تنظیمات', icon: Settings },
  { href: '/admin/attendance', label: 'حضور و غیاب', icon: ClipboardCheck },
];

export function AdminTopNav() {
  const pathname = usePathname();
  return (
    <div className="bg-white border-b border-slate-200 px-2 lg:px-6 overflow-x-auto">
      <div className="flex items-center gap-1 min-h-11">
        {items.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname?.startsWith(`${href}/`);
          return (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs sm:text-sm whitespace-nowrap transition-colors ${
                active ? 'bg-primary/10 text-primary font-medium' : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Icon size={16} />
              {label}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
