'use client';

import React, { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
import { useParams, useRouter } from 'next/navigation';
import { Card, Button } from '@/components/UIComponents';
import { AlertCircle } from 'lucide-react';
import { VideoErrorBoundary } from '@/components/video/ErrorBoundary';
import { useAuth } from '@/contexts/AuthContext';

// Lazy load VideoRoom برای بهینه‌سازی performance
const VideoRoom = dynamic(() => import('@/components/video/VideoRoom').then(mod => ({ default: mod.VideoRoom })), {
  ssr: false,
  loading: () => (
    <div className="flex items-center justify-center h-screen" dir="rtl">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
        <p className="text-slate-600">در حال بارگذاری کلاس...</p>
      </div>
    </div>
  ),
});

export default function ClassRoomPage() {
  const params = useParams();
  const router = useRouter();
  
  // Extract classId immediately to avoid serialization issues with params
  // In Next.js 16, useParams() in client components returns params directly,
  // but we extract it immediately to prevent React DevTools from trying to serialize the params object
  // This fixes the "params are being enumerated" error in Next.js 16
  const classId = (params?.classId as string) || '';
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [classData, setClassData] = useState<any>(null);
  const [showTabletPoc, setShowTabletPoc] = useState(true);

  const userName = user?.name || user?.phone || 'معلم';
  const userId = user?.id || `user-${Date.now()}`;

  useEffect(() => {
    if (!classId) {
      setError('شناسه کلاس یافت نشد');
      setIsLoading(false);
      return;
    }

    const loadClass = async () => {
      try {
        // بارگذاری اطلاعات کلاس از API
        const classResponse = await fetch(`/api/admin/classes/${classId}`);
        if (!classResponse.ok) {
          throw new Error('کلاس یافت نشد');
        }

        const classResult = await classResponse.json();
        if (!classResult.success || !classResult.class) {
          throw new Error('کلاس یافت نشد');
        }

        const classDataResult = classResult.class;
        setClassData(classDataResult);

        // بررسی وجود roomName
        if (!classDataResult.roomName) {
          setError('نام اتاق کلاس تنظیم نشده است. لطفاً ابتدا نام اتاق را در اطلاعات کلاس تنظیم کنید.');
          setIsLoading(false);
          return;
        }

        setIsLoading(false);
      } catch (err: any) {
        setError(err.message || 'خطا در بارگذاری کلاس');
        setIsLoading(false);
      }
    };

    loadClass();
  }, [classId]);

  if (isLoading) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-[#f8fafc] z-50" dir="rtl">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-slate-600">در حال بارگذاری کلاس...</p>
        </div>
      </div>
    );
  }

  if (error || !classData) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-[#f8fafc] z-50" dir="rtl">
        <Card className="max-w-md">
          <div className="text-center">
            <AlertCircle className="mx-auto text-red-500 mb-4" size={48} />
            <h2 className="text-xl font-bold text-slate-900 mb-2">خطا</h2>
            <p className="text-slate-600 mb-4">{error || 'خطا در اتصال به کلاس'}</p>
            <div className="flex flex-col gap-2 mt-4">
              <Button 
                variant="outline"
                onClick={() => router.push('/admin/classes')}
              >
                بازگشت به لیست کلاس‌ها
              </Button>
            </div>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50">
      {showTabletPoc && (
        <div
          className="absolute top-3 left-3 right-3 z-[60] max-w-lg mr-auto ml-0 bg-slate-900/90 text-white text-sm rounded-lg px-4 py-3 shadow-lg"
          dir="rtl"
        >
          <p className="font-medium mb-1">POC v6-4 — نمایش تبلت</p>
          <p className="text-slate-200 text-xs leading-relaxed">
            برای اشتراک تبلت/وایت‌بورد از دکمه <strong>Share screen</strong> مرورگر در جلسه استفاده کنید (MVP v7).
          </p>
          <button
            type="button"
            className="mt-2 text-xs underline text-sky-300"
            onClick={() => setShowTabletPoc(false)}
          >
            بستن
          </button>
        </div>
      )}
      <VideoErrorBoundary>
        <VideoRoom
          roomId={classData.roomName}
          userId={userId}
          userName={userName}
          classId={classId}
          onLeave={() => router.push('/admin/classes')}
          className={classData.name}
          subject={classData.subject}
        />
      </VideoErrorBoundary>
    </div>
  );
}
