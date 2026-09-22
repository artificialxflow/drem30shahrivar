'use client';

import React from 'react';

interface ControlBarProps {
  isMicOn: boolean;
  isCamOn: boolean;
  isRecording: boolean;
  isPaused?: boolean;
  isSharing: boolean;
  recordingDuration?: number;
  estimatedFileSize?: number;
  recordingFileName?: string;
  onToggleMic: () => void;
  onToggleCam: () => void;
  onToggleShare: () => void;
  onToggleRecord: () => void;
  onPauseRecord?: () => void;
  onResumeRecord?: () => void;
  onShowTabletGuide?: () => void;
  onClose?: () => void;
}

export const ControlBar: React.FC<ControlBarProps> = ({
  isMicOn,
  isCamOn,
  isRecording,
  isPaused = false,
  isSharing,
  recordingDuration,
  estimatedFileSize,
  recordingFileName,
  onToggleMic,
  onToggleCam,
  onToggleShare,
  onToggleRecord,
  onPauseRecord,
  onResumeRecord,
  onShowTabletGuide,
  onClose,
}) => {
  const formatTime = (seconds: number) => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    if (hrs > 0) {
      return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    }
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)} KB`;
    if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
  };
  return (
    <header className="h-14 px-2 md:px-4 border-b border-gray-200 bg-white flex items-center justify-between z-20 shadow-sm overflow-x-auto" dir="rtl">
      {/* دکمه‌های کنترلی در سمت راست در حالت RTL */}
      <div className="flex items-center gap-2 order-first">
        {/* Record Button */}
        <div className="flex items-center gap-2">
          {isRecording && (
            <>
              {isPaused ? (
                <button
                  onClick={onResumeRecord}
                  className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-yellow-600 text-white hover:bg-yellow-700 transition-all shadow-sm"
                  title="ادامه ضبط"
                >
                  <span className="material-icons-round text-lg">play_arrow</span>
                </button>
              ) : (
                <button
                  onClick={onPauseRecord}
                  className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-yellow-600 text-white hover:bg-yellow-700 transition-all shadow-sm"
                  title="توقف موقت"
                >
                  <span className="material-icons-round text-lg">pause</span>
                </button>
              )}
              {recordingDuration !== undefined && (
                <span className="text-sm font-bold text-slate-700">
                  {formatTime(recordingDuration)}
                </span>
              )}
              {estimatedFileSize && estimatedFileSize > 0 && (
                <span className="text-xs text-slate-500" title="حجم تخمینی فایل">
                  ~{formatFileSize(estimatedFileSize)}
                </span>
              )}
              {recordingFileName && (
                <span className="text-xs text-slate-500 truncate max-w-[180px]" title={recordingFileName}>
                  {recordingFileName}
                </span>
              )}
            </>
          )}
          <button 
            onClick={onToggleRecord}
            className={`flex items-center gap-2 px-4 py-1.5 rounded-lg text-white font-medium transition-all shadow-sm ${
              isRecording ? 'bg-danger animate-pulse' : 'bg-danger hover:bg-red-600'
            }`}
            title={isRecording ? 'توقف ضبط' : 'شروع ضبط'}
          >
            <span className="text-sm font-bold">{isRecording ? 'توقف' : 'رکورد'}</span>
            <span className="material-icons-round text-lg">fiber_manual_record</span>
          </button>
        </div>

        {/* Tablet Guide Button */}
        {!isRecording && onShowTabletGuide && (
          <button
            onClick={onShowTabletGuide}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 transition-all shadow-sm text-sm"
            title="راهنمای اتصال تبلت"
          >
            <span className="material-icons-round text-lg">tablet</span>
            <span className="hidden sm:inline">راهنمای تبلت</span>
          </button>
        )}

        {/* Screen Share Button */}
        <button 
          onClick={onToggleShare}
          className={`p-2 rounded-lg border transition-all shadow-sm ${
            isSharing ? 'bg-primary text-white border-primary' : 'bg-white text-primary border-primary hover:bg-blue-50'
          }`}
          title="پنجره یا تب دیگری را انتخاب کنید؛ تب همین کلاس را انتخاب نکنید."
        >
          <span className="material-icons-round text-xl">monitor</span>
        </button>

        {/* Video Button */}
        <button 
          onClick={onToggleCam}
          className={`p-2 rounded-lg border transition-all shadow-sm ${
            isCamOn ? 'bg-primary text-white border-primary' : 'bg-white text-primary border-primary hover:bg-blue-50'
          }`}
          title="دوربین"
        >
          <span className="material-icons-round text-xl">{isCamOn ? 'videocam' : 'videocam_off'}</span>
        </button>

        {/* Mic Button */}
        <button 
          onClick={onToggleMic}
          className={`p-2 rounded-lg border transition-all shadow-sm ${
            isMicOn ? 'bg-primary text-white border-primary' : 'bg-white text-primary border-primary hover:bg-blue-50'
          }`}
          title="میکروفون"
        >
          <span className="material-icons-round text-xl">{isMicOn ? 'mic' : 'mic_off'}</span>
        </button>
      </div>

      {/* آیکون‌های کنترلی پنجره در سمت چپ */}
      <div className="flex items-center gap-1">
        <button 
          onClick={onClose}
          className="p-1.5 text-gray-400 hover:bg-gray-100 rounded-md transition-colors"
          title="بستن"
        >
          <span className="material-icons-round text-lg">close</span>
        </button>
        <button 
          className="p-1.5 text-gray-400 hover:bg-gray-100 rounded-md transition-colors"
          title="بزرگ‌نمایی"
          onClick={() => {
            if (!document.fullscreenElement) {
              document.documentElement.requestFullscreen().catch(() => {});
            } else {
              document.exitFullscreen().catch(() => {});
            }
          }}
        >
          <span className="material-icons-round text-lg">crop_square</span>
        </button>
        <button 
          className="p-1.5 text-gray-400 hover:bg-gray-100 rounded-md transition-colors"
          title="کوچک‌نمایی"
          onClick={() => window.history.back()}
        >
          <span className="material-icons-round text-lg">remove</span>
        </button>
      </div>
    </header>
  );
};

