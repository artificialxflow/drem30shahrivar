'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { 
  GraduationCap,
  LayoutDashboard,
  ClipboardList,
  Calendar,
  User,
  LogOut,
  TrendingUp,
} from 'lucide-react';
import { Button } from '../UIComponents';
import { useAuth } from '@/contexts/AuthContext';

interface StudentLayoutProps {
  children: React.ReactNode;
}

export const StudentLayout: React.FC<StudentLayoutProps> = ({ children }) => {
  const pathname = usePathname();
  const router = useRouter();
  const { logout } = useAuth();
  const [accessDenied, setAccessDenied] = useState(false);
  useEffect(() => {
    if (typeof window === 'undefined') return;
    setAccessDenied(new URLSearchParams(window.location.search).get('access') === 'admin_denied');
  }, [pathname]);

  const handleLogout = async () => {
    await logout();
    router.push('/');
  };

  const navItems = [
    { label: 'داشبورد', icon: <LayoutDashboard size={20} />, path: '/student/dashboard' },
    { label: 'آزمون‌ها', icon: <ClipboardList size={20} />, path: '/student/exams' },
    { label: 'برنامه مطالعاتی', icon: <Calendar size={20} />, path: '/student/schedule' },
    { label: 'نقشه پیشرفت', icon: <TrendingUp size={20} />, path: '/student/progress' },
  ];

  return (
    <div className="min-h-screen bg-slate-50" dir="rtl">
      {accessDenied ? (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-2 text-sm text-amber-900 text-center">
          دسترسی به پنل ادمین برای نقش دانش‌آموز مجاز نیست.
        </div>
      ) : null}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-8">
            <Link href="/student/dashboard" className="flex items-center gap-2 font-bold text-xl text-secondary">
              <GraduationCap size={24} />
              <span>drem.ir - دکتر امامی</span>
            </Link>
            <nav className="hidden md:flex items-center gap-6">
              {navItems.map((item) => {
                const isActive = pathname === item.path || pathname?.startsWith(item.path + '/');
                return (
                  <Link
                    key={item.path}
                    href={item.path}
                    className={`font-medium transition-colors ${
                      isActive
                        ? 'text-secondary'
                        : 'text-slate-600 hover:text-secondary'
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 bg-indigo-50 text-indigo-700 px-3 py-1.5 rounded-full text-sm font-medium">
              <span>تراز: ۶,۸۰۰</span>
            </div>
            <img 
              src="https://picsum.photos/32/32" 
              className="w-8 h-8 rounded-full border-2 border-white shadow-sm" 
              alt="User" 
            />
            <button
              onClick={handleLogout}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-red-600 hover:bg-red-50 transition-colors"
              title="خروج"
            >
              <LogOut size={18} />
              <span className="hidden sm:inline text-sm font-medium">خروج</span>
            </button>
          </div>
        </div>
      </header>
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>
    </div>
  );
};

