'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { ControlBar } from './ControlBar';
import { ScreenShareView } from './ScreenShareView';
import { CameraView } from './CameraView';
import { SessionPhotoUpload } from './SessionPhotoUpload';
import { useLocalRecorder } from './LocalRecorder';
import { TabletConnectionGuide } from './TabletConnectionGuide';
import { UploadProgress } from './UploadProgress';
import { WebRTCClient } from '@/lib/webrtc/client';

interface VideoRoomProps {
  roomId: string;
  userId: string;
  userName: string;
  classId: string;
  onLeave?: () => void;
  /** عنوان کلاس برای نمایش در بلوک اطلاعات جلسه (اختیاری) */
  className?: string;
  /** نام درس برای ساخت نام فایل ضبط (اختیاری) */
  subject?: string;
  /** لینک دعوت برای کپی (اختیاری) */
  inviteLink?: string;
}

interface Participant {
  socketId: string;
  userId: string;
  userName: string;
  stream?: MediaStream;
  screenStream?: MediaStream;
}

export const VideoRoom: React.FC<VideoRoomProps> = ({ roomId, userId, userName, classId, onLeave, className: classNameProp, subject, inviteLink }) => {
  const [participants, setParticipants] = useState<Map<string, Participant>>(new Map());
  const [isMicOn, setIsMicOn] = useState(true);
  const [isCameraOn, setIsCameraOn] = useState(true);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [isConnecting, setIsConnecting] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [connectionQuality, setConnectionQuality] = useState<'excellent' | 'good' | 'poor'>('excellent');
  const [showTabletGuide, setShowTabletGuide] = useState(false);
  const [showSuccessNotification, setShowSuccessNotification] = useState(false);
  const [mediaPermissionGranted, setMediaPermissionGranted] = useState(false);
  const [sessionPhotoUrl, setSessionPhotoUrl] = useState<string | null>(null);
  
  const webrtcClientRef = useRef<WebRTCClient | null>(null);
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const isConnectingRef = useRef<boolean>(false); // Prevent multiple simultaneous connections

  // استفاده از Local Recorder
  const recordingBaseName = [classNameProp, subject].filter(Boolean).join(' - ');

  const handleSessionPhotoChange = useCallback((url: string | null, contentType: string | null) => {
    setSessionPhotoUrl(contentType?.startsWith('image/') ? url : null);
  }, []);

  const localRecorder = useLocalRecorder(
    classId,
    recordingBaseName,
    (recordingId) => {
      console.log('[VideoRoom] ✅ Recording completed callback received!', { recordingId });
      setShowSuccessNotification(true);
      setTimeout(() => {
        setShowSuccessNotification(false);
      }, 5000);
    },
    (error) => {
      console.error('[VideoRoom] ❌ Recording error:', error);
      setError(error);
    },
    sessionPhotoUrl
  );

  // Initialize WebRTC connection
  useEffect(() => {
    // Prevent multiple simultaneous connections
    if (isConnectingRef.current) {
      console.warn('[VideoRoom] Connection already in progress, skipping duplicate call');
      return;
    }
    
    // Cleanup previous client if exists
    if (webrtcClientRef.current) {
      console.log('[VideoRoom] Cleaning up previous WebRTC client');
      webrtcClientRef.current.disconnect();
      webrtcClientRef.current = null;
    }

    isConnectingRef.current = true; // Mark as connecting
    const client = new WebRTCClient();
    webrtcClientRef.current = client;

    let isMounted = true; // Track if component is still mounted

    client.connect(roomId, userId, userName)
      .then(async () => {
        isConnectingRef.current = false; // Mark connection as complete
        if (!isMounted) {
          return; // Component unmounted, don't update state
        }
        setIsConnecting(false);
        setError(null);
        // Don't request media immediately - wait for user interaction
      })
      .catch((err) => {
        isConnectingRef.current = false; // Mark connection as complete (failed)
        if (!isMounted) {
          return; // Component unmounted, don't update state
        }
        console.error('[VideoRoom] Connection error:', err);
        setError(err.message || 'خطا در اتصال به کلاس');
        setIsConnecting(false);
      });

    // Listen for stream events
    const handleStream = (event: CustomEvent) => {
      if (!isMounted) return;
      const { socketId, stream, userId: peerUserId, userName: peerUserName } = event.detail;
      console.log('[VideoRoom] Stream received:', { socketId, peerUserId, peerUserName });
      
      setParticipants(prev => {
        const newMap = new Map(prev);
        const existing = newMap.get(socketId);
        newMap.set(socketId, {
          ...existing,
          socketId,
          userId: peerUserId,
          userName: peerUserName,
          stream,
        });
        return newMap;
      });
    };

    const handlePeerRemoved = (event: CustomEvent) => {
      if (!isMounted) return;
      const { socketId } = event.detail;
      console.log('[VideoRoom] Peer removed:', socketId);
      
      setParticipants(prev => {
        const newMap = new Map(prev);
        newMap.delete(socketId);
        return newMap;
      });
    };

    window.addEventListener('webrtc-stream', handleStream as EventListener);
    window.addEventListener('webrtc-peer-removed', handlePeerRemoved as EventListener);

    return () => {
      isMounted = false; // Mark as unmounted
      isConnectingRef.current = false; // Reset connection flag
      window.removeEventListener('webrtc-stream', handleStream as EventListener);
      window.removeEventListener('webrtc-peer-removed', handlePeerRemoved as EventListener);
      
      if (webrtcClientRef.current) {
        console.log('[VideoRoom] Disconnecting WebRTC client on cleanup');
        webrtcClientRef.current.disconnect();
        webrtcClientRef.current = null;
      }
    };
  }, [roomId, userId, userName]);

  // Update local stream when camera/mic state changes
  useEffect(() => {
    if (webrtcClientRef.current && !isConnecting && mediaPermissionGranted) {
      webrtcClientRef.current.setVideoEnabled(isCameraOn);
      webrtcClientRef.current.setAudioEnabled(isMicOn);
    }
  }, [isCameraOn, isMicOn, isConnecting, mediaPermissionGranted]);

  // Find screen share participant
  const screenShareParticipant = Array.from(participants.values()).find(
    (p) => p.screenStream || (webrtcClientRef.current?.isScreenSharingActive() && p.socketId === 'local')
  );

  // Get local participant
  const localParticipant = participants.get('local');

  // Sync stream to video element when both are available and stream has video (fixes timing: element mounts after setMediaPermissionGranted)
  const localStreamHasVideo = Boolean(localParticipant?.stream?.getVideoTracks?.().length);
  useEffect(() => {
    const stream = localParticipant?.stream;
    const videoEl = localVideoRef.current;
    if (videoEl && stream && stream.getVideoTracks().length > 0) {
      videoEl.srcObject = stream;
      return () => {
        videoEl.srcObject = null;
      };
    }
  }, [localParticipant?.stream]);

  // Diagnostic: log main preview state so we can see what the UI receives from LocalRecorder
  useEffect(() => {
    const hasCameraStream = Boolean(localRecorder.cameraStream);
    const hasDisplayStream = Boolean(localRecorder.displayStream);
    const branch =
      localRecorder.isRecording && localRecorder.cameraStream
        ? 'camera'
        : isScreenSharing && webrtcClientRef.current?.getScreenStreamValue()
          ? 'screenShare'
          : screenShareParticipant?.screenStream
            ? 'participantScreen'
            : localRecorder.isRecording && localRecorder.displayStream
              ? 'displayStream'
              : 'placeholder';
    console.log('[VideoRoom] Main preview state:', {
      isRecording: localRecorder.isRecording,
      hasCameraStream,
      hasDisplayStream,
      branch,
    });
  }, [localRecorder.isRecording, localRecorder.cameraStream, localRecorder.displayStream, isScreenSharing, screenShareParticipant]);

  const enableMedia = useCallback(async () => {
    if (!webrtcClientRef.current || mediaPermissionGranted) return;

    try {
      // فقط صدا، بدون ویدئو — چراغ دوربین روشن نشود تا هنگام رکورد درخواست شود
      const localStream = await webrtcClientRef.current.getLocalStream(false, true);
      
      // Set local video
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = localStream;
      }

      // Add local participant
      setParticipants(prev => {
        const newMap = new Map(prev);
        newMap.set('local', {
          socketId: 'local',
          userId,
          userName,
          stream: localStream,
        });
        return newMap;
      });

      setMediaPermissionGranted(true);
      setError(null);
    } catch (err: any) {
      console.error('[VideoRoom] Error getting media:', err);
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        setError('دسترسی به دوربین و میکروفون رد شد. لطفاً در تنظیمات مرورگر اجازه دسترسی را بدهید.');
      } else if (err.name === 'NotFoundError') {
        setError('دوربین یا میکروفون یافت نشد. لطفاً دستگاه را متصل کنید یا از مرورگر/سیستم دیگری استفاده کنید.');
      } else {
        setError(err.message || 'خطا در دسترسی به دوربین و میکروفون');
      }
    }
  }, [userId, userName, isCameraOn, isMicOn, mediaPermissionGranted]);

  const toggleMic = useCallback(() => {
    if (!mediaPermissionGranted) {
      enableMedia();
      return;
    }
    setIsMicOn(prev => !prev);
  }, [mediaPermissionGranted, enableMedia]);

  const toggleCamera = useCallback(() => {
    if (!mediaPermissionGranted) {
      enableMedia();
      return;
    }
    setIsCameraOn(prev => !prev);
  }, [mediaPermissionGranted, enableMedia]);

  const toggleScreenShare = useCallback(async () => {
    if (!webrtcClientRef.current) return;

    try {
      if (isScreenSharing) {
        webrtcClientRef.current.stopScreenShare();
        setIsScreenSharing(false);
        
        setParticipants(prev => {
          const newMap = new Map(prev);
          const local = newMap.get('local');
          if (local) {
            newMap.set('local', {
              ...local,
              screenStream: undefined,
            });
          }
          return newMap;
        });
      } else {
        const screenStream = await webrtcClientRef.current.startScreenShare();
        setIsScreenSharing(true);
        
        setParticipants(prev => {
          const newMap = new Map(prev);
          const local = newMap.get('local');
          if (local) {
            newMap.set('local', {
              ...local,
              screenStream,
            });
          }
          return newMap;
        });
      }
    } catch (err) {
      console.error('Error toggling screen share:', err);
      setError('خطا در اشتراک صفحه');
    }
  }, [isScreenSharing]);

  const toggleRecord = useCallback(async () => {
    if (localRecorder.isRecording) {
      localRecorder.stopRecording();
    } else {
      await localRecorder.startRecording();
    }
  }, [localRecorder]);

  const handleLeave = useCallback(async () => {
    if (webrtcClientRef.current) {
      webrtcClientRef.current.disconnect();
    }
    if (onLeave) {
      onLeave();
    }
  }, [onLeave]);

  const getCurrentTime = () => {
    const now = new Date();
    return now.toLocaleTimeString('fa-IR', { 
      hour: '2-digit', 
      minute: '2-digit',
      hour12: false 
    });
  };

  const [currentTime, setCurrentTime] = useState(getCurrentTime());

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(getCurrentTime());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  if (error) {
    return (
      <div className="flex items-center justify-center h-screen bg-[#f8fafc]" dir="rtl">
        <div className="text-center">
          <p className="text-red-600 mb-4">{error}</p>
          <button 
            onClick={handleLeave}
            className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-blue-600 transition-colors"
          >
            خروج از کلاس
          </button>
        </div>
      </div>
    );
  }

  if (isConnecting) {
    return (
      <div className="flex items-center justify-center h-screen bg-[#f8fafc]" dir="rtl">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-slate-600">در حال اتصال به کلاس...</p>
        </div>
      </div>
    );
  }

  if (!mediaPermissionGranted) {
    return (
      <div className="flex items-center justify-center h-screen bg-[#f8fafc]" dir="rtl">
        <div className="text-center max-w-md">
          <div className="mb-6">
            <span className="material-icons-round text-6xl text-primary mb-4">videocam</span>
          </div>
          <h2 className="text-2xl font-bold text-slate-900 mb-4">فعال‌سازی میکروفون</h2>
          <p className="text-slate-600 mb-6">
            برای استفاده از کلاس آنلاین به میکروفون نیاز دارید. دوربین فقط هنگام رکورد روشن می‌شود.
            لطفاً روی دکمه زیر کلیک کنید تا درخواست دسترسی نمایش داده شود.
          </p>
          <button
            onClick={enableMedia}
            className="px-6 py-3 bg-primary text-white rounded-lg hover:bg-blue-600 transition-colors font-medium"
          >
            فعال‌سازی میکروفون
          </button>
          {error && (
            <p className="text-red-600 mt-4 text-sm">{error}</p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="main-container bg-[#f8fafc] h-screen w-screen flex flex-col fixed inset-0" dir="rtl">
      {/* Tablet Connection Guide Modal */}
      {showTabletGuide && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <TabletConnectionGuide
            onDismiss={() => setShowTabletGuide(false)}
            onStartRecording={() => {
              setShowTabletGuide(false);
              localRecorder.startRecording();
            }}
          />
        </div>
      )}

      {/* Upload Progress */}
      {localRecorder.isUploading && localRecorder.uploadProgress && (
        <UploadProgress
          progress={localRecorder.uploadProgress}
          onCancel={localRecorder.cancelUpload}
          fileName={localRecorder.recordingFileName}
        />
      )}

      {/* Success Notification */}
      {showSuccessNotification && (
        <div className="fixed top-4 left-4 right-4 md:left-auto md:right-4 md:w-96 z-50" dir="rtl">
          <div className="bg-green-500 text-white p-4 rounded-lg shadow-lg flex items-center gap-3">
            <span className="material-icons-round">check_circle</span>
            <div className="flex-1">
              <p className="font-bold">رکورد با موفقیت ذخیره شد</p>
              <p className="text-sm opacity-90">می‌توانید آن را از بخش رکوردها مشاهده کنید</p>
            </div>
            <button
              onClick={() => setShowSuccessNotification(false)}
              className="text-white hover:opacity-70"
            >
              <span className="material-icons-round">close</span>
            </button>
          </div>
        </div>
      )}

      <ControlBar
        isMicOn={isMicOn}
        isCamOn={isCameraOn}
        isRecording={localRecorder.isRecording}
        isPaused={localRecorder.isPaused}
        isSharing={isScreenSharing}
        recordingDuration={localRecorder.duration}
        estimatedFileSize={localRecorder.estimatedFileSize}
        recordingFileName={localRecorder.recordingFileName}
        onToggleMic={toggleMic}
        onToggleCam={toggleCamera}
        onToggleShare={toggleScreenShare}
        onToggleRecord={toggleRecord}
        onPauseRecord={localRecorder.pauseRecording}
        onResumeRecord={localRecorder.resumeRecording}
        onShowTabletGuide={() => setShowTabletGuide(true)}
        onClose={handleLeave}
      />

      <main className="flex-1 p-2 md:p-5 flex flex-col md:flex-row gap-2 md:gap-5 overflow-hidden">
        {/* سایدبار: روی موبایل پایین و فشرده؛ روی دسکتاپ راست */}
        <div className="order-2 md:order-1 w-full md:w-80 flex flex-row md:flex-col gap-2 md:gap-5 shrink-0 h-24 md:h-auto">
          <div className="bg-white border border-gray-200 rounded-xl shadow-sm flex flex-col overflow-hidden w-24 md:w-auto shrink-0">
            <p className="hidden md:block text-xs font-medium text-slate-500 px-3 py-2 border-b border-gray-100">دوربین شما</p>
            <div className="h-full md:h-60 flex flex-col items-center justify-center p-1 md:p-4 overflow-hidden">
              {localRecorder.isRecording && localRecorder.cameraStream ? (
                <CameraView key={localRecorder.cameraStream.id} stream={localRecorder.cameraStream} isLocal={true} />
              ) : localStreamHasVideo ? (
                <video
                  ref={localVideoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover rounded-lg -scale-x-100"
                />
              ) : (
                <CameraView isLocal={true} />
              )}
            </div>
          </div>

          {/* اطلاعات جلسه (اختیاری) */}
          {(classNameProp || inviteLink) && (
            <div className="hidden md:flex bg-white border border-gray-200 rounded-xl shadow-sm p-4 flex-col gap-2">
              <p className="text-xs font-medium text-slate-500 border-b border-gray-100 pb-2">اطلاعات جلسه</p>
              {classNameProp && <p className="text-sm text-slate-800 truncate" title={classNameProp}>{classNameProp}</p>}
              {inviteLink && (
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(inviteLink);
                  }}
                  className="text-xs text-primary hover:underline text-right"
                >
                  کپی لینک دعوت
                </button>
              )}
            </div>
          )}

          {/* Upload Area */}
          <div className="flex-1 bg-white border border-gray-200 rounded-xl shadow-sm p-2 md:p-5 flex flex-col min-h-0 min-w-0">
            <SessionPhotoUpload
              classId={classId}
              hideActions={localRecorder.isRecording}
              onPhotoChange={handleSessionPhotoChange}
            />
          </div>
        </div>

        {/* Main Area — فقط شیر اسکرین یا placeholder؛ تصویر معلم فقط در سایدبار «دوربین شما» */}
        <div className="order-1 md:order-2 flex-1 min-h-0 bg-white border border-gray-200 rounded-xl shadow-sm flex flex-col items-center justify-center relative overflow-hidden">
          {isScreenSharing && webrtcClientRef.current?.getScreenStreamValue() ? (
            <div className="w-full h-full bg-slate-900">
              <ScreenShareView stream={webrtcClientRef.current.getScreenStreamValue() || undefined} />
            </div>
          ) : screenShareParticipant?.screenStream ? (
            <div className="w-full h-full bg-slate-900">
              <ScreenShareView stream={screenShareParticipant.screenStream} />
            </div>
          ) : localRecorder.isRecording && localRecorder.displayStream ? (
            <div className="w-full h-full bg-slate-900">
              <ScreenShareView stream={localRecorder.displayStream} />
            </div>
          ) : (
            <div className="text-center group">
              <div className="w-24 h-24 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-6 group-hover:scale-110 transition-transform duration-300">
                <span className="material-icons-round text-6xl text-gray-200 group-hover:text-primary transition-colors">monitor</span>
              </div>
              <h2 className="text-2xl font-black text-gray-700 mb-2">محل قرارگیری شیر اسکرین</h2>
              <p className="text-gray-400 text-sm max-w-xs mx-auto leading-relaxed">برای شروع ارائه و اشتراک صفحه نمایش، دکمه مانیتور را از نوار ابزار بالا فشار دهید</p>
              <p className="text-gray-400 text-xs max-w-xs mx-auto leading-relaxed mt-2">ترجیحاً پنجره یا تب دیگری (غیر از همین صفحه) را به‌عنوان منبع انتخاب کنید.</p>
            </div>
          )}

          {/* راهنما وقتی رکورد است ولی دوربین در دسترس نیست */}
          {localRecorder.isRecording && !localRecorder.cameraStream && (
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 px-4 py-2 bg-amber-500/90 text-white text-xs font-medium rounded-lg shadow-lg z-10" dir="rtl">
              برای نمایش تصویر معلم، به دوربین اجازه دسترسی دهید
            </div>
          )}

          {/* نشانگر رکورد روی تصویر اصلی */}
          {localRecorder.isRecording && (
            <div className={`absolute top-4 right-4 flex items-center gap-2 backdrop-blur-md px-3 py-1.5 rounded-full border ${
              localRecorder.isPaused 
                ? 'bg-yellow-600/10 border-yellow-600/20' 
                : 'bg-red-600/10 border-red-600/20'
            }`}>
              <span className={`w-2 h-2 rounded-full ${
                localRecorder.isPaused ? 'bg-yellow-600' : 'bg-red-600 animate-pulse'
              }`}></span>
              <span className={`text-[10px] font-bold uppercase tracking-widest ${
                localRecorder.isPaused ? 'text-yellow-600' : 'text-red-600'
              }`}>
                {localRecorder.isPaused ? 'PAUSED' : 'RECORDING'}
              </span>
              <span className="text-[10px] font-medium text-slate-600">
                {localRecorder.formatTime(localRecorder.duration)}
              </span>
            </div>
          )}
        </div>
      </main>

      <footer className="h-9 px-6 flex items-center justify-between text-[11px] text-gray-400 bg-white border-t border-gray-100 shadow-[0_-1px_2px_rgba(0,0,0,0.02)]">
        <div className="font-medium">{currentTime}</div>
        <div className="flex gap-6 items-center">
          <div className="flex items-center gap-1.5">
            <span className={`w-1.5 h-1.5 rounded-full ${
              connectionQuality === 'excellent' ? 'bg-success' :
              connectionQuality === 'good' ? 'bg-yellow-500' : 'bg-red-500'
            }`}></span>
            <span>وضعیت اتصال: {
              connectionQuality === 'excellent' ? 'عالی' :
              connectionQuality === 'good' ? 'خوب' : 'ضعیف'
            }</span>
          </div>
          <span className="opacity-60">نسخه 1.2.0</span>
        </div>
      </footer>
    </div>
  );
};
