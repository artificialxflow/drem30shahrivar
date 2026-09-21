'use client';

import React, { useState, useEffect } from 'react';
import { ControlBar } from './ControlBar';
import { SessionPhotoUpload } from './SessionPhotoUpload';

export const DemoClassRoom: React.FC = () => {
  const [isMicOn, setIsMicOn] = useState(true);
  const [isCameraOn, setIsCameraOn] = useState(true);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [currentTime, setCurrentTime] = useState('');

  const toggleMic = () => setIsMicOn(!isMicOn);
  const toggleCamera = () => setIsCameraOn(!isCameraOn);
  const toggleScreenShare = () => setIsScreenSharing(!isScreenSharing);
  const toggleRecord = () => setIsRecording(!isRecording);

  const getCurrentTime = () => {
    const now = new Date();
    return now.toLocaleTimeString('fa-IR', { 
      hour: '2-digit', 
      minute: '2-digit',
      hour12: false 
    });
  };

  useEffect(() => {
    setCurrentTime(getCurrentTime());
    const timer = setInterval(() => {
      setCurrentTime(getCurrentTime());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="main-container bg-[#f8fafc] h-screen flex flex-col" dir="rtl">
      <ControlBar
        isMicOn={isMicOn}
        isCamOn={isCameraOn}
        isRecording={isRecording}
        isSharing={isScreenSharing}
        onToggleMic={toggleMic}
        onToggleCam={toggleCamera}
        onToggleShare={toggleScreenShare}
        onToggleRecord={toggleRecord}
        onClose={() => window.history.back()}
      />

      <main className="flex-1 p-5 flex gap-5 overflow-hidden">
        {/* Sidebar (سمت راست در حالت RTL) */}
        <div className="w-80 flex flex-col gap-5 shrink-0">
          {/* Teacher Image Placeholder */}
          <div className="h-60 bg-white border border-gray-200 rounded-xl shadow-sm flex flex-col items-center justify-center p-4">
            <div className="w-full h-full border-2 border-dashed border-gray-100 rounded-lg flex flex-col items-center justify-center text-gray-300">
              {isCameraOn ? (
                <>
                  <span className="material-icons-round text-7xl mb-2">person_outline</span>
                  <p className="text-xs font-bold text-gray-500">محل قرارگیری تصویر دوربین</p>
                  <p className="text-[10px] mt-1 text-gray-400">تصویر معلم</p>
                </>
              ) : (
                <>
                  <span className="material-icons-round text-7xl mb-2">videocam_off</span>
                  <p className="text-xs font-bold text-gray-500">دوربین خاموش</p>
                </>
              )}
            </div>
          </div>

          {/* Upload Area */}
          <div className="flex-1 bg-white border border-gray-200 rounded-xl shadow-sm p-5 flex flex-col min-h-0">
            <SessionPhotoUpload classId="demo" hideActions={isRecording} />
          </div>
        </div>

        {/* Main Screen Share Area (سمت چپ در حالت RTL) */}
        <div className="flex-1 bg-white border border-gray-200 rounded-xl shadow-sm flex flex-col items-center justify-center relative overflow-hidden">
          {isScreenSharing ? (
            <div className="w-full h-full bg-slate-900 flex items-center justify-center animate-in fade-in duration-500">
              <div className="text-white text-center">
                <div className="relative inline-block">
                  <span className="material-icons-round text-8xl mb-4 text-primary opacity-20 animate-ping absolute inset-0">personal_video</span>
                  <span className="material-icons-round text-8xl mb-4 text-primary relative">personal_video</span>
                </div>
                <p className="text-2xl font-black tracking-tight">در حال اشتراک‌گذاری صفحه...</p>
                <button 
                  onClick={toggleScreenShare}
                  className="mt-6 px-6 py-2 bg-white/10 hover:bg-white/20 text-white rounded-full text-sm font-bold backdrop-blur-sm transition-all border border-white/10"
                >
                  توقف اشتراک‌گذاری
                </button>
              </div>
            </div>
          ) : (
            <div className="text-center group">
              <div className="w-24 h-24 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-6 group-hover:scale-110 transition-transform duration-300">
                <span className="material-icons-round text-6xl text-gray-200 group-hover:text-primary transition-colors">monitor</span>
              </div>
              <h2 className="text-2xl font-black text-gray-700 mb-2">محل قرارگیری شیر اسکرین</h2>
              <p className="text-gray-400 text-sm max-w-xs mx-auto leading-relaxed">برای شروع ارائه و اشتراک صفحه نمایش، دکمه مانیتور را از نوار ابزار بالا فشار دهید</p>
            </div>
          )}

          {/* نشانگر رکورد روی تصویر اصلی */}
          {isRecording && (
            <div className="absolute top-4 right-4 flex items-center gap-2 bg-red-600/10 backdrop-blur-md px-3 py-1.5 rounded-full border border-red-600/20">
              <span className="w-2 h-2 bg-red-600 rounded-full animate-pulse"></span>
              <span className="text-[10px] font-bold text-red-600 uppercase tracking-widest">RECORDING</span>
            </div>
          )}
        </div>
      </main>

      <footer className="h-9 px-6 flex items-center justify-between text-[11px] text-gray-400 bg-white border-t border-gray-100 shadow-[0_-1px_2px_rgba(0,0,0,0.02)]">
        <div className="font-medium">{currentTime}</div>
        <div className="flex gap-6 items-center">
          <div className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 bg-success rounded-full"></span>
            <span>وضعیت اتصال: عالی</span>
          </div>
          <span className="opacity-60">نسخه 1.2.0</span>
        </div>
      </footer>
    </div>
  );
};

