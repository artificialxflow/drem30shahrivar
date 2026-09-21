'use client';

import React, { useEffect, useRef } from 'react';

interface ScreenShareViewProps {
  stream?: MediaStream;
}

export const ScreenShareView: React.FC<ScreenShareViewProps> = ({ stream }) => {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (!videoRef.current) return;

    if (stream) {
      videoRef.current.srcObject = stream;
      videoRef.current.play().catch(console.error);
    } else {
      videoRef.current.srcObject = null;
    }

    return () => {
      if (videoRef.current) {
        videoRef.current.srcObject = null;
      }
    };
  }, [stream]);

  if (!stream) {
    return (
      <div className="w-full h-full bg-slate-100 rounded-lg flex items-center justify-center border-2 border-dashed border-slate-300" dir="rtl">
        <div className="text-center text-slate-500">
          <p className="text-sm font-medium">محل قرارگیری شیر اسکرین</p>
          <p className="text-xs mt-1">در انتظار اشتراک‌گذاری صفحه...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-full bg-black rounded-lg overflow-hidden">
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        className="w-full h-full object-contain"
      />
    </div>
  );
};
