'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { 
  UserCheck,
  LayoutDashboard,
  LogOut,
} from 'lucide-react';
import { Button } from '../UIComponents';
import { useAuth } from '@/contexts/AuthContext';
import { HeaderUserChip } from '@/components/layouts/HeaderUserChip';

interface ParentLayoutProps {
  children: React.ReactNode;
}

type LinkedChild = { id: string; phone: string; name: string | null };

export const ParentLayout: React.FC<ParentLayoutProps> = ({ children }) => {
  const router = useRouter();
  const { logout, user } = useAuth();
  const [activeChildLabel, setActiveChildLabel] = useState<string | null>(null);

  const refreshActiveChild = useCallback(async () => {
    try {
      const res = await fetch('/api/parent/children', { credentials: 'include' });
      const data = await res.json();
      const list: LinkedChild[] = res.ok && data.success ? data.children || [] : [];
      if (list.length === 0) {
        setActiveChildLabel(null);
        return;
      }
      const storedId =
        typeof window !== 'undefined' ? sessionStorage.getItem('parentSelectedChildId') : null;
      const active =
        list.find((c) => c.id === storedId) ?? list[0];
      setActiveChildLabel(active.name?.trim() || active.phone);
    } catch {
      setActiveChildLabel(null);
    }
  }, []);

  useEffect(() => {
    void refreshActiveChild();
    const onSelect = () => void refreshActiveChild();
    window.addEventListener('parent-selected-child', onSelect);
    return () => window.removeEventListener('parent-selected-child', onSelect);
  }, [refreshActiveChild]);

  const handleLogout = async () => {
    await logout();
    router.push('/');
  };

  return (
    <div className="min-h-screen bg-slate-50" dir="rtl">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-8">
            <Link href="/parent/dashboard" className="flex items-center gap-2 font-bold text-xl text-emerald-600">
              <UserCheck size={28} />
              <span>پنل والدین</span>
            </Link>
            <nav className="hidden md:flex items-center gap-6">
              <Link 
                href="/parent/dashboard" 
                className="text-slate-600 hover:text-emerald-600 font-medium"
              >
                داشبورد فرزند
              </Link>
              <span className="text-slate-300">|</span>
              <span className="text-slate-500 text-sm">
                فرزند فعال:{' '}
                <span className="font-bold text-slate-800">
                  {activeChildLabel ?? 'هنوز متصل نشده'}
                </span>
              </span>
            </nav>
          </div>
          <div className="flex items-center gap-4">
            <HeaderUserChip user={user} subtitle="پنل والد" />
            <Button
              variant="outline"
              size="sm"
              icon={<LogOut size={16}/>}
              onClick={handleLogout}
            >
              خروج
            </Button>
          </div>
        </div>
      </header>
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>
    </div>
  );
};

