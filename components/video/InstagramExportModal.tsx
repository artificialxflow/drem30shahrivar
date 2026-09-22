'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/UIComponents';
import { X } from 'lucide-react';
import { pollInstagramJob, igJobStorageKey } from './instagramJobPoll';

export type InstagramFormat = 'reels' | 'story' | 'feed';
export type InstagramFraming = 'blur-fill' | 'letterbox' | 'center-crop' | 'main-only' | 'stack';
export type InstagramQuality = 'fast' | 'high';

interface InstagramExportModalProps {
  classId: string;
  recordingId: string;
  fileName: string;
  durationSec: number;
  onClose: () => void;
}

type JobState = {
  id: string;
  status: 'queued' | 'running' | 'done' | 'error';
  progress: number;
  message: string;
  error?: string;
  downloadName?: string;
};

function parseTimeInput(value: string): number | undefined {
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  if (/^\d+$/.test(trimmed)) return Number(trimmed);
  const parts = trimmed.split(':').map((p) => Number(p));
  if (parts.some((n) => Number.isNaN(n))) return undefined;
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  return undefined;
}

async function fetchJob(jobId: string): Promise<JobState | 'gone' | 'down'> {
  const result = await pollInstagramJob(jobId);
  if (result.kind === 'ok') return result.job as unknown as JobState;
  return result.kind === 'gone' ? 'gone' : 'down';
}

