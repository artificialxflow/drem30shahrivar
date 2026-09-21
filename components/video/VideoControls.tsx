'use client';

import React from 'react';
import { Mic, MicOff, Video, VideoOff, Monitor } from 'lucide-react';
import { Button } from '@/components/UIComponents';

interface VideoControlsProps {
  isMicOn: boolean;
  isCameraOn: boolean;
  isScreenSharing: boolean;
  onToggleMic: () => void;
  onToggleCamera: () => void;
  onToggleScreenShare: () => void;
  disabled?: boolean;
}

export const VideoControls: React.FC<VideoControlsProps> = ({
  isMicOn,
  isCameraOn,
  isScreenSharing,
  onToggleMic,
  onToggleCamera,
  onToggleScreenShare,
  disabled = false,
}) => {
  return (
    <div className="flex items-center gap-1 sm:gap-2 flex-wrap" dir="rtl">
      <Button
        variant={isMicOn ? 'primary' : 'outline'}
        size="sm"
        onClick={onToggleMic}
        disabled={disabled}
        icon={isMicOn ? <Mic size={16} /> : <MicOff size={16} />}
        className="flex items-center gap-1 text-xs sm:text-sm"
      >
        <span className="hidden sm:inline">{isMicOn ? 'میکروفون' : 'بی‌صدا'}</span>
      </Button>

      <Button
        variant={isCameraOn ? 'primary' : 'outline'}
        size="sm"
        onClick={onToggleCamera}
        disabled={disabled}
        icon={isCameraOn ? <Video size={16} /> : <VideoOff size={16} />}
        className="flex items-center gap-1 text-xs sm:text-sm"
      >
        <span className="hidden sm:inline">{isCameraOn ? 'دوربین' : 'خاموش'}</span>
      </Button>

      <Button
        variant={isScreenSharing ? 'primary' : 'outline'}
        size="sm"
        onClick={onToggleScreenShare}
        disabled={disabled}
        icon={<Monitor size={16} />}
        className="flex items-center gap-1 text-xs sm:text-sm"
        title="پنجره یا تب دیگری را انتخاب کنید؛ تب همین کلاس را انتخاب نکنید."
      >
        <span className="hidden sm:inline">{isScreenSharing ? 'توقف اشتراک' : 'اشتراک صفحه'}</span>
      </Button>
    </div>
  );
};

