'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { ProfileAvatar } from '@/components/ui/ProfileAvatar';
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
  GraduationCap,
  ChevronRight,
  ChevronDown,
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
import { useAuth } from '@/contexts/AuthContext';
import { AdminBreadcrumb } from '@/components/admin/AdminBreadcrumb';
import { AdminGlobalSearch } from '@/components/admin/AdminGlobalSearch';
import { ADMIN_NAV_GROUP_META } from '@/lib/admin/adminNavGroups';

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

  const allNavItems = useMemo(
    () => [
      { label: 'داشبورد', icon: <LayoutDashboard size={20} />, path: '/admin/dashboard' },
      { label: 'مدیریت دروس', icon: <BookOpen size={20} />, path: '/admin/curriculum' },
      { label: 'کلاس‌های آنلاین', icon: <Video size={20} />, path: '/admin/classes' },
      { label: 'کتابخانه و منابع', icon: <BookOpen size={20} />, path: '/admin/books' },
      { label: 'بانک سؤال و بسته‌ها', icon: <Package size={20} />, path: '/admin/packs' },
      { label: 'آزمون‌ها', icon: <ClipboardList size={20} />, path: '/admin/exams' },
      { label: 'FAQ هوش مصنوعی', icon: <HelpCircle size={20} />, path: '/admin/faq' },
      { label: 'کاربران', icon: <Users size={20} />, path: '/admin/users' },
      { label: 'برنامه‌ریزی دانش‌آموزان', icon: <Calendar size={20} />, path: '/admin/schedules' },
      { label: 'رویدادهای مدرسه', icon: <Calendar size={20} />, path: '/admin/schedule' },
      { label: 'گزارش پیشرفت', icon: <BarChart size={20} />, path: '/admin/progress' },
      { label: 'مانیتورینگ', icon: <Activity size={20} />, path: '/admin/monitoring' },
      { label: 'لیدربورد', icon: <Trophy size={20} />, path: '/admin/leaderboard' },
      { label: 'پیام‌های آماده', icon: <MessageCircle size={20} />, path: '/admin/messages' },
      { label: 'حضور و غیاب', icon: <ClipboardCheck size={20} />, path: '/admin/attendance' },
      { label: 'حسابداری', icon: <BarChart size={20} />, path: '/admin/accounting' },
      { label: 'دستیار آموزشی', icon: <Sparkles size={20} />, path: '/admin/ai' },
      { label: 'تنظیمات AI', icon: <Sparkles size={20} />, path: '/admin/settings/ai' },
    ],
    [],
  );

  const guardItems = allNavItems.filter((item) => item.path === '/admin/attendance');

  const navGroups = useMemo(() => {
    const itemByPath = new Map(allNavItems.map((i) => [i.path, i]));
    return ADMIN_NAV_GROUP_META.map((g) => ({
      ...g,
      items: g.paths.map((p) => itemByPath.get(p)).filter(Boolean) as typeof allNavItems,
    })).filter((g) => g.items.length > 0);
  }, [allNavItems]);

  const activeGroupId = useMemo(() => {
    const hit = navGroups.find((g) =>
      g.items.some((i) => pathname === i.path || pathname?.startsWith(`${i.path}/`)),
    );
    return hit?.id ?? navGroups[0]?.id ?? null;
  }, [navGroups, pathname]);

  const [openGroupId, setOpenGroupId] = useState<string | null>(null);

  useEffect(() => {
    if (activeGroupId) setOpenGroupId(activeGroupId);
  }, [activeGroupId]);

  const toggleGroup = (groupId: string) => {
    setOpenGroupId((prev) => (prev === groupId ? null : groupId));
  };

  const currentPageTitle =
    allNavItems.find((i) => pathname === i.path || pathname?.startsWith(`${i.path}/`))?.label ?? 'پنل مدیر';

  return (
    <div className="min-h-screen bg-slate-50 flex" dir="rtl">
      {isMobileMenuOpen && (
        <div className="fixed inset-0 bg-black/50 z-40 lg:hidden" onClick={() => setIsMobileMenuOpen(false)} />
      )}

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
            {isSidebarOpen && <span className="font-bold text-xl text-slate-800">drem.ir</span>}
          </div>
          <button
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="p-1 hover:bg-slate-100 rounded-md text-slate-500 hidden lg:block"
          >
            {isSidebarOpen ? <ChevronRight size={20} /> : <Menu size={20} />}
          </button>
          <button onClick={() => setIsMobileMenuOpen(false)} className="p-1 hover:bg-slate-100 rounded-md text-slate-500 lg:hidden">
            <X size={20} />
          </button>
        </div>

        <nav className="flex-1 p-4 overflow-y-auto space-y-4">
          {isGuard
            ? guardItems.map((item) => (
                <NavLink key={item.path} item={item} pathname={pathname} isSidebarOpen={isSidebarOpen} onNavigate={() => setIsMobileMenuOpen(false)} />
              ))
            : navGroups.map((group) => {
                const isOpen = openGroupId === group.id;
                const groupHasActive = group.items.some(
                  (i) => pathname === i.path || pathname?.startsWith(`${i.path}/`),
                );
                return (
                  <div key={group.id} className="rounded-lg border border-transparent">
                    {isSidebarOpen ? (
                      <button
                        type="button"
                        onClick={() => toggleGroup(group.id)}
                        className={`flex w-full items-center justify-between gap-2 px-3 py-2 rounded-lg text-sm font-semibold transition-colors min-h-11 ${
                          groupHasActive ? 'text-slate-800' : 'text-slate-600 hover:bg-slate-50'
                        }`}
                        aria-expanded={isOpen}
                      >
                        <span>{group.label}</span>
                        <ChevronDown
                          size={16}
                          className={`shrink-0 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
                        />
                      </button>
                    ) : null}
                    {(!isSidebarOpen || isOpen) && (
                      <div className={`space-y-0.5 ${isSidebarOpen ? 'pr-1 pb-1' : ''}`}>
                        {group.items.map((item) => (
                          <NavLink
                            key={item.path}
                            item={item}
                            pathname={pathname}
                            isSidebarOpen={isSidebarOpen}
                            onNavigate={() => setIsMobileMenuOpen(false)}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
        </nav>

        <div className="p-4 border-t border-slate-100">
          <button
            onClick={handleLogout}
            className={`flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-error hover:bg-red-50 transition-colors ${!isSidebarOpen && 'justify-center'}`}
          >
            <LogOut size={20} />
            {isSidebarOpen && <span>خروج</span>}
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-4 lg:px-8 gap-2">
          <button onClick={() => setIsMobileMenuOpen(true)} className="p-2 -mr-2 text-slate-500 lg:hidden" aria-label="منو">
            <Menu size={24} />
          </button>
          <p className="text-sm font-medium text-slate-700 lg:hidden truncate flex-1">{currentPageTitle}</p>

          <div className="flex-1 max-w-xl px-2 sm:px-4 min-w-0">
            <AdminGlobalSearch className="max-w-xl mx-auto" />
          </div>

          <div className="flex items-center gap-4">
            <button className="relative p-2 text-slate-500 hover:bg-slate-100 rounded-full transition-colors" type="button">
              <Bell size={20} />
            </button>
            <div className="flex items-center gap-3 pr-4 border-r border-slate-200">
              <div className="hidden md:block text-left">
                <p className="text-sm font-medium text-slate-900">مدیر سیستم</p>
                <p className="text-xs text-slate-500">پنل مدیریت</p>
              </div>
              <ProfileAvatar name="مدیر" size="md" />
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-8 overflow-y-auto overflow-x-hidden text-slate-900 font-[family-name:var(--font-vazirmatn,Vazirmatn,system-ui)]">
          {!isGuard && <AdminBreadcrumb />}
          <div className="max-w-[1600px] mx-auto w-full space-y-6">{children}</div>
        </main>
      </div>
    </div>
  );
};

function NavLink({
  item,
  pathname,
  isSidebarOpen,
  onNavigate,
}: {
  item: { label: string; icon: React.ReactNode; path: string };
  pathname: string | null;
  isSidebarOpen: boolean;
  onNavigate: () => void;
}) {
  const isActive = pathname === item.path || pathname?.startsWith(`${item.path}/`);
  return (
    <Link
      href={item.path}
      onClick={onNavigate}
      className={`
        flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors min-h-11
        ${isActive ? 'bg-primary/10 text-primary font-medium' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}
      `}
    >
      <span className={isSidebarOpen ? '' : 'mx-auto'}>{item.icon}</span>
      {isSidebarOpen && <span className="text-sm">{item.label}</span>}
    </Link>
  );
}
