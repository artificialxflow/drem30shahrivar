'use client';

import React, { useMemo, useState } from 'react';
import { Button } from '@/components/UIComponents';
import { X } from 'lucide-react';

export type InstagramFormat = 'reels' | 'story' | 'feed';
export type InstagramFraming = 'blur-fill' | 'letterbox' | 'center-crop' | 'main-only';
export type InstagramQuality = 'fast' | 'high';

interface InstagramExportModalProps {
  classId: string;
  recordingId: string;
  fileName: string;
  durationSec: number;
  onClose: () => void;
}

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

export const InstagramExportModal: React.FC<InstagramExportModalProps> = ({
  classId,
  recordingId,
  fileName,
  durationSec,
  onClose,
}) => {
  const [format, setFormat] = useState<InstagramFormat>('reels');
  const [framing, setFraming] = useState<InstagramFraming>('blur-fill');
  const [quality, setQuality] = useState<InstagramQuality>('high');
  const [startInput, setStartInput] = useState('0');
  const [endInput, setEndInput] = useState(String(durationSec || ''));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = React.useRef<AbortController | null>(null);

  const durationLabel = useMemo(() => {
    const s = durationSec || 0;
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    return `${h}:${m.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`;
  }, [durationSec]);

  const cancel = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setBusy(false);
  };

  const handleExport = async () => {
    setError(null);
    const startSec = parseTimeInput(startInput) ?? 0;
    const endSec = parseTimeInput(endInput);
    if (endSec !== undefined && endSec <= startSec) {
      setError('زمان پایان باید بعد از شروع باشد.');
      return;
    }

    const controller = new AbortController();
    abortRef.current = controller;
    setBusy(true);

    try {
      const response = await fetch(
        `/api/admin/classes/${classId}/recordings/${recordingId}/instagram-export`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ format, framing, quality, startSec, endSec }),
          signal: controller.signal,
        }
      );

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || 'خطا در ساخت خروجی اینستاگرام');
      }

      const blob = await response.blob();
      const ratio = format === 'feed' ? '1080x1350' : '1080x1920';
      const base = fileName.replace(/\.[^.]+$/, '') || 'recording';
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${base}-instagram-${ratio}.mp4`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      onClose();
    } catch (err: unknown) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setError('خروجی لغو شد.');
      } else {
        setError(err instanceof Error ? err.message : 'خطا در ساخت خروجی اینستاگرام');
      }
    } finally {
      abortRef.current = null;
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" dir="rtl">
      <div className="w-full max-w-lg rounded-xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h2 className="text-lg font-bold text-slate-900">خروجی اینستاگرام</h2>
          <button type="button" onClick={busy ? cancel : onClose} className="text-slate-500 hover:text-slate-800">
            <X size={18} />
          </button>
        </div>
        <div className="space-y-4 px-5 py-4">
          <p className="text-sm text-slate-600">
            فایل کلاس (دسکتاپ) تغییر نمی‌کند. این یک MP4 جدا برای اینستاگرام است.
          </p>
          <p className="text-xs text-slate-500">مدت رکورد: {durationLabel}</p>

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
              <option value="blur-fill">Blur fill (پیشنهادی — چیزی بریده نمی‌شود)</option>
              <option value="letterbox">نوار سیاه</option>
              <option value="center-crop">برش وسط</option>
              <option value="main-only">فقط تخته</option>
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
              <option value="high">باکیفیت</option>
              <option value="fast">سریع</option>
            </select>
          </label>

          {busy && (
            <p className="text-sm text-blue-700">در حال ساخت خروجی اینستاگرام… ممکن است چند دقیقه طول بکشد.</p>
          )}
          {error && <p className="text-sm text-red-600">{error}</p>}
        </div>
        <div className="flex justify-end gap-2 border-t border-slate-200 px-5 py-4">
          {busy ? (
            <Button variant="outline" onClick={cancel}>
              لغو
            </Button>
          ) : (
            <Button variant="outline" onClick={onClose}>
              بستن
            </Button>
          )}
          <Button onClick={handleExport} disabled={busy}>
            دانلود MP4
          </Button>
        </div>
      </div>
    </div>
  );
};
