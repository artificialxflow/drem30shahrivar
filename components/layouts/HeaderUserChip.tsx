'use client';

import React, { useState, useRef, useEffect } from 'react';
import { ProfileAvatar } from '@/components/ui/ProfileAvatar';
import type { User } from '@/contexts/AuthContext';

const roleLabels: Record<string, string> = {
  admin: 'مدیر',
  student: 'دانش‌آموز',
  parent: 'والد',
  guard: 'مراقب',
};

type Props = {
  user: User | null;
  subtitle?: string;
  align?: 'start' | 'end';
};

export function HeaderUserChip({ user, subtitle, align = 'end' }: Props) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  const displayName = user?.name?.trim() || 'کاربر';
  const phone = user?.phone || '—';
  const role = user?.role ? roleLabels[user.role] || user.role : '—';

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-3 pr-2 rounded-lg hover:bg-slate-50 transition-colors text-right"
        aria-label="پروفایل حساب"
        aria-expanded={open}
      >
        <div className={`hidden md:block ${align === 'end' ? 'text-left' : ''}`}>
          <p className="text-sm font-medium text-slate-900">{displayName}</p>
          <p className="text-xs text-slate-500">{subtitle || role}</p>
        </div>
        <ProfileAvatar name={displayName || phone} size="md" />
      </button>
      {open ? (
        <div
          className="absolute top-full mt-2 z-50 min-w-[220px] bg-white border border-slate-200 rounded-xl shadow-lg p-4 text-sm text-slate-700"
          style={{ [align === 'end' ? 'left' : 'right']: 0 }}
        >
          <p className="font-bold text-slate-900 mb-2">حساب جاری</p>
          <dl className="space-y-2 text-xs">
            <div className="flex justify-between gap-3">
              <dt className="text-slate-500">نام</dt>
              <dd className="font-medium">{displayName}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-slate-500">موبایل</dt>
              <dd className="font-mono" dir="ltr">{phone}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-slate-500">نقش</dt>
              <dd>{role}</dd>
            </div>
            {user?.isVerified !== undefined ? (
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500">تأیید</dt>
                <dd>{user.isVerified ? 'بله' : 'خیر'}</dd>
              </div>
            ) : null}
          </dl>
          <p className="text-[10px] text-slate-400 mt-3 leading-relaxed">
            برای UAT مطمئن شوید دانش‌آموز با همین شماره وارد پنل شده است.
          </p>
        </div>
      ) : null}
    </div>
  );
}