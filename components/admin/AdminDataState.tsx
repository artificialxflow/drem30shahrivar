'use client';

import React from 'react';
import { Button } from '@/components/UIComponents';
import { AlertCircle, RefreshCw } from 'lucide-react';

type Props = {
  loading?: boolean;
  error?: string | null;
  empty?: boolean;
  emptyMessage?: string;
  onRetry?: () => void;
  children: React.ReactNode;
  className?: string;
};

export function AdminDataState({
  loading,
  error,
  empty,
  emptyMessage = 'داده‌ای موجود نیست',
  onRetry,
  children,
  className = '',
}: Props) {
  if (loading) {
    return (
      <div className={`flex flex-col items-center justify-center py-12 text-slate-500 ${className}`}>
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mb-3" />
        <p className="text-sm">در حال بارگذاری…</p>
      </div>
    );
  }
  if (error) {
    return (
      <div
        className={`rounded-xl border border-rose-200 bg-rose-50 p-6 flex flex-col items-center gap-3 text-center ${className}`}
      >
        <AlertCircle className="text-rose-600" size={28} />
        <p className="text-sm text-rose-900">{error}</p>
        {onRetry ? (
          <Button variant="outline" size="sm" icon={<RefreshCw size={14} />} onClick={onRetry}>
            تلاش دوباره
          </Button>
        ) : null}
      </div>
    );
  }
  if (empty) {
    return <motionlessDiv className={`py-8 text-center text-sm text-slate-500 ${className}`}>{emptyMessage}</motionlessDiv>;
  }
  return <>{children}</>;
}

function motionlessDiv({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={className}>{children}</div>;
}