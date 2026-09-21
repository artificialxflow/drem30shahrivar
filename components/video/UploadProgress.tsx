'use client';

import React from 'react';
import { UploadProgress as UploadProgressType } from '@/lib/upload/chunkedUpload';
import { Upload, X, CheckCircle } from 'lucide-react';

interface UploadProgressProps {
  progress: UploadProgressType;
  onCancel?: () => void;
  fileName?: string;
}

export const UploadProgress: React.FC<UploadProgressProps> = ({
  progress,
  onCancel,
  fileName,
}) => {
  const formatSpeed = (bytesPerSecond: number): string => {
    if (bytesPerSecond < 1024) return `${bytesPerSecond.toFixed(0)} B/s`;
    if (bytesPerSecond < 1024 * 1024) return `${(bytesPerSecond / 1024).toFixed(2)} KB/s`;
    return `${(bytesPerSecond / (1024 * 1024)).toFixed(2)} MB/s`;
  };

  const formatTime = (seconds: number): string => {
    if (seconds < 60) return `${seconds} ثانیه`;
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins} دقیقه و ${secs} ثانیه`;
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)} KB`;
    if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
  };

  const isComplete = progress.percentage >= 100;

  return (
    <div className="fixed bottom-4 left-4 right-4 md:left-auto md:right-4 md:w-96 z-50" dir="rtl">
      <div className="bg-white border border-slate-200 rounded-lg shadow-lg p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Upload size={20} className="text-primary" />
            <h3 className="font-bold text-slate-900">
              {isComplete ? 'آپلود کامل شد' : 'در حال آپلود...'}
            </h3>
          </div>
          {!isComplete && onCancel && (
            <button
              onClick={onCancel}
              className="text-slate-400 hover:text-slate-600 transition-colors"
              title="لغو آپلود"
            >
              <X size={20} />
            </button>
          )}
          {isComplete && (
            <CheckCircle size={20} className="text-success" />
          )}
        </div>

        {fileName && (
          <p className="text-sm text-slate-600 mb-2 truncate" title={fileName}>
            {fileName}
          </p>
        )}

        {/* Progress Bar */}
        <div className="w-full bg-slate-200 rounded-full h-3 mb-3 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              isComplete ? 'bg-success' : 'bg-primary'
            }`}
            style={{ width: `${progress.percentage}%` }}
          />
        </div>

        {/* Progress Info */}
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-slate-500 mb-1">پیشرفت</p>
            <p className="font-bold text-slate-900">{progress.percentage}%</p>
          </div>
          <div>
            <p className="text-slate-500 mb-1">سرعت</p>
            <p className="font-bold text-slate-900">{formatSpeed(progress.speed)}</p>
          </div>
          <div>
            <p className="text-slate-500 mb-1">آپلود شده</p>
            <p className="font-bold text-slate-900">{formatFileSize(progress.loaded)}</p>
          </div>
          <div>
            <p className="text-slate-500 mb-1">
              {isComplete ? 'کل حجم' : 'زمان باقی‌مانده'}
            </p>
            <p className="font-bold text-slate-900">
              {isComplete
                ? formatFileSize(progress.total)
                : progress.timeRemaining > 0
                ? formatTime(progress.timeRemaining)
                : 'در حال محاسبه...'}
            </p>
          </div>
        </div>

        {/* Chunks Info */}
        {progress.totalChunks > 1 && (
          <div className="mt-3 pt-3 border-t border-slate-200">
            <p className="text-xs text-slate-500">
              تکه {progress.chunksUploaded} از {progress.totalChunks} آپلود شد
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

