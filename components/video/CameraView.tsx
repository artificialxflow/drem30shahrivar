'use client';

import React, { useEffect, useRef } from 'react';

interface CameraViewProps {
  stream?: MediaStream;
  userName?: string;
  isLocal?: boolean;
}

export const CameraView: React.FC<CameraViewProps> = ({ stream, userName, isLocal = false }) => {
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
      <div className="w-full h-full border-2 border-dashed border-gray-100 rounded-lg flex flex-col items-center justify-center text-gray-300" dir="rtl">
        <span className="material-icons-round text-7xl mb-2">person_outline</span>
        <p className="text-xs font-bold text-gray-500">محل قرارگیری تصویر دوربین</p>
        <p className="text-[10px] mt-1 text-gray-400">
          {isLocal ? 'دوربین شما خاموش است' : 'دوربین خاموش است'}
        </p>
      </div>
    );
  }

  return (
    <div className="w-full h-full bg-black rounded-lg overflow-hidden relative">
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted={isLocal}
        className={`w-full h-full object-cover${isLocal ? ' -scale-x-100' : ''}`}
      />
      {userName && (
        <div className="absolute bottom-2 right-2 bg-black/50 text-white text-xs px-2 py-1 rounded">
          {userName}
        </div>
      )}
    </div>
  );
};
