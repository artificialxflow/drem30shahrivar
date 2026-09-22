'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Card, Button, Badge } from '@/components/UIComponents';
import { InstagramExportModal } from '@/components/video/InstagramExportModal';
import { pollInstagramJob } from '@/components/video/instagramJobPoll';
import { ArrowRight, Download, Instagram, Trash2, Video } from 'lucide-react';

interface LocalRecording {
  id: string;
  classId: string;
  fileName: string;
  fileSize: string;
  duration: number;
  pausedDuration: number;
  status: string;
  recordingType: string;
  createdAt: string;
}


export default function RecordingsPage() {
  const params = useParams();
  const router = useRouter();
  
  // Extract classId immediately to avoid serialization issues with params
  // In Next.js 16, useParams() in client components returns params directly,
  // but we extract it immediately to prevent React DevTools from trying to serialize the params object
  // This fixes the "params are being enumerated" error in Next.js 16
  const classId = (params?.classId as string) || '';
  const [classData, setClassData] = useState<any>(null);
  const [localRecordings, setLocalRecordings] = useState<LocalRecording[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [instagramTarget, setInstagramTarget] = useState<LocalRecording | null>(null);
  const [igSaved, setIgSaved] = useState<{ id: string; recordingId: string; downloadName: string; framing: string; createdAt: number }[]>([]);
  const [igJobs, setIgJobs] = useState<{ id: string; recordingId: string; status: string; progress: number; message: string }[]>([]);

  const loadSavedInstagram = async () => {
    if (!classId) return;
    const res = await fetch(`/api/admin/classes/${classId}/instagram-exports`);
    const data = await res.json().catch(() => null);
    if (data?.success) setIgSaved(data.exports || []);
  };

  useEffect(() => {
    loadClassAndRecordings();
    void loadSavedInstagram();
  }, [classId]);

  useEffect(() => {
    if (!classId || typeof window === 'undefined') return;
    const prefix = `drem-ig-job:${classId}:`;
    let stopped = false;
    const poll = async () => {
      if (stopped) return;
      const entries: { recordingId: string; jobId: string }[] = [];
      for (let i = 0; i < localStorage.length; i += 1) {
        const key = localStorage.key(i);
        if (!key?.startsWith(prefix)) continue;
        const jobId = localStorage.getItem(key);
        if (!jobId) continue;
        entries.push({ recordingId: key.slice(prefix.length), jobId });
      }
      const next = [];
      for (const entry of entries) {
        const result = await pollInstagramJob(entry.jobId);
        if (result.kind === 'gone' || result.kind === 'down') {
          localStorage.removeItem(`${prefix}${entry.recordingId}`);
          continue;
        }
        if (result.kind === 'ok') {
          const job = result.job as {
            id: string;
            status: string;
            progress: number;
            message: string;
          };
          next.push({
            id: job.id,
            recordingId: entry.recordingId,
            status: job.status,
            progress: job.progress,
            message: job.message,
          });
        }
      }
      if (!stopped) setIgJobs(next);
      if (next.some((j) => j.status === 'done')) void loadSavedInstagram();
      const hasActive = next.some((j) => j.status === 'queued' || j.status === 'running');
      if (!hasActive) stopped = true;
    };
    void poll();
    const timer = setInterval(() => {
      if (stopped) {
        clearInterval(timer);
        return;
      }
      void poll();
    }, 4000);
    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }, [classId]);

  const loadClassAndRecordings = async () => {
    try {
      setIsLoading(true);
      setError(null);

      // بارگذاری اطلاعات کلاس
      const classResponse = await fetch(`/api/admin/classes/${classId}`);
      if (!classResponse.ok) {
        throw new Error('کلاس یافت نشد');
      }
      const classResult = await classResponse.json();
      if (classResult.success) {
        setClassData(classResult.class);
      } else {
        throw new Error('کلاس یافت نشد');
      }

      // بارگذاری رکوردهای محلی
      console.log('[RecordingsPage] Fetching recordings for class:', classId);
      const localResponse = await fetch(`/api/admin/classes/${classId}/recordings`);
      if (localResponse.ok) {
        const localResult = await localResponse.json();
        console.log('[RecordingsPage] Recordings response:', localResult);
        if (localResult.success) {
          console.log('[RecordingsPage] ✅ Recordings loaded:', localResult.recordings?.length || 0, 'recordings');
          setLocalRecordings(localResult.recordings || []);
        } else {
          console.warn('[RecordingsPage] ⚠️ Recordings response not successful:', localResult);
        }
      } else {
        console.error('[RecordingsPage] ❌ Failed to fetch recordings, status:', localResponse.status);
      }
    } catch (err: any) {
      setError(err.message || 'خطا در بارگذاری رکوردها');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteLocal = async (recordingId: string) => {
    if (!confirm('آیا مطمئن هستید که می‌خواهید این رکورد را حذف کنید؟')) {
      return;
    }

    try {
      const response = await fetch(`/api/admin/classes/${classId}/recordings/${recordingId}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        throw new Error('خطا در حذف رکورد');
      }

      loadClassAndRecordings();
    } catch (err: any) {
      alert(err.message || 'خطا در حذف رکورد');
    }
  };


  const handleDownloadLocal = (recordingId: string) => {
    window.open(`/api/admin/classes/${classId}/recordings/${recordingId}/download`, '_blank');
  };

  const formatDuration = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const formatDate = (dateString: string | number) => {
    const date = typeof dateString === 'string' ? new Date(dateString) : new Date(dateString * 1000);
    return date.toLocaleDateString('fa-IR');
  };

  const formatFileSize = (bytes: string) => {
    const size = parseInt(bytes);
    if (size < 1024) return `${size} B`;
    if (size < 1024 * 1024) return `${(size / 1024).toFixed(2)} KB`;
    return `${(size / (1024 * 1024)).toFixed(2)} MB`;
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen" dir="rtl">
        <Card className="max-w-md">
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-slate-600">در حال بارگذاری...</p>
          </div>
        </Card>
      </div>
    );
  }

  if (error || !classData) {
    return (
      <div className="flex items-center justify-center h-screen" dir="rtl">
        <Card className="max-w-md">
          <div className="text-center">
            <p className="text-red-600 mb-4">{error || 'کلاس یافت نشد'}</p>
            <Button onClick={() => router.push('/admin/classes')} className="mt-4">
              بازگشت
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  const allRecordings = localRecordings.map((r) => ({ ...r, type: 'local' as const })).sort((a, b) => {
    const dateA = new Date(a.createdAt).getTime();
    const dateB = new Date(b.createdAt).getTime();
    return dateB - dateA;
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 text-sm text-slate-600">
        <button onClick={() => router.push('/admin/classes')} className="hover:text-slate-900">
          کلاس‌های آنلاین
        </button>
        <ArrowRight size={16} />
        <button
          onClick={() => router.push(`/admin/classes/${classId}`)}
          className="hover:text-slate-900"
        >
          {classData.name}
        </button>
        <ArrowRight size={16} />
        <span className="text-slate-900 font-medium">رکوردها</span>
      </div>

      <div>
        <h1 className="text-2xl font-bold text-slate-900">رکوردهای کلاس</h1>
        <p className="text-slate-500 text-sm mt-1">{classData.name}</p>
      </div>

      {igSaved.length > 0 && (
        <Card>
          <p className="mb-3 text-sm font-medium text-slate-800">خروجی‌های اینستاگرام ذخیره‌شده</p>
          <ul className="divide-y divide-slate-100">
            {igSaved.map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                <div className="min-w-0">
                  <p className="truncate font-medium text-slate-800">{item.downloadName}</p>
                  <p className="text-xs text-slate-500">
                    {item.framing} — {new Date(item.createdAt).toLocaleString('fa-IR')}
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  icon={<Download size={14} />}
                  onClick={() => {
                    window.location.href = `/api/admin/classes/${classId}/instagram-exports/${item.id}/download`;
                  }}
                >
                  دانلود
                </Button>
              </li>
            ))}
          </ul>
        </Card>
      )}
      {igJobs.length > 0 && (
        <Card>
          <p className="mb-3 text-sm font-medium text-slate-800">خروجی اینستاگرام در حال ساخت</p>
          <div className="space-y-3">
            {igJobs.map((job) => (
              <div key={job.id}>
                <div className="mb-1 flex items-center justify-between text-xs text-slate-600">
                  <span>{job.message}</span>
                  <span>{job.progress}٪</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full bg-blue-600" style={{ width: `${job.progress}%` }} />
                </div>
                {job.status === 'done' && (
                  <button
                    type="button"
                    className="mt-2 text-xs text-blue-700 hover:underline"
                    onClick={() => {
                      window.location.href = `/api/admin/classes/${classId}/instagram-exports/${job.id}/download`;
                    }}
                  >
                    دانلود MP4
                  </button>
                )}
              </div>
            ))}
          </div>
        </Card>
      )}

      {allRecordings.length === 0 ? (
        <Card>
          <div className="text-center py-8">
            <Video className="mx-auto text-slate-400 mb-4" size={48} />
            <p className="text-slate-600">رکوردی یافت نشد</p>
          </div>
        </Card>
      ) : (
        <Card noPadding>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 text-right text-xs font-medium text-slate-700">نوع</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-slate-700">تاریخ</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-slate-700">مدت زمان</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-slate-700">حجم</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-slate-700">وضعیت</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-slate-700">عملیات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {allRecordings.map((recording) => (
                  <tr key={`${recording.type}-${recording.id}`} className="hover:bg-slate-50">
                    <td className="px-4 py-3 text-sm text-slate-900">
                      <Badge variant="info">
                        محلی
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-sm text-slate-900">
                      {formatDate(recording.createdAt)}
                    </td>
                    <td className="px-4 py-3 text-sm text-slate-600">
                      {formatDuration(recording.duration)}
                    </td>
                    <td className="px-4 py-3 text-sm text-slate-600">
                      {formatFileSize(recording.fileSize)}
                    </td>
                    <td className="px-4 py-3">
                      <Badge
                        variant={
                          recording.status === 'completed' ? 'success' : 'warning'
                        }
                      >
                        {recording.status === 'completed' ? 'تکمیل شده' : 'در حال پردازش'}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          icon={<Download size={14} />}
                          onClick={() => handleDownloadLocal(recording.id)}
                        >
                          دانلود
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          icon={<Instagram size={14} />}
                          onClick={() => setInstagramTarget(recording)}
                          disabled={recording.status !== 'completed'}
                        >
                          اینستاگرام
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          icon={<Trash2 size={14} />}
                          onClick={() => handleDeleteLocal(recording.id)}
                          className="text-red-600 hover:text-red-700"
                        >
                          حذف
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {instagramTarget && (
        <InstagramExportModal
          classId={classId}
          recordingId={instagramTarget.id}
          fileName={instagramTarget.fileName}
          durationSec={instagramTarget.duration}
          onClose={() => setInstagramTarget(null)}
        />
      )}
    </div>
  );
}
