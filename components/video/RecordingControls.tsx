'use client';

import React, { useEffect } from 'react';
import { Button } from '@/components/UIComponents';
import { Circle, Pause, Play, Square } from 'lucide-react';

interface RecordingControlsProps {
  isRecording: boolean;
  isPaused: boolean;
  onStartRecording: () => void;
  onPauseRecording: () => void;
  onResumeRecording: () => void;
  onStopRecording: () => void;
  disabled?: boolean;
}

export const RecordingControls: React.FC<RecordingControlsProps> = ({
  isRecording,
  isPaused,
  onStartRecording,
  onPauseRecording,
  onResumeRecording,
  onStopRecording,
  disabled = false,
}) => {
  // هشدار قبل از بستن صفحه در صورت رکورد فعال
  useEffect(() => {
    if (isRecording && !isPaused) {
      const handleBeforeUnload = (e: BeforeUnloadEvent) => {
        e.preventDefault();
        e.returnValue = '';
      };

      window.addEventListener('beforeunload', handleBeforeUnload);
      return () => {
        window.removeEventListener('beforeunload', handleBeforeUnload);
      };
    }
  }, [isRecording, isPaused]);

  if (!isRecording) {
    return (
      <Button
        variant="danger"
        size="md"
        onClick={onStartRecording}
        disabled={disabled}
        icon={<Circle size={18} fill="currentColor" />}
        className="flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white"
      >
        شروع رکورد
      </Button>
    );
  }

  return (
    <div className="flex items-center gap-2" dir="rtl">
      {!isPaused ? (
        <Button
          variant="outline"
          size="md"
          onClick={onPauseRecording}
          disabled={disabled}
          icon={<Pause size={18} />}
          className="flex items-center gap-2 bg-yellow-50 border-yellow-300 text-yellow-700 hover:bg-yellow-100"
        >
          توقف موقت
        </Button>
      ) : (
        <Button
          variant="outline"
          size="md"
          onClick={onResumeRecording}
          disabled={disabled}
          icon={<Play size={18} />}
          className="flex items-center gap-2 bg-green-50 border-green-300 text-green-700 hover:bg-green-100"
        >
          ادامه رکورد
        </Button>
      )}
      <Button
        variant="danger"
        size="md"
        onClick={onStopRecording}
        disabled={disabled}
        icon={<Square size={18} />}
        className="flex items-center gap-2"
      >
        قطع رکورد
      </Button>
    </div>
  );
};