export const InstagramExportModal: React.FC<InstagramExportModalProps> = ({
  classId,
  recordingId,
  fileName,
  durationSec,
  onClose,
}) => {
  const [format, setFormat] = useState<InstagramFormat>('reels');
  const [framing, setFraming] = useState<InstagramFraming>('stack');
  const [quality, setQuality] = useState<InstagramQuality>('fast');
  const [startInput, setStartInput] = useState('0');
  const [endInput, setEndInput] = useState(String(durationSec || ''));
  const [job, setJob] = useState<JobState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);

  const durationLabel = useMemo(() => {
    const s = durationSec || 0;
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    return `${h}:${m.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`;
  }, [durationSec]);

  const busy = starting || job?.status === 'queued' || job?.status === 'running';

  useEffect(() => {
    const saved = localStorage.getItem(igJobStorageKey(classId, recordingId));
    if (!saved) return;
    void fetchJob(saved).then((next) => {
      if (next === 'gone' || next === 'down') {
        localStorage.removeItem(igJobStorageKey(classId, recordingId));
        return;
      }
      setJob(next);
    });
  }, [classId, recordingId]);

  useEffect(() => {
    if (!job || (job.status !== 'queued' && job.status !== 'running')) return;
    let stopped = false;
    const timer = setInterval(() => {
      void fetchJob(job.id).then((next) => {
        if (stopped) return;
        if (next === 'gone' || next === 'down') {
          localStorage.removeItem(igJobStorageKey(classId, recordingId));
          setJob(null);
          if (next === 'down') {
            setError('سرور در دسترس نیست (تبدیل ممکن است سرور را سنگین کرده باشد). بعد از بالا آمدن سایت دوباره تلاش کنید. قاب‌بندی «نوار سیاه» سبک‌تر است.');
          }
          clearInterval(timer);
          return;
        }
        setJob(next);
      });
    }, 4000);
    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }, [job?.id, job?.status]);

  const handleExport = async () => {
    setError(null);
    const startSec = parseTimeInput(startInput) ?? 0;
    const endSec = parseTimeInput(endInput);
    if (endSec !== undefined && endSec <= startSec) {
      setError('زمان پایان باید بعد از شروع باشد.');
      return;
    }
    setStarting(true);
    try {
      const response = await fetch(
        `/api/admin/classes/${classId}/recordings/${recordingId}/instagram-export`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ format, framing, quality, startSec, endSec }),
        }
      );
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.error || 'خطا در شروع خروجی اینستاگرام');
      }
      const next = data.job as JobState;
      localStorage.setItem(igJobStorageKey(classId, recordingId), next.id);
      setJob(next);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'خطا در شروع خروجی اینستاگرام');
    } finally {
      setStarting(false);
    }
  };

  const handleDownload = () => {
    if (!job || job.status !== 'done') return;
    window.location.href = `/api/admin/classes/${classId}/instagram-exports/${job.id}/download`;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" dir="rtl">
      <div className="w-full max-w-lg rounded-xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h2 className="text-lg font-bold text-slate-900">خروجی اینستاگرام</h2>
          <button type="button" onClick={onClose} className="text-slate-500 hover:text-slate-800" aria-label="بستن">
            <X size={18} />
          </button>
        </div>
        <div className="space-y-4 px-5 py-4">
          <p className="text-sm text-slate-600">
            فایل کلاس (دسکتاپ) تغییر نمی‌کند. یک MP4 جدا برای اینستاگرام روی سرور ساخته می‌شود.
            می‌توانید این پنجره یا صفحه را ببندید؛ کار ادامه دارد و بعداً از همین رکورد دانلود می‌کنید.
          </p>
          <p className="text-xs text-slate-500">مدت رکورد: {durationLabel} — فایل: {fileName}</p>

          <label className="block text-sm font-medium text-slate-700">
            قالب
            <select
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={format}
              onChange={(e) => setFormat(e.target.value as InstagramFormat)}
              disabled={busy}
            >
              <option value="reels">ریلز ۹:۱۶ (۱۰۸۰×۱۹۲۰)</option>
              <option value="story">استوری ۹:۱۶ (۱۰۸۰×۱۹۲۰)</option>
              <option value="feed">فید ۴:۵ (۱۰۸۰×۱۳۵۰)</option>
            </select>
          </label>

          <label className="block text-sm font-medium text-slate-700">
            قاب‌بندی
            <select
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={framing}
              onChange={(e) => setFraming(e.target.value as InstagramFraming)}
              disabled={busy}
            >
              <option value="stack">تخته + معلم بزرگ + لوگوی کوچک</option>
              <option value="main-only">فقط تخته</option>
              <option value="letterbox">نوار سیاه — کل کادر ۱۶:۹</option>
              <option value="center-crop">برش وسط</option>
              <option value="blur-fill">Blur fill (سنگین)</option>
            </select>
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="block text-sm font-medium text-slate-700">
              از (ثانیه یا mm:ss)
              <input
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                value={startInput}
                onChange={(e) => setStartInput(e.target.value)}
                disabled={busy}
              />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              تا
              <input
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                value={endInput}
                onChange={(e) => setEndInput(e.target.value)}
                disabled={busy}
              />
            </label>
          </div>

          <label className="block text-sm font-medium text-slate-700">
            کیفیت
            <select
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={quality}
              onChange={(e) => setQuality(e.target.value as InstagramQuality)}
              disabled={busy}
            >
              <option value="fast">سریع (پیشنهادی روی سرور)</option>
              <option value="high">باکیفیت</option>
            </select>
          </label>

          {job && (
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
              <div className="mb-2 flex items-center justify-between text-sm">
                <span className="font-medium text-slate-800">{job.message}</span>
                <span className="tabular-nums text-slate-600">{job.progress}٪</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-slate-200">
                <div
                  className={`h-full transition-all ${job.status === 'error' ? 'bg-red-500' : 'bg-blue-600'}`}
                  style={{ width: `${job.status === 'error' ? 100 : job.progress}%` }}
                />
              </div>
            </div>
          )}
          {error && <p className="text-sm text-red-600">{error}</p>}
          {job?.error && <p className="text-sm text-red-600">{job.error}</p>}
        </div>
        <div className="flex justify-end gap-2 border-t border-slate-200 px-5 py-4">
          <Button variant="outline" onClick={onClose}>
            بستن
          </Button>
          {job?.status === 'done' ? (
            <Button onClick={handleDownload}>دانلود MP4</Button>
          ) : (
            <Button onClick={handleExport} disabled={busy}>
              {busy ? 'در حال ساخت…' : 'شروع ساخت'}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};
