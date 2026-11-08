'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ADMIN_QUICK_NAV } from '@/lib/admin/adminQuickNav';

export function AdminTopNav() {
  const pathname = usePathname();
  return (
    <div className="bg-white border-b border-slate-200 px-2 lg:px-6 overflow-x-auto">
      <div className="flex items-center gap-1 min-h-11">
        {ADMIN_QUICK_NAV.map(({ href, label, icon: Icon }) => {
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
