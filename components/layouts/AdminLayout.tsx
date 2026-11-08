'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { 
  LayoutDashboard, 
  BookOpen, 
  Users, 
  Calendar, 
  LogOut, 
  Menu, 
  X, 
  Bell, 
  Search,
  GraduationCap,
  ChevronRight,
  ClipboardList,
  Package,
  Trophy,
  MessageCircle,
  ClipboardCheck,
  Activity,
  Video,
  BarChart,
  Sparkles,
  HelpCircle,
} from 'lucide-react';
import { Button } from '../UIComponents';
import { useAuth } from '@/contexts/AuthContext';
import { AdminTopNav } from '@/components/admin/AdminTopNav';
import { AdminBreadcrumb } from '@/components/admin/AdminBreadcrumb';

interface AdminLayoutProps {
  children: React.ReactNode;
}

export const AdminLayout: React.FC<AdminLayoutProps> = ({ children }) => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const router = useRouter();
  const pathname = usePathname();
  const { logout, user } = useAuth();
  const isGuard = user?.role === 'guard';

  const handleLogout = async () => {
    await logout();
    router.push('/');
  };

  const allNavItems = [
    { label: 'داشبورد', icon: <LayoutDashboard size={20} />, path: '/admin/dashboard' },
    { label: 'مدیریت دروس', icon: <BookOpen size={20} />, path: '/admin/curriculum' },
    { label: 'کاربران', icon: <Users size={20} />, path: '/admin/users' },
    { label: 'برنامه‌ریزی دانش‌آموزان', icon: <Calendar size={20} />, path: '/admin/schedules' },
    { label: 'تقویم مدرسه', icon: <Calendar size={20} />, path: '/admin/schedule' },
    { label: 'کتابخانه و منابع', icon: <BookOpen size={20} />, path: '/admin/books' },
    { label: 'بانک سؤال و بسته‌ها', icon: <Package size={20} />, path: '/admin/packs' },
    { label: 'آزمون‌ها', icon: <ClipboardList size={20} />, path: '/admin/exams' },
    { label: 'کلاس‌های آنلاین', icon: <Video size={20} />, path: '/admin/classes' },
    { label: 'گزارش پیشرفت', icon: <BarChart size={20} />, path: '/admin/progress' },
    { label: 'دستیار آموزشی', icon: <Sparkles size={20} />, path: '/admin/ai' },
    { label: 'تنظیمات AI', icon: <Sparkles size={20} />, path: '/admin/settings/ai' },
    { label: 'FAQ هوش مصنوعی', icon: <HelpCircle size={20} />, path: '/admin/faq' },
    { label: 'مانیتورینگ', icon: <Activity size={20} />, path: '/admin/monitoring' },
    { label: 'لیدربورد', icon: <Trophy size={20} />, path: '/admin/leaderboard' },
    { label: 'پیام‌های آماده', icon: <MessageCircle size={20} />, path: '/admin/messages' },
    { label: 'حضور و غیاب', icon: <ClipboardCheck size={20} />, path: '/admin/attendance' },
    { label: 'حسابداری', icon: <BarChart size={20} />, path: '/admin/accounting' },
  ];

  const navItems = isGuard
    ? allNavItems.filter((item) => item.path === '/admin/attendance')
    : allNavItems;

  return (
    <div className="min-h-screen bg-slate-50 flex" dir="rtl">
      {/* Mobile Overlay */}
      {isMobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside 
        className={`
          fixed lg:static inset-y-0 right-0 z-50 bg-white border-l border-slate-200 transition-all duration-300 ease-in-out flex flex-col
          ${isSidebarOpen ? 'w-64' : 'w-20 hidden lg:flex'}
          ${isMobileMenuOpen ? 'translate-x-0' : 'translate-x-full lg:translate-x-0'}
        `}
      >
        <div className="h-16 flex items-center justify-between px-4 border-b border-slate-100">
          <div className="flex items-center gap-2 overflow-hidden">
            <div className="bg-primary/10 p-2 rounded-lg text-primary">
              <GraduationCap size={24} />
            </div>
            {isSidebarOpen && <span className="font-bold text-xl text-slate-800">drem.ir - دکتر امامی</span>}
          </div>
          <button 
            onClick={() => setIsSidebarOpen(!isSidebarOpen)} 
            className="p-1 hover:bg-slate-100 rounded-md text-slate-500 hidden lg:block"
          >
            {isSidebarOpen ? <ChevronRight size={20} /> : <Menu size={20} />}
          </button>
          <button 
            onClick={() => setIsMobileMenuOpen(false)} 
            className="p-1 hover:bg-slate-100 rounded-md text-slate-500 lg:hidden"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const isActive = pathname === item.path || pathname?.startsWith(item.path + '/');
            return (
              <Link
                key={item.path}
                href={item.path}
                className={`
                  flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors group
                  ${isActive 
                    ? 'bg-primary/10 text-primary font-medium' 
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}
                `}
              >
                <span className={isSidebarOpen ? '' : 'mx-auto'}>{item.icon}</span>
                {isSidebarOpen && <span>{item.label}</span>}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-100">
          <button 
            onClick={handleLogout}
            className={`
              flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-error hover:bg-red-50 transition-colors
              ${!isSidebarOpen && 'justify-center'}
            `}
          >
            <LogOut size={20} />
            {isSidebarOpen && <span>خروج</span>}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-4 lg:px-8">
          <button 
            onClick={() => setIsMobileMenuOpen(true)}
            className="p-2 -mr-2 text-slate-500 lg:hidden"
          >
            <Menu size={24} />
          </button>

          <div className="flex-1 max-w-xl px-4 hidden sm:block">
            <div className="relative">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input 
                type="text" 
                placeholder="جستجو در پنل..." 
                className="w-full bg-slate-100 border-none rounded-lg py-2 pr-10 pl-4 text-sm focus:ring-2 focus:ring-primary/20"
              />
            </div>
          </div>

          <div className="flex items-center gap-4">
            <button className="relative p-2 text-slate-500 hover:bg-slate-100 rounded-full transition-colors">
              <Bell size={20} />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-error rounded-full ring-2 ring-white"></span>
            </button>
            <div className="flex items-center gap-3 pr-4 border-r border-slate-200">
              <div className="hidden md:block text-left">
                <p className="text-sm font-medium text-slate-900">مدیر سیستم</p>
                <p className="text-xs text-slate-500">admin@drem.ir</p>
              </div>
              <img 
                src="https://picsum.photos/40/40" 
                alt="Profile" 
                className="w-10 h-10 rounded-full border-2 border-white shadow-sm"
              />
            </div>
          </div>
        </header>

        {!isGuard && pathname === '/admin/dashboard' && <AdminTopNav />}
        <main className="flex-1 p-4 lg:p-8 overflow-y-auto text-slate-900 font-[family-name:var(--font-vazirmatn,Vazirmatn,system-ui)]">
          {!isGuard && <AdminBreadcrumb />}
          <div className="max-w-[1600px] mx-auto w-full space-y-6">{children}</div>
        </main>
      </div>
    </div>
  );
};

