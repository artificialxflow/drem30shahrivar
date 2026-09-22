'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import { ChunkedUploader, ChunkedUploader as ChunkedUploaderClass, UploadProgress } from '@/lib/upload/chunkedUpload';

interface UseLocalRecorderReturn {
  isRecording: boolean;
  isPaused: boolean;
  duration: number;
  isUploading: boolean;
  uploadProgress: UploadProgress | null;
  estimatedFileSize: number; // بایت
  recordingFileName: string;
  cameraStream: MediaStream | null; // فقط هنگام رکورد؛ برای نمایش در سایدبار
  displayStream: MediaStream | null; // فقط هنگام رکورد؛ برای پیش‌نمایش صفحه در UI
  startRecording: () => Promise<void>;
  pauseRecording: () => void;
  resumeRecording: () => void;
  stopRecording: () => void;
  cancelUpload: () => void;
  formatTime: (seconds: number) => string;
  formatFileSize: (bytes: number) => string;
}

const sanitizeFileBaseName = (input?: string): string => {
  const raw = (input || '').toString();
  const withoutInvalidChars = raw.replace(/[<>:"/\\|?*\u0000-\u001F]/g, '');
  const normalizedSpaces = withoutInvalidChars.replace(/\s+/g, ' ').trim();
  const trimmedDots = normalizedSpaces.replace(/^[. ]+|[. ]+$/g, '');
  if (!trimmedDots) return 'recording';
  return trimmedDots.replace(/\s+/g, '-');
};

const ensureWebmExtension = (fileName: string): string => {
  if (fileName.toLowerCase().endsWith('.webm')) {
    return fileName;
  }
  return `${fileName}.webm`;
};

export function useLocalRecorder(
  classId: string,
  recordingBaseName?: string,
  onRecordingComplete?: (recordingId: string) => void,
  onError?: (error: string) => void,
  sessionPhotoUrl?: string | null
): UseLocalRecorderReturn {
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [duration, setDuration] = useState(0); // در ثانیه
  const [pausedDuration, setPausedDuration] = useState(0);
  const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<UploadProgress | null>(null);
  const [estimatedFileSize, setEstimatedFileSize] = useState(0);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [displayStream, setDisplayStream] = useState<MediaStream | null>(null);

  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const durationIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const startTimeRef = useRef<number>(0);
  const pausedTimeRef = useRef<number>(0);
  const uploaderRef = useRef<ChunkedUploaderClass | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const videoBitsPerSecondRef = useRef<number>(2500000); // 2.5 Mbps default
  const isStoppingRef = useRef<boolean>(false);
  const recordingStartTimeRef = useRef<number>(0); // زمان شروع recording
  const firstChunkReceivedRef = useRef<boolean>(false); // آیا اولین chunk دریافت شده
  const recordingStartedRef = useRef<boolean>(false); // ✅ آیا recording واقعاً شروع شده
  const isStartingRecordingRef = useRef<boolean>(false); // ✅ آیا در حال شروع recording هستیم (برای جلوگیری از cleanup race condition)
  const MIN_RECORDING_TIME = 3000; // ✅ حداقل 3 ثانیه (افزایش از 1000ms برای کاهش خطا)
  // Canvas compositor for whole-page layout recording
  const compositorDrawLoopIdRef = useRef<number | null>(null);
  const compositorCanvasStreamRef = useRef<MediaStream | null>(null);
  const compositorVideoDisplayRef = useRef<HTMLVideoElement | null>(null);
  const compositorVideoCameraRef = useRef<HTMLVideoElement | null>(null);
  const sessionPhotoUrlRef = useRef<string | null>(sessionPhotoUrl ?? null);
  sessionPhotoUrlRef.current = sessionPhotoUrl ?? null;
  const classTitleRef = useRef(recordingBaseName || '');
  classTitleRef.current = recordingBaseName || '';

  const recordingFileName = ensureWebmExtension(sanitizeFileBaseName(recordingBaseName));

  const stopCompositor = useCallback((stream?: MediaStream | null) => {
    if (typeof compositorDrawLoopIdRef.current === 'number') {
      cancelAnimationFrame(compositorDrawLoopIdRef.current);
      compositorDrawLoopIdRef.current = null;
    }
    if (stream) {
      const s = stream as MediaStream & { _compositorDrawLoopId?: number | null; _compositorCanvasStream?: MediaStream | null };
      if (typeof s._compositorDrawLoopId === 'number') {
        cancelAnimationFrame(s._compositorDrawLoopId);
      }
      if (s._compositorCanvasStream) {
        s._compositorCanvasStream.getTracks().forEach((t) => t.stop());
      }
    }
    if (compositorCanvasStreamRef.current) {
      compositorCanvasStreamRef.current.getTracks().forEach((t) => t.stop());
      compositorCanvasStreamRef.current = null;
    }
    if (compositorVideoDisplayRef.current) {
      compositorVideoDisplayRef.current.srcObject = null;
      compositorVideoDisplayRef.current = null;
    }
    if (compositorVideoCameraRef.current) {
      compositorVideoCameraRef.current.srcObject = null;
      compositorVideoCameraRef.current = null;
    }
  }, []);

  // تشخیص bandwidth و تنظیم کیفیت
  const detectBandwidth = useCallback(async (): Promise<number> => {
    try {
      // تست ساده bandwidth (اختیاری - می‌تواند بهبود یابد)
      const startTime = Date.now();
      const response = await fetch('/api/admin/classes', { method: 'HEAD' });
      const endTime = Date.now();
      
      // تخمین ساده - در production بهتر است از API مخصوص استفاده شود
      const latency = endTime - startTime;
      
      // تنظیم bitrate بر اساس latency
      if (latency < 100) {
        return 2500000; // 2.5 Mbps - اینترنت سریع
      } else if (latency < 300) {
        return 1800000; // 1.8 Mbps - اینترنت متوسط
      } else {
        return 1200000; // 1.2 Mbps - اینترنت کند
      }
    } catch {
      return 1800000; // پیش‌فرض
    }
  }, []);

  // آپلود recording
  const uploadRecording = useCallback(async (blob: Blob, duration: number, pausedDuration: number) => {
    try {
      console.log('[LocalRecorder] 📤 Starting upload...', { 
        fileSize: blob.size, 
        duration, 
        pausedDuration,
        classId 
      });
      
      setIsUploading(true);
      setUploadProgress(null);
      
      const fileSize = blob.size;
      setEstimatedFileSize(fileSize);

      // بررسی اینکه آیا باید از chunked upload استفاده کرد
      const useChunked = ChunkedUploaderClass.shouldUseChunkedUpload(fileSize);
      console.log('[LocalRecorder] Upload method:', useChunked ? 'chunked' : 'normal');

      if (useChunked) {
        // استفاده از chunked upload
        console.log('[LocalRecorder] Using chunked upload');
        abortControllerRef.current = new AbortController();
        
        const uploader = new ChunkedUploaderClass({
          file: blob,
          url: `/api/admin/classes/${classId}/recordings/upload-chunk`,
          fileName: recordingFileName,
          chunkSize: 5 * 1024 * 1024, // 5MB
          maxConcurrent: 2,
          maxRetries: 3,
          duration: duration,
          pausedDuration: pausedDuration,
          abortSignal: abortControllerRef.current.signal,
          onProgress: (progress) => {
            setUploadProgress(progress);
          },
          onError: (error) => {
            console.error('[LocalRecorder] Chunked upload error:', error);
            // فقط خطاهای جدی را نمایش بده
            if (!error.includes('cancelled')) {
              onError?.(`خطا در آپلود: ${error}`);
            }
          },
        });

        uploaderRef.current = uploader;
        
        console.log('[LocalRecorder] Starting chunked upload...');
        const result = await uploader.upload();
        console.log('[LocalRecorder] Chunked upload result:', result);
        
        if (result.success && result.recordingId) {
          console.log('[LocalRecorder] ✅ Upload successful! Recording ID:', result.recordingId);
          console.log('[LocalRecorder] Calling onRecordingComplete callback...');
          onRecordingComplete?.(result.recordingId);
          console.log('[LocalRecorder] onRecordingComplete callback called');
        } else {
          console.error('[LocalRecorder] ❌ Upload failed - no recordingId:', result);
          throw new Error('آپلود ناموفق بود');
        }
      } else {
        // آپلود عادی برای فایل‌های کوچک
        console.log('[LocalRecorder] Using normal upload');
        const formData = new FormData();
        formData.append('file', blob, recordingFileName);
        formData.append('duration', duration.toString());
        formData.append('pausedDuration', pausedDuration.toString());

        abortControllerRef.current = new AbortController();

        console.log('[LocalRecorder] Sending upload request...');
        const response = await fetch(`/api/admin/classes/${classId}/recordings/upload`, {
          method: 'POST',
          body: formData,
          signal: abortControllerRef.current.signal,
        });

        console.log('[LocalRecorder] Upload response status:', response.status, response.ok);
        const data = await response.json();
        console.log('[LocalRecorder] Upload response data:', data);
        
        if (response.ok && data.success) {
          console.log('[LocalRecorder] ✅ Upload successful! Recording ID:', data.recording.id);
          console.log('[LocalRecorder] Calling onRecordingComplete callback...');
          onRecordingComplete?.(data.recording.id);
          console.log('[LocalRecorder] onRecordingComplete callback called');
        } else {
          console.error('[LocalRecorder] ❌ Upload failed:', data);
          throw new Error(data.error || 'خطا در آپلود');
        }
      }
    } catch (error: any) {
      if (error.name === 'AbortError' || error.message?.includes('cancelled')) {
        console.log('[LocalRecorder] Upload cancelled by user');
        return;
      }
      console.error('[LocalRecorder] ❌ Error uploading recording:', error);
      
      // پیام خطای واضح‌تر
      let errorMessage = 'خطا در آپلود رکورد';
      if (error.message) {
        if (error.message.includes('Failed to finalize')) {
          errorMessage = 'خطا در نهایی‌سازی فایل. لطفاً دوباره تلاش کنید.';
        } else if (error.message.includes('network') || error.message.includes('fetch')) {
          errorMessage = 'خطا در اتصال به سرور. لطفاً اتصال اینترنت خود را بررسی کنید.';
        } else {
          errorMessage = `خطا در آپلود: ${error.message}`;
        }
      }
      
      onError?.(errorMessage);
    } finally {
      console.log('[LocalRecorder] Upload finished, cleaning up...');
      setIsUploading(false);
      setUploadProgress(null);
      uploaderRef.current = null;
      abortControllerRef.current = null;
    }
  }, [classId, onRecordingComplete, onError]);

  // شروع ضبط
  const startRecording = useCallback(async () => {
    let cameraStreamObj: MediaStream | null = null;
    try {
      // تشخیص bandwidth و تنظیم کیفیت
      const bitrate = await detectBandwidth();
      videoBitsPerSecondRef.current = bitrate;

      // راهنما قبل از انتخاب صفحه: تب همین کلاس را انتخاب نکنید؛ فقط همان منبع انتخاب‌شده ضبط می‌شود
      const confirmDisplay = window.confirm(
        'لطفاً در پنجره بعدی، پنجره یا تب دیگری (غیر از همین صفحه کلاس) را انتخاب کنید تا تصویر تکراری نشود. فقط همان پنجره یا تب که انتخاب می‌کنید ضبط می‌شود و تب‌ها یا پنجره‌های دیگری که بعداً باز کنید در تصویر ضبط دیده نمی‌شوند. در چند ثانیه اول ضبط، این تب را در فوکوس نگه دارید تا ضبط به‌درستی شروع شود. ادامه می‌دهید؟'
      );
      if (!confirmDisplay) return;

      // دریافت stream از صفحه
      console.log('[LocalRecorder] 🔍 DEBUG: Requesting display media...');
      const displayStream = await navigator.mediaDevices.getDisplayMedia({
        video: {
          displaySurface: 'monitor', // ترجیحاً صفحه کامل
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: true,
      });
      setDisplayStream(displayStream);
      const videoTrack = displayStream.getVideoTracks()[0];
      if (!videoTrack || videoTrack.readyState !== 'live') {
        displayStream.getTracks().forEach((t) => t.stop());
        setDisplayStream(null);
        throw new Error('منبع ویدیو آماده نیست. لطفاً دوباره تلاش کنید یا منبع دیگری انتخاب کنید.');
      }
      console.log('[LocalRecorder] Display stream set for UI preview, id:', displayStream.id);
      console.log('[LocalRecorder] 🔍 DEBUG: Display stream obtained:', {
        active: displayStream.active,
        id: displayStream.id,
        tracksCount: displayStream.getTracks().length,
        videoTracks: displayStream.getVideoTracks().map(t => ({
          id: t.id,
          kind: t.kind,
          readyState: t.readyState,
          enabled: t.enabled,
          muted: t.muted,
          label: t.label
        })),
        audioTracks: displayStream.getAudioTracks().map(t => ({
          id: t.id,
          kind: t.kind,
          readyState: t.readyState,
          enabled: t.enabled,
          muted: t.muted,
          label: t.label
        }))
      });

      // دریافت audio از میکروفون (اختیاری)
      let audioStream: MediaStream | null = null;
      try {
        console.log('[LocalRecorder] 🔍 DEBUG: Requesting user media (microphone)...');
        audioStream = await navigator.mediaDevices.getUserMedia({ 
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          }
        });
        console.log('[LocalRecorder] 🔍 DEBUG: Audio stream obtained:', {
          active: audioStream.active,
          id: audioStream.id,
          tracksCount: audioStream.getTracks().length,
          audioTracks: audioStream.getAudioTracks().map(t => ({
            id: t.id,
            kind: t.kind,
            readyState: t.readyState,
            enabled: t.enabled,
            muted: t.muted,
            label: t.label
          }))
        });
      } catch (error) {
        console.warn('[LocalRecorder] 🔍 DEBUG: Could not get microphone audio:', error);
      }

      // راهنما قبل از درخواست دوربین
      const confirmCamera = window.confirm(
        'برای نمایش تصویر شما در ویدیوی ضبط، به دوربین اجازه دهید. ادامه می‌دهید؟'
      );
      if (confirmCamera) {
        // دوربین فقط هنگام رکورد روشن می‌شود (چراغ فقط موقع رکورد)
        console.log('[LocalRecorder] Requesting camera for recording...');
        try {
          cameraStreamObj = await navigator.mediaDevices.getUserMedia({
            video: {
              width: { ideal: 640 },
              height: { ideal: 360 },
              frameRate: { ideal: 15, max: 15 },
            },
            audio: false,
          });
          setCameraStream(cameraStreamObj);
          console.log('[LocalRecorder] Camera obtained, tracks count:', cameraStreamObj.getVideoTracks().length);
        } catch (err: unknown) {
          const e = err as Error & { name?: string; message?: string; stack?: string };
          console.error('[LocalRecorder] Camera request failed:', err);
        }
      }
      if (!cameraStreamObj) {
        onError?.('[هشدار] دوربین در دسترس نیست؛ تصویر شما در ضبط نمایش داده نخواهد شد.');
      }

      // Canvas compositor: whole-page layout (main area + sidebar with camera)
      const CW = 1280;
      const CH = 720;
      const MAIN_W = 880;
      const SIDEBAR_W = 400;
      const CAMERA_H = 320;
      const TITLE_H = 48;
      const FPS = 20;

      const canvas = document.createElement('canvas');
      canvas.width = CW;
      canvas.height = CH;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        if (cameraStreamObj) cameraStreamObj.getTracks().forEach((t) => t.stop());
        throw new Error('Could not get canvas 2d context.');
      }

      const videoDisplay = document.createElement('video');
      videoDisplay.srcObject = displayStream;
      videoDisplay.muted = true;
      videoDisplay.playsInline = true;
      compositorVideoDisplayRef.current = videoDisplay;

      const videoCamera = document.createElement('video');
      if (cameraStreamObj) {
        videoCamera.srcObject = cameraStreamObj;
        videoCamera.muted = true;
        videoCamera.playsInline = true;
        compositorVideoCameraRef.current = videoCamera;
      } else {
        compositorVideoCameraRef.current = null;
      }

      await videoDisplay.play().catch(() => {});
      if (cameraStreamObj) await videoCamera.play().catch(() => {});

      const waitForVideo = (v: HTMLVideoElement, ms: number) =>
        new Promise<void>((resolve) => {
          if (v.readyState >= 2) return resolve();
          const onCanPlay = () => { v.removeEventListener('canplay', onCanPlay); resolve(); };
          v.addEventListener('canplay', onCanPlay);
          setTimeout(() => resolve(), ms);
        });
      await waitForVideo(videoDisplay, 2000);
      if (cameraStreamObj) await waitForVideo(videoCamera, 3000);

      const getSourceSize = (videoEl: HTMLVideoElement) => {
        const width = videoEl.videoWidth || videoEl.clientWidth || MAIN_W;
        const height = videoEl.videoHeight || videoEl.clientHeight || CH;
        return { width, height };
      };

      const sessionPhotoImage = new Image();
      let sessionPhotoLoadedSrc = '';

      const getSessionPhoto = () => {
        const url = sessionPhotoUrlRef.current;
        if (!url) {
          if (sessionPhotoLoadedSrc) {
            sessionPhotoLoadedSrc = '';
            sessionPhotoImage.removeAttribute('src');
          }
          return null;
        }
        if (sessionPhotoLoadedSrc !== url) {
          sessionPhotoLoadedSrc = url;
          sessionPhotoImage.src = url;
        }
        if (sessionPhotoImage.complete && sessionPhotoImage.naturalWidth > 0) {
          return sessionPhotoImage;
        }
        return null;
      };

      const preloadUrl = sessionPhotoUrlRef.current;
      if (preloadUrl) {
        await new Promise<void>((resolve) => {
          sessionPhotoLoadedSrc = preloadUrl;
          sessionPhotoImage.onload = () => resolve();
          sessionPhotoImage.onerror = () => resolve();
          sessionPhotoImage.src = preloadUrl;
          if (sessionPhotoImage.complete) resolve();
        });
      }

      const drawContainSource = (
        source: CanvasImageSource,
        srcW: number,
        srcH: number,
        x: number,
        y: number,
        w: number,
        h: number
      ) => {
        if (!srcW || !srcH) return;
        const srcRatio = srcW / srcH;
        const destRatio = w / h;
        let drawW = w;
        let drawH = h;
        let drawX = x;
        let drawY = y;
        if (srcRatio > destRatio) {
          drawH = w / srcRatio;
          drawY = y + (h - drawH) / 2;
        } else {
          drawW = h * srcRatio;
          drawX = x + (w - drawW) / 2;
        }
        ctx.drawImage(source, drawX, drawY, drawW, drawH);
      };

      const drawContain = (
        videoEl: HTMLVideoElement,
        x: number,
        y: number,
        w: number,
        h: number
      ) => {
        const { width: srcW, height: srcH } = getSourceSize(videoEl);
        drawContainSource(videoEl, srcW, srcH, x, y, w, h);
      };

      const drawCover = (
        videoEl: HTMLVideoElement,
        x: number,
        y: number,
        w: number,
        h: number
      ) => {
        const { width: srcW, height: srcH } = getSourceSize(videoEl);
        const srcRatio = srcW / srcH;
        const destRatio = w / h;
        let drawW = w;
        let drawH = h;
        let drawX = x;
        let drawY = y;
        if (srcRatio > destRatio) {
          drawW = h * srcRatio;
          drawX = x - (drawW - w) / 2;
        } else {
          drawH = w / srcRatio;
          drawY = y - (drawH - h) / 2;
        }
        ctx.drawImage(videoEl, drawX, drawY, drawW, drawH);
      };

      const drawCoverMirrored = (
        videoEl: HTMLVideoElement,
        x: number,
        y: number,
        w: number,
        h: number
      ) => {
        const { width: srcW, height: srcH } = getSourceSize(videoEl);
        const srcRatio = srcW / srcH;
        const destRatio = w / h;
        let drawW = w;
        let drawH = h;
        let drawX = x;
        let drawY = y;
        if (srcRatio > destRatio) {
          drawW = h * srcRatio;
          drawX = x - (drawW - w) / 2;
        } else {
          drawH = w / srcRatio;
          drawY = y - (drawH - h) / 2;
        }
        ctx.save();
        ctx.beginPath();
        ctx.rect(x, y, w, h);
        ctx.clip();
        ctx.translate(x + w, y);
        ctx.scale(-1, 1);
        ctx.drawImage(videoEl, drawX - x, drawY - y, drawW, drawH);
        ctx.restore();
      };

      const drawFrame = () => {
        if (!ctx || !canvas) return;
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(0, 0, CW, CH);
        if (videoDisplay.readyState >= 2) {
          drawContain(videoDisplay, 0, 0, MAIN_W, CH);
        }
        const camEl = compositorVideoCameraRef.current;
        if (cameraStreamObj && camEl) {
          try {
            drawCoverMirrored(camEl, MAIN_W, 0, SIDEBAR_W, CAMERA_H);
          } catch {
            ctx.fillStyle = '#334155';
            ctx.fillRect(MAIN_W, 0, SIDEBAR_W, CAMERA_H);
          }
        } else {
          ctx.fillStyle = '#334155';
          ctx.fillRect(MAIN_W, 0, SIDEBAR_W, CAMERA_H);
        }
        const title = classTitleRef.current.trim();
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(MAIN_W, CAMERA_H, SIDEBAR_W, TITLE_H);
        if (title) {
          ctx.save();
          ctx.fillStyle = '#ffffff';
          ctx.font = 'bold 20px Tahoma, Arial, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.direction = 'rtl';
          ctx.fillText(title, MAIN_W + SIDEBAR_W / 2, CAMERA_H + TITLE_H / 2, SIDEBAR_W - 16);
          ctx.restore();
        }
        const logoBoxY = CAMERA_H + TITLE_H;
        const logoBoxH = CH - logoBoxY;
        const photoPad = 16;
        const photoW = SIDEBAR_W - photoPad * 2;
        const photoH = Math.min(220, logoBoxH - photoPad * 2);
        const photoX = MAIN_W + photoPad;
        const photoY = logoBoxY + Math.floor((logoBoxH - photoH) / 2);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(MAIN_W, logoBoxY, SIDEBAR_W, logoBoxH);
        const sessionPhoto = getSessionPhoto();
        if (sessionPhoto) {
          drawContainSource(
            sessionPhoto,
            sessionPhoto.naturalWidth,
            sessionPhoto.naturalHeight,
            photoX,
            photoY,
            photoW,
            photoH
          );
        }
        compositorDrawLoopIdRef.current = requestAnimationFrame(drawFrame);
      };
      drawFrame();
      await new Promise((r) => setTimeout(r, 150));

      const canvasStream = canvas.captureStream(FPS);
      compositorCanvasStreamRef.current = canvasStream;

      const combinedStream = new MediaStream();
      canvasStream.getVideoTracks().forEach((t) => combinedStream.addTrack(t));
      const audioSource = audioStream ?? (displayStream.getAudioTracks().length ? displayStream : null);
      if (audioSource) {
        audioSource.getAudioTracks().forEach((t) => combinedStream.addTrack(t));
      }

      (combinedStream as any)._displayStream = displayStream;
      (combinedStream as any)._cameraStream = cameraStreamObj;
      if (audioStream) (combinedStream as any)._audioStream = audioStream;
      (combinedStream as any)._compositorDrawLoopId = compositorDrawLoopIdRef.current;
      (combinedStream as any)._compositorCanvasStream = canvasStream;

      displayStream.getVideoTracks().forEach((track) => {
        track.addEventListener('ended', () => {
          const elapsed = Date.now() - recordingStartTimeRef.current;
          console.error(`[LocalRecorder] Display track ended`, { elapsed, id: track.id });
        });
      });

      console.log('[LocalRecorder] 🔍 DEBUG: Combined stream (compositor) created:', {
        tracksCount: combinedStream.getTracks().length,
        videoTracks: combinedStream.getVideoTracks().length,
        audioTracks: combinedStream.getAudioTracks().length,
      });

      const allTracks = combinedStream.getTracks();
      if (allTracks.length === 0) {
        stopCompositor(combinedStream);
        displayStream.getTracks().forEach((t) => t.stop());
        if (cameraStreamObj) cameraStreamObj.getTracks().forEach((t) => t.stop());
        throw new Error('هیچ track فعالی یافت نشد. لطفاً مطمئن شوید که صفحه نمایش و میکروفون دسترسی دارند.');
      }
      const liveTracks = allTracks.filter((t) => t.readyState === 'live');
      if (liveTracks.length === 0) {
        console.warn('[LocalRecorder] ⚠️ No live tracks found, but continuing anyway...');
      }

      streamRef.current = combinedStream;

      // ✅ بررسی اینکه آیا track ها ended شده‌اند یا نه
      const displayVideoTrack = displayStream.getVideoTracks()[0];
      if (displayVideoTrack && displayVideoTrack.readyState === 'ended') {
        stopCompositor(combinedStream);
        displayStream.getTracks().forEach((t) => t.stop());
        if (cameraStreamObj) cameraStreamObj.getTracks().forEach((t) => t.stop());
        console.error('[LocalRecorder] ❌ Video track already ended before starting recording!');
        throw new Error('Screen share track has already ended. Please start screen sharing again.');
      }

      // ✅ بررسی اینکه stream فعال است
      // اما اگر track ها ended شده باشند، stream ممکنه active نباشه
      // پس این بررسی رو نرم‌تر می‌کنیم
      const hasLiveTracks = combinedStream.getTracks().some(t => t.readyState === 'live');
      if (!hasLiveTracks && !combinedStream.active) {
        stopCompositor(combinedStream);
        displayStream.getTracks().forEach((t) => t.stop());
        if (cameraStreamObj) cameraStreamObj.getTracks().forEach((t) => t.stop());
        throw new Error('Stream is not active and no live tracks found. Please check your screen share and microphone permissions.');
      }

      console.log('[LocalRecorder] Stream active status:', combinedStream.active);
      console.log('[LocalRecorder] Stream tracks count:', combinedStream.getTracks().length);
      console.log('[LocalRecorder] Live tracks count:', combinedStream.getTracks().filter(t => t.readyState === 'live').length);
      console.log('[LocalRecorder] Track states before MediaRecorder:', combinedStream.getTracks().map(t => ({
        kind: t.kind,
        readyState: t.readyState,
        enabled: t.enabled,
        muted: t.muted,
        id: t.id
      })));

      // ایجاد MediaRecorder
      // VP8 اغلب اولین keyframe را سریع‌تر از VP9 می‌دهد و خطای «شروع ضبط» را کاهش می‌دهد
      const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp8')
        ? 'video/webm;codecs=vp8'
        : MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
        ? 'video/webm;codecs=vp9'
        : MediaRecorder.isTypeSupported('video/webm')
        ? 'video/webm'
        : 'video/webm;codecs=vp8';

      console.log('[LocalRecorder] 🔍 DEBUG: Creating MediaRecorder with mimeType:', mimeType);
      console.log('[LocalRecorder] 🔍 DEBUG: Stream state BEFORE MediaRecorder creation:', {
        streamActive: combinedStream.active,
        streamId: combinedStream.id,
        tracksCount: combinedStream.getTracks().length,
        tracks: combinedStream.getTracks().map(t => ({
          id: t.id,
          kind: t.kind,
          readyState: t.readyState,
          enabled: t.enabled,
          muted: t.muted,
          label: t.label
        }))
      });

      const recorder = new MediaRecorder(combinedStream, {
        mimeType,
        videoBitsPerSecond: videoBitsPerSecondRef.current,
      });

      console.log('[LocalRecorder] 🔍 DEBUG: MediaRecorder created:', {
        state: recorder.state,
        mimeType: recorder.mimeType,
        videoBitsPerSecond: recorder.videoBitsPerSecond,
        audioBitsPerSecond: recorder.audioBitsPerSecond
      });
      console.log('[LocalRecorder] 🔍 DEBUG: Stream state AFTER MediaRecorder creation:', {
        streamActive: combinedStream.active,
        streamId: combinedStream.id,
        tracksCount: combinedStream.getTracks().length,
        tracks: combinedStream.getTracks().map(t => ({
          id: t.id,
          kind: t.kind,
          readyState: t.readyState,
          enabled: t.enabled,
          muted: t.muted,
          label: t.label
        }))
      });

      chunksRef.current = [];
      firstChunkReceivedRef.current = false;

      recorder.ondataavailable = (event) => {
        const chunkSize = event.data?.size || 0;
        const totalSize = chunksRef.current.reduce((sum, c) => sum + c.size, 0) + chunkSize;
        const recorderState = recorder.state;
        
        console.log('[LocalRecorder] 📦 Data available event fired:', {
          size: chunkSize,
          type: event.data?.type,
          chunksCount: chunksRef.current.length + 1,
          totalSize: totalSize,
          isRealData: chunkSize > 200,
          recorderState: recorderState,
          timestamp: new Date().toISOString()
        });
        
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data);
          const newTotalSize = chunksRef.current.reduce((sum, c) => sum + c.size, 0);
          console.log('[LocalRecorder] ✅ Chunk added. Total chunks:', chunksRef.current.length, 'Total size:', newTotalSize);
          
          // علامت‌گذاری که اولین chunk با داده واقعی دریافت شد
          // نرم‌تر کردن: اگر chunk size > 100 باشد، قبول کنیم
          if (!firstChunkReceivedRef.current && chunkSize > 100) {
            firstChunkReceivedRef.current = true;
            console.log('[LocalRecorder] ✅ First real chunk received! Recording is now ready.');
          }
        } else {
          console.warn('[LocalRecorder] ⚠️ Empty chunk received (size:', chunkSize, ')');
        }
      };

      recorder.onstop = async () => {
        const onstopFiredTime = Date.now();
        console.log('[LocalRecorder] 🔍 DEBUG: 📹 MediaRecorder onstop event fired at:', onstopFiredTime);
        console.log('[LocalRecorder] 🔍 DEBUG: onstop - MediaRecorder state:', recorder.state);
        console.log('[LocalRecorder] 🔍 DEBUG: onstop - Chunks count:', chunksRef.current.length);
        console.log('[LocalRecorder] 🔍 DEBUG: onstop - Chunks sizes:', chunksRef.current.map(c => c.size));
        const totalSize = chunksRef.current.reduce((sum, c) => sum + c.size, 0);
        console.log('[LocalRecorder] 🔍 DEBUG: onstop - Total chunks size:', totalSize);
        console.log('[LocalRecorder] 🔍 DEBUG: onstop - Recording duration:', duration, 'seconds');
        console.log('[LocalRecorder] 🔍 DEBUG: onstop - isStopping flag:', isStoppingRef.current);
        console.log('[LocalRecorder] 🔍 DEBUG: onstop - recordingStarted flag:', recordingStartedRef.current);
        console.log('[LocalRecorder] 🔍 DEBUG: onstop - recordingStartTime:', recordingStartTimeRef.current);
        
        // ✅ بررسی اینکه آیا recording واقعاً شروع شده یا نه
        if (!recordingStartedRef.current || recordingStartTimeRef.current === 0) {
          console.warn('[LocalRecorder] 🔍 DEBUG: ⚠️ onstop fired but recording never started properly');
          console.warn('[LocalRecorder] 🔍 DEBUG: Full diagnostic info:', {
            recordingStarted: recordingStartedRef.current,
            recordingStartTime: recordingStartTimeRef.current,
            recorderState: recorder.state,
            chunksCount: chunksRef.current.length,
            streamRefExists: !!streamRef.current,
            streamActive: streamRef.current?.active,
            streamTracksCount: streamRef.current?.getTracks().length,
            streamTracks: streamRef.current?.getTracks().map(t => ({
              id: t.id,
              kind: t.kind,
              readyState: t.readyState,
              enabled: t.enabled,
              muted: t.muted
            }))
          });
          // Reset flags
          recordingStartedRef.current = false;
          firstChunkReceivedRef.current = false;
          isStoppingRef.current = false;
          setIsRecording(false);
          setIsPaused(false);
          setMediaRecorder(null);
          return;
        }
        
        const elapsedTime = Date.now() - recordingStartTimeRef.current;
        console.log('[LocalRecorder] 🔍 DEBUG: onstop - Elapsed time since start:', elapsedTime, 'ms');
        console.log('[LocalRecorder] 🔍 DEBUG: onstop - First chunk received:', firstChunkReceivedRef.current);
        
        // ✅ بررسی اینکه آیا track ها ended شده‌اند یا نه
        console.log('[LocalRecorder] 🔍 DEBUG: onstop - Checking stream tracks...');
        const streamTracks = streamRef.current?.getTracks() || [];
        console.log('[LocalRecorder] 🔍 DEBUG: onstop - Stream reference exists:', !!streamRef.current);
        console.log('[LocalRecorder] 🔍 DEBUG: onstop - Stream active:', streamRef.current?.active);
        console.log('[LocalRecorder] 🔍 DEBUG: onstop - Total stream tracks:', streamTracks.length);
        console.log('[LocalRecorder] 🔍 DEBUG: onstop - All stream tracks details:', streamTracks.map(t => ({
          id: t.id,
          kind: t.kind,
          readyState: t.readyState,
          enabled: t.enabled,
          muted: t.muted,
          label: t.label
        })));
        
        const endedTracks = streamTracks.filter(t => t.readyState === 'ended');
        const liveTracks = streamTracks.filter(t => t.readyState === 'live');
        // Note: MediaStreamTrackState only has 'live' or 'ended', not 'paused'
        
        console.log('[LocalRecorder] 🔍 DEBUG: onstop - Track state summary:', {
          total: streamTracks.length,
          ended: endedTracks.length,
          live: liveTracks.length,
          // Note: MediaStreamTrackState only has 'live' or 'ended', not 'paused'
          endedTracksDetails: endedTracks.map(t => ({
            id: t.id,
            kind: t.kind,
            readyState: t.readyState,
            enabled: t.enabled,
            muted: t.muted,
            label: t.label
          })),
          liveTracksDetails: liveTracks.map(t => ({
            id: t.id,
            kind: t.kind,
            readyState: t.readyState,
            enabled: t.enabled,
            muted: t.muted,
            label: t.label
          }))
        });
        
        if (endedTracks.length > 0) {
          console.warn('[LocalRecorder] 🔍 DEBUG: ⚠️ Some tracks ended:', endedTracks.map(t => ({
            id: t.id,
            kind: t.kind,
            readyState: t.readyState,
            enabled: t.enabled,
            muted: t.muted,
            label: t.label
          })));
          
          // ✅ اگر همه track ها ended شده‌اند، این یک مشکل جدی است
          if (endedTracks.length === streamTracks.length) {
            console.error('[LocalRecorder] 🔍 DEBUG: ❌ All tracks ended! This is why recording stopped.');
            console.error('[LocalRecorder] 🔍 DEBUG: Critical diagnostic information:', {
              elapsedTime: elapsedTime,
              elapsedTimeSeconds: Math.round(elapsedTime / 1000),
              recordingStartTime: recordingStartTimeRef.current,
              onstopFiredTime: onstopFiredTime,
              recorderState: recorder.state,
              streamRefExists: !!streamRef.current,
              streamActive: streamRef.current?.active,
              streamId: streamRef.current?.id,
              totalTracks: streamTracks.length,
              allTracksEnded: true,
              chunksCount: chunksRef.current.length,
              totalChunksSize: totalSize,
              firstChunkReceived: firstChunkReceivedRef.current,
              recordingStarted: recordingStartedRef.current,
              isStopping: isStoppingRef.current,
              allTracks: streamTracks.map(t => ({
                id: t.id,
                kind: t.kind,
                readyState: t.readyState,
                enabled: t.enabled,
                muted: t.muted,
                label: t.label
              })),
              displayStreamActive: (combinedStream as any)?._displayStream?.active,
              audioStreamActive: (combinedStream as any)?._audioStream?.active,
              displayStreamTracks: (combinedStream as any)?._displayStream?.getTracks().map((t: MediaStreamTrack) => ({
                id: t.id,
                kind: t.kind,
                readyState: t.readyState
              })),
              audioStreamTracks: (combinedStream as any)?._audioStream?.getTracks().map((t: MediaStreamTrack) => ({
                id: t.id,
                kind: t.kind,
                readyState: t.readyState
              }))
            });

            // اگر ضبط به اندازه کافی طولانی بوده، پیام خطا را به کاربر بده
            if (elapsedTime >= MIN_RECORDING_TIME) {
              onError?.(
                `همه track ها متوقف شدند. لطفاً مطمئن شوید که:\n` +
                `• صفحه نمایش و میکروفون دسترسی دارند\n` +
                `• صفحه نمایش را قطع نکرده‌اید\n` +
                `• حداقل ${Math.ceil(MIN_RECORDING_TIME / 1000)} ثانیه صبر کنید\n\n` +
                `سپس دوباره تلاش کنید.`
              );
            } else {
              // ضبط خیلی زود متوقف شده؛ به جای نشان دادن خطای قرمز، فقط لاگ هشدار بده
              console.warn('[LocalRecorder] All tracks ended very early (< MIN_RECORDING_TIME); treating as early stop without user-facing error.');
            }
            
            // Reset flags
            isStoppingRef.current = false;
            firstChunkReceivedRef.current = false;
            recordingStartedRef.current = false;
            
            // ✅ حذف track ended listeners
            const trackEndedHandlers = (recorder as any)?._trackEndedHandlers as Map<MediaStreamTrack, () => void> | undefined;
            if (trackEndedHandlers) {
              trackEndedHandlers.forEach((handler, track) => {
                track.removeEventListener('ended', handler);
              });
              (recorder as any)._trackEndedHandlers = null;
            }
            
            // 🔍 DEBUG: Remove visibility and focus listeners
            const visibilityHandler = (recorder as any)?._visibilityHandler;
            const focusHandler = (recorder as any)?._focusHandler;
            if (visibilityHandler) {
              document.removeEventListener('visibilitychange', visibilityHandler);
            }
            if (focusHandler) {
              window.removeEventListener('focus', focusHandler);
              window.removeEventListener('blur', focusHandler);
            }
            
            // 🔍 DEBUG: Clear state monitor
            const stateMonitor = (recorder as any)?._stateMonitorInterval;
            if (stateMonitor) {
              clearInterval(stateMonitor);
            }
            
            // 🔍 DEBUG: Restore original stop methods
            const originalStopMethods = (recorder as any)?._originalStopMethods as Map<MediaStreamTrack, () => void> | undefined;
            if (originalStopMethods) {
              combinedStream.getTracks().forEach(track => {
                const originalStop = originalStopMethods.get(track);
                if (originalStop) {
                  track.stop = originalStop;
                }
              });
            }
            
            // تمیز کردن
            stopCompositor(combinedStream);
            const _d = (combinedStream as any)._displayStream as MediaStream | undefined;
            const _c = (combinedStream as any)._cameraStream as MediaStream | undefined;
            if (_d) _d.getTracks().forEach((t) => t.stop());
            if (_c) _c.getTracks().forEach((t) => t.stop());
            combinedStream.getTracks().forEach((track) => track.stop());
            if (audioStream) {
              audioStream.getTracks().forEach((track) => track.stop());
            }
    setCameraStream(null);
      setDisplayStream(null);
      streamRef.current = null;
            chunksRef.current = [];
            setIsRecording(false);
            setIsPaused(false);
            setMediaRecorder(null);
            if (durationIntervalRef.current) {
              clearInterval(durationIntervalRef.current);
              durationIntervalRef.current = null;
            }
            return;
          }
        }
        
        // ✅ بررسی minimum recording time در onstop handler
        // این مهم است که اگر recording خیلی سریع متوقف شد، error بدیم
        if (elapsedTime < MIN_RECORDING_TIME) {
          const remainingTime = Math.ceil((MIN_RECORDING_TIME - elapsedTime) / 1000);
          console.error(`[LocalRecorder] ❌ Recording stopped too soon! Elapsed: ${elapsedTime}ms, Minimum: ${MIN_RECORDING_TIME}ms`);
          console.error('[LocalRecorder] Debug info:', {
            recorderState: recorder.state,
            duration,
            chunksRefLength: chunksRef.current.length,
            allChunksEmpty: chunksRef.current.every(c => c.size === 0),
            streamRefExists: !!streamRef.current,
            streamTracks: streamRef.current?.getTracks().map(t => ({ kind: t.kind, readyState: t.readyState })),
            elapsedTime,
            firstChunkReceived: firstChunkReceivedRef.current,
            endedTracksCount: endedTracks.length,
            totalTracksCount: streamTracks.length
          });
          onError?.(`ضبط خیلی کوتاه بود (${Math.round(elapsedTime / 1000)} ثانیه). لطفاً حداقل ${remainingTime} ثانیه دیگر صبر کنید و دوباره تلاش کنید.`);
          
          // Reset stopping flag
          isStoppingRef.current = false;
          firstChunkReceivedRef.current = false;
          recordingStartedRef.current = false; // ✅ Reset recording started flag
          
          // ✅ حذف track ended listeners
          const trackEndedHandlers = (recorder as any)?._trackEndedHandlers as Map<MediaStreamTrack, () => void> | undefined;
          if (trackEndedHandlers) {
            trackEndedHandlers.forEach((handler, track) => {
              track.removeEventListener('ended', handler);
            });
            (recorder as any)._trackEndedHandlers = null;
          }
          
          // 🔍 DEBUG: Remove visibility and focus listeners
          const visibilityHandler = (recorder as any)?._visibilityHandler;
          const focusHandler = (recorder as any)?._focusHandler;
          if (visibilityHandler) {
            document.removeEventListener('visibilitychange', visibilityHandler);
          }
          if (focusHandler) {
            window.removeEventListener('focus', focusHandler);
            window.removeEventListener('blur', focusHandler);
          }
          
          // 🔍 DEBUG: Clear state monitor
          const stateMonitor = (recorder as any)?._stateMonitorInterval;
          if (stateMonitor) {
            clearInterval(stateMonitor);
          }
          
          // 🔍 DEBUG: Restore original stop methods
          const originalStopMethods = (recorder as any)?._originalStopMethods as Map<MediaStreamTrack, () => void> | undefined;
          if (originalStopMethods) {
            combinedStream.getTracks().forEach(track => {
              const originalStop = originalStopMethods.get(track);
              if (originalStop) {
                track.stop = originalStop;
              }
            });
          }
          
          // تمیز کردن
          stopCompositor(combinedStream);
          const _d2 = (combinedStream as any)._displayStream as MediaStream | undefined;
          const _c2 = (combinedStream as any)._cameraStream as MediaStream | undefined;
          if (_d2) _d2.getTracks().forEach((t) => t.stop());
          if (_c2) _c2.getTracks().forEach((t) => t.stop());
          combinedStream.getTracks().forEach((track) => track.stop());
          if (audioStream) {
            audioStream.getTracks().forEach((track) => track.stop());
          }
    setCameraStream(null);
      setDisplayStream(null);
      streamRef.current = null;
          chunksRef.current = [];
          setIsRecording(false);
          setIsPaused(false);
          setMediaRecorder(null);
          if (durationIntervalRef.current) {
            clearInterval(durationIntervalRef.current);
            durationIntervalRef.current = null;
          }
          return;
        }
        
        // توجه: در onstop نمی‌توانیم requestData() صدا بزنیم چون recorder در state 'inactive' است
        // همه chunks باید قبل از stop() در stopRecording دریافت شوند
        // اینجا فقط صبر می‌کنیم تا آخرین ondataavailable events که ممکن است pending باشند fire شوند
        
        console.log('[LocalRecorder] ⚠️ Note: Recorder is already inactive in onstop, cannot request data');
        console.log('[LocalRecorder] Waiting for any pending dataavailable events...');
        
        // صبر برای دریافت آخرین chunks که ممکن است pending باشند
        // این فقط برای chunks هایی است که قبل از stop() درخواست شده‌اند
        await new Promise(resolve => setTimeout(resolve, 500)); // کاهش delay چون نمی‌توانیم request کنیم
        
        // بررسی دوباره chunks بعد از delay
        console.log('[LocalRecorder] Chunks after delay:', {
          count: chunksRef.current.length,
          sizes: chunksRef.current.map(c => c.size),
          totalSize: chunksRef.current.reduce((sum, c) => sum + c.size, 0),
          hasRealData: chunksRef.current.some(c => c.size > 200)
        });
        
        // Reset stopping flag
        isStoppingRef.current = false;
        
        // بررسی وجود chunks
        if (chunksRef.current.length === 0 || chunksRef.current.every(c => c.size === 0)) {
          console.error('[LocalRecorder] ❌ No chunks available! Recording may have been too short.');
          console.error('[LocalRecorder] Debug info:', {
            recorderState: recorder.state,
            duration,
            chunksRefLength: chunksRef.current.length,
            allChunksEmpty: chunksRef.current.every(c => c.size === 0),
            streamRefExists: !!streamRef.current,
            streamTracks: streamRef.current?.getTracks().map(t => ({ kind: t.kind, readyState: t.readyState })),
            elapsedTime,
            firstChunkReceived: firstChunkReceivedRef.current
          });
          onError?.('ضبط ناموفق بود. هیچ داده‌ای دریافت نشد. لطفاً مطمئن شوید که:\n• حداقل 2 ثانیه ضبط کرده‌اید\n• صفحه نمایش و میکروفون دسترسی دارند\n• اینترنت شما متصل است\n\nسپس دوباره تلاش کنید.');
          
          // Reset stopping flag
          isStoppingRef.current = false;
          firstChunkReceivedRef.current = false;
          recordingStartedRef.current = false; // ✅ Reset recording started flag
          
          // تمیز کردن
          stopCompositor(combinedStream);
          const _d2 = (combinedStream as any)._displayStream as MediaStream | undefined;
          const _c2 = (combinedStream as any)._cameraStream as MediaStream | undefined;
          if (_d2) _d2.getTracks().forEach((t) => t.stop());
          if (_c2) _c2.getTracks().forEach((t) => t.stop());
          combinedStream.getTracks().forEach((track) => track.stop());
          if (audioStream) {
            audioStream.getTracks().forEach((track) => track.stop());
          }
    setCameraStream(null);
      setDisplayStream(null);
      streamRef.current = null;
          chunksRef.current = [];
          setIsRecording(false);
          setIsPaused(false);
          setMediaRecorder(null);
          if (durationIntervalRef.current) {
            clearInterval(durationIntervalRef.current);
            durationIntervalRef.current = null;
          }
          return;
        }
        
        // بررسی اینکه آیا حداقل یک chunk با داده واقعی داریم
        // نرم‌تر کردن بررسی: اگر حداقل یک chunk با size > 100 داریم یا totalSize > 200، قبول کنیم
        const hasRealData = chunksRef.current.some(chunk => chunk.size > 100) || totalSize > 200;
        
        if (!hasRealData) {
          console.error('[LocalRecorder] ❌ No real data available! Only headers received.');
          console.error('[LocalRecorder] Chunks:', chunksRef.current.map(c => ({ size: c.size })));
          console.error('[LocalRecorder] Recording duration:', duration, 'seconds');
          console.error('[LocalRecorder] Elapsed time:', Date.now() - recordingStartTimeRef.current, 'ms');
          onError?.('ضبط ناموفق بود. فایل ایجاد شده فقط شامل header است و محتوایی ندارد.\n\nلطفاً:\n• حداقل 3-4 ثانیه ضبط کنید\n• مطمئن شوید صفحه نمایش و میکروفون فعال هستند\n• دوباره تلاش کنید');
          // Reset stopping flag
          isStoppingRef.current = false;
          firstChunkReceivedRef.current = false;
          recordingStartedRef.current = false; // ✅ Reset recording started flag
          // تمیز کردن
          stopCompositor(combinedStream);
          const _d2 = (combinedStream as any)._displayStream as MediaStream | undefined;
          const _c2 = (combinedStream as any)._cameraStream as MediaStream | undefined;
          if (_d2) _d2.getTracks().forEach((t) => t.stop());
          if (_c2) _c2.getTracks().forEach((t) => t.stop());
          combinedStream.getTracks().forEach((track) => track.stop());
          if (audioStream) {
            audioStream.getTracks().forEach((track) => track.stop());
          }
    setCameraStream(null);
      setDisplayStream(null);
      streamRef.current = null;
          chunksRef.current = [];
          setIsRecording(false);
          setIsPaused(false);
          setMediaRecorder(null);
          if (durationIntervalRef.current) {
            clearInterval(durationIntervalRef.current);
            durationIntervalRef.current = null;
          }
          return;
        }
        
        console.log('[LocalRecorder] ✅ Real data confirmed, proceeding with upload...');
        
        // ترکیب chunks
        const blob = new Blob(chunksRef.current, { type: mimeType });
        // محاسبه duration از ref تا از closure قدیمی state استفاده نشود
        const elapsedMs = Date.now() - recordingStartTimeRef.current;
        const finalDuration = Math.max(0, Math.floor(elapsedMs / 1000));
        const finalPausedDuration = pausedDuration;
        const finalTotalSize = chunksRef.current.reduce((sum, c) => sum + c.size, 0);
        
        console.log('[LocalRecorder] Blob created:', {
          size: blob.size,
          type: blob.type,
          duration: finalDuration,
          pausedDuration: finalPausedDuration,
          chunksCount: chunksRef.current.length,
          totalChunksSize: finalTotalSize,
          chunkSizes: chunksRef.current.map(c => c.size),
          hasRealData: chunksRef.current.some(chunk => chunk.size > 100)
        });
        
        // بررسی نهایی قبل از آپلود
        if (blob.size < 200) {
          console.warn('[LocalRecorder] ⚠️ Blob size is very small:', blob.size, 'bytes. This might be only header.');
        }

        // بررسی حجم blob
        if (blob.size === 0) {
          console.error('[LocalRecorder] ❌ Blob size is 0!');
          onError?.('فایل ضبط شده خالی است. لطفاً دوباره تلاش کنید.');
          
          // Reset stopping flag
          isStoppingRef.current = false;
          
          // تمیز کردن
          stopCompositor(combinedStream);
          const _d4 = (combinedStream as any)._displayStream as MediaStream | undefined;
          const _c4 = (combinedStream as any)._cameraStream as MediaStream | undefined;
          if (_d4) _d4.getTracks().forEach((t) => t.stop());
          if (_c4) _c4.getTracks().forEach((t) => t.stop());
          combinedStream.getTracks().forEach((track) => track.stop());
          if (audioStream) {
            audioStream.getTracks().forEach((track) => track.stop());
          }
          streamRef.current = null;
          chunksRef.current = [];
          return;
        }

        // تخمین حجم فایل بر اساس duration و bitrate
        const estimatedSize = Math.round((videoBitsPerSecondRef.current * finalDuration) / 8);
        setEstimatedFileSize(estimatedSize);
        console.log('[LocalRecorder] Estimated file size:', estimatedSize);

        // آپلود فایل
        console.log('[LocalRecorder] Starting upload process...');
        await uploadRecording(blob, finalDuration, finalPausedDuration);
        console.log('[LocalRecorder] Upload process completed');

        // تمیز کردن
        // ✅ حذف track ended listeners
        const trackEndedHandlers = (recorder as any)._trackEndedHandlers as Map<MediaStreamTrack, () => void> | undefined;
        if (trackEndedHandlers) {
          trackEndedHandlers.forEach((handler, track) => {
            track.removeEventListener('ended', handler);
          });
          (recorder as any)._trackEndedHandlers = null;
        }
        
        // 🔍 DEBUG: Remove visibility and focus listeners
        const visibilityHandler = (recorder as any)?._visibilityHandler;
        const focusHandler = (recorder as any)?._focusHandler;
        if (visibilityHandler) {
          document.removeEventListener('visibilitychange', visibilityHandler);
        }
        if (focusHandler) {
          window.removeEventListener('focus', focusHandler);
          window.removeEventListener('blur', focusHandler);
        }
        
        // 🔍 DEBUG: Clear state monitor
        const stateMonitor = (recorder as any)?._stateMonitorInterval;
        if (stateMonitor) {
          clearInterval(stateMonitor);
        }
        
        // 🔍 DEBUG: Restore original stop methods
        const originalStopMethods = (recorder as any)?._originalStopMethods as Map<MediaStreamTrack, () => void> | undefined;
        if (originalStopMethods) {
          combinedStream.getTracks().forEach(track => {
            const originalStop = originalStopMethods.get(track);
            if (originalStop) {
              track.stop = originalStop;
            }
          });
        }
        
        console.log('[LocalRecorder] 🔍 DEBUG: Stopping all tracks in cleanup...');
        stopCompositor(combinedStream);
        const _d5 = (combinedStream as any)._displayStream as MediaStream | undefined;
        const _c5 = (combinedStream as any)._cameraStream as MediaStream | undefined;
        if (_d5) _d5.getTracks().forEach((t) => t.stop());
        if (_c5) _c5.getTracks().forEach((t) => t.stop());
        combinedStream.getTracks().forEach((track) => {
          console.log('[LocalRecorder] 🔍 DEBUG: Stopping track:', {
            id: track.id,
            kind: track.kind,
            readyState: track.readyState
          });
          track.stop();
        });
        if (audioStream) {
          audioStream.getTracks().forEach((track) => {
            console.log('[LocalRecorder] 🔍 DEBUG: Stopping audio track:', {
              id: track.id,
              kind: track.kind,
              readyState: track.readyState
            });
            track.stop();
          });
        }
    setCameraStream(null);
      setDisplayStream(null);
      streamRef.current = null;
        chunksRef.current = [];
        firstChunkReceivedRef.current = false;
        recordingStartedRef.current = false; // ✅ Reset recording started flag
        console.log('[LocalRecorder] 🔍 DEBUG: Cleanup completed');
      };

      recorder.onerror = (event: any) => {
        const elapsed = Date.now() - recordingStartTimeRef.current;
        console.error('[LocalRecorder] 🔍 DEBUG: ❌ MediaRecorder error event fired!', {
          error: event.error,
          errorName: event.error?.name,
          errorMessage: event.error?.message,
          errorStack: event.error?.stack,
          elapsedTime: elapsed,
          elapsedTimeSeconds: Math.round(elapsed / 1000),
          recorderState: recorder.state,
          streamRefExists: !!streamRef.current,
          streamActive: streamRef.current?.active,
          tracksState: streamRef.current?.getTracks().map(t => ({
            id: t.id,
            kind: t.kind,
            readyState: t.readyState
          })),
          recordingStarted: recordingStartedRef.current,
          isStopping: isStoppingRef.current
        });
        
        const errorMessage = event.error?.message || 'خطای ناشناخته در ضبط';
        onError?.(`خطا در ضبط: ${errorMessage}\n\nلطفاً صفحه را رفرش کنید و دوباره تلاش کنید.`);
        firstChunkReceivedRef.current = false;
        recordingStartedRef.current = false; // ✅ Reset recording started flag
        stopRecording();
      };
      
      // 🔍 DEBUG: Monitor MediaRecorder state changes
      let lastRecorderState = recorder.state;
      const monitorRecorderState = setInterval(() => {
        if (recorder.state !== lastRecorderState) {
          const elapsed = Date.now() - recordingStartTimeRef.current;
          console.warn('[LocalRecorder] 🔍 DEBUG: ⚠️ MediaRecorder state changed!', {
            previousState: lastRecorderState,
            newState: recorder.state,
            elapsedTime: elapsed,
            elapsedTimeSeconds: Math.round(elapsed / 1000),
            streamRefExists: !!streamRef.current,
            streamActive: streamRef.current?.active,
            tracksState: streamRef.current?.getTracks().map(t => ({
              id: t.id,
              kind: t.kind,
              readyState: t.readyState
            }))
          });
          lastRecorderState = recorder.state;
        }
      }, 100);
      (recorder as any)._stateMonitorInterval = monitorRecorderState;

      // ✅ CRITICAL: Set starting flag BEFORE setMediaRecorder to prevent cleanup race condition
      // This ensures cleanup effect knows we're starting recording even if state hasn't updated yet
      isStartingRecordingRef.current = true;
      console.log('[LocalRecorder] 🔍 DEBUG: ⚠️ Setting isStartingRecordingRef = true BEFORE setMediaRecorder');
      
      // ✅ ثبت زمان شروع recording قبل از start() برای اطمینان از مقداردهی صحیح
      recordingStartTimeRef.current = Date.now();
      firstChunkReceivedRef.current = false;
      recordingStartedRef.current = false; // Reset flag
      
      console.log('[LocalRecorder] 🔍 DEBUG: About to call setMediaRecorder(recorder)...', {
        isStartingRecording: isStartingRecordingRef.current,
        recordingStarted: recordingStartedRef.current,
        recordingStartTime: recordingStartTimeRef.current,
        timestamp: Date.now()
      });
      
      setMediaRecorder(recorder);
      
      console.log('[LocalRecorder] 🔍 DEBUG: setMediaRecorder(recorder) called (this may trigger cleanup effect)', {
        isStartingRecording: isStartingRecordingRef.current,
        recordingStarted: recordingStartedRef.current,
        mediaRecorderState: recorder.state,
        timestamp: Date.now(),
        note: 'Cleanup should check isStartingRecordingRef and skip if true'
      });
      
      console.log('[LocalRecorder] 🔍 DEBUG: Final check BEFORE MediaRecorder.start()...');
      console.log('[LocalRecorder] 🔍 DEBUG: Recording start time set to:', recordingStartTimeRef.current);
      
      // ✅ بررسی نهایی قبل از start() که track ها active هستند
      const tracksBeforeStart = combinedStream.getTracks();
      console.log('[LocalRecorder] 🔍 DEBUG: Tracks BEFORE start():', tracksBeforeStart.map(t => ({
        id: t.id,
        kind: t.kind,
        readyState: t.readyState,
        enabled: t.enabled,
        muted: t.muted,
        label: t.label
      })));
      
      const inactiveTracks = tracksBeforeStart.filter(t => t.readyState !== 'live');
      if (inactiveTracks.length > 0) {
        console.error('[LocalRecorder] 🔍 DEBUG: ❌ Some tracks are not live before start:', inactiveTracks.map(t => ({
          id: t.id,
          kind: t.kind,
          readyState: t.readyState,
          enabled: t.enabled,
          muted: t.muted,
          label: t.label
        })));
        throw new Error('Some tracks are not active. Please check your screen share and microphone permissions.');
      }
      
      console.log('[LocalRecorder] 🔍 DEBUG: ✅ All tracks are live before start()');
      
      // ✅ اضافه کردن listener برای track ended events قبل از start()
      // این listener ها باید قبل از start() اضافه بشن تا بتونیم track ended شدن رو تشخیص بدیم
      const trackEndedHandlers: Map<MediaStreamTrack, () => void> = new Map();
      combinedStream.getTracks().forEach(track => {
        // ✅ بررسی دوباره که track live است قبل از اضافه کردن listener
        if (track.readyState !== 'live') {
          console.warn(`[LocalRecorder] ⚠️ Track ${track.kind} is not live before adding listener:`, track.readyState);
          return;
        }
        
        const handler = () => {
          const elapsedTime = Date.now() - recordingStartTimeRef.current;
          const trackEndedTime = Date.now();
          
          console.error(`[LocalRecorder] 🔍 DEBUG: ❌ Track ended event fired!`, {
            trackKind: track.kind,
            trackId: track.id,
            trackLabel: track.label,
            readyState: track.readyState,
            enabled: track.enabled,
            muted: track.muted,
            elapsedTime: elapsedTime,
            elapsedTimeSeconds: Math.round(elapsedTime / 1000),
            trackEndedTime: trackEndedTime,
            recorderState: recorder.state,
            recordingStarted: recordingStartedRef.current,
            isStopping: isStoppingRef.current,
            streamRefExists: !!streamRef.current,
            streamActive: streamRef.current?.active,
            allTracksState: streamRef.current?.getTracks().map(t => ({
              id: t.id,
              kind: t.kind,
              readyState: t.readyState
            })),
            stackTrace: new Error().stack
          });
          
          // بررسی وضعیت همه track ها در زمان ended شدن این track
          if (streamRef.current) {
            const allTracks = streamRef.current.getTracks();
            const endedCount = allTracks.filter(t => t.readyState === 'ended').length;
            const liveCount = allTracks.filter(t => t.readyState === 'live').length;
            console.error(`[LocalRecorder] 🔍 DEBUG: Track state when ${track.kind} ended:`, {
              totalTracks: allTracks.length,
              endedTracks: endedCount,
              liveTracks: liveCount,
              allTracks: allTracks.map(t => ({
                id: t.id,
                kind: t.kind,
                readyState: t.readyState
              }))
            });
          }
          
          // اگر track خیلی زود ended شد، error بدیم
          if (elapsedTime < MIN_RECORDING_TIME) {
            const remainingTime = Math.ceil((MIN_RECORDING_TIME - elapsedTime) / 1000);
            console.error(`[LocalRecorder] 🔍 DEBUG: ❌ Track ended too soon! Elapsed: ${elapsedTime}ms, Minimum: ${MIN_RECORDING_TIME}ms`);
            onError?.(`Track ${track.kind} متوقف شد. لطفاً حداقل ${remainingTime} ثانیه دیگر صبر کنید و دوباره تلاش کنید.`);
          }
        };
        
        track.addEventListener('ended', handler);
        trackEndedHandlers.set(track, handler);
        console.log(`[LocalRecorder] ✅ Added ended listener for ${track.kind} track (id: ${track.id})`);
      });
      
      // ذخیره handlers برای cleanup بعدی
      (recorder as any)._trackEndedHandlers = trackEndedHandlers;
      
      // ✅ استفاده از start() بدون timeslice یا با timeslice بزرگتر
      // این باعث می‌شود MediaRecorder خودش تصمیم بگیرد چه زمانی chunk بده
      // و از متوقف شدن زودهنگام track ها جلوگیری می‌کند
      console.log('[LocalRecorder] 🔍 DEBUG: 🎬 About to call MediaRecorder.start()...');
      console.log('[LocalRecorder] 🔍 DEBUG: Stream state right before start():', {
        streamActive: combinedStream.active,
        tracksCount: combinedStream.getTracks().length,
        tracks: combinedStream.getTracks().map(t => ({
          id: t.id,
          kind: t.kind,
          readyState: t.readyState,
          enabled: t.enabled,
          muted: t.muted
        }))
      });
      console.log('[LocalRecorder] 🔍 DEBUG: State before start():', {
        isStartingRecording: isStartingRecordingRef.current,
        recordingStarted: recordingStartedRef.current,
        isRecording: isRecording,
        mediaRecorderState: recorder.state,
        recordingStartTime: recordingStartTimeRef.current,
        timestamp: Date.now()
      });
      
      try {
        const startCallTime = Date.now();
        console.log('[LocalRecorder] 🔍 DEBUG: ⏱️ Calling recorder.start() at:', startCallTime, {
          timeSinceRecordingStartTime: recordingStartTimeRef.current > 0 ? startCallTime - recordingStartTimeRef.current : 0,
          isStartingRecording: isStartingRecordingRef.current,
          recordingStarted: recordingStartedRef.current
        });
        
        // ✅ استفاده از start(timeslice) برای دریافت دوره‌ای chunkها و کاهش خطای «شروع ضبط»
        recorder.start(1000); // هر ۱ ثانیه ondataavailable
        
        const afterStartTime = Date.now();
        const startCallDuration = afterStartTime - startCallTime;
        console.log('[LocalRecorder] 🔍 DEBUG: ✅ recorder.start() completed in:', startCallDuration, 'ms');
        console.log('[LocalRecorder] 🔍 DEBUG: MediaRecorder state after start():', recorder.state);
        console.log('[LocalRecorder] 🔍 DEBUG: State after start():', {
          isStartingRecording: isStartingRecordingRef.current,
          recordingStarted: recordingStartedRef.current,
          isRecording: isRecording,
          mediaRecorderState: recorder.state,
          timestamp: afterStartTime,
          elapsedSinceStartCall: startCallDuration
        });
        
        // ✅ بررسی بعد از start() که recorder واقعاً recording است
        if (recorder.state !== 'recording') {
          console.error('[LocalRecorder] 🔍 DEBUG: ❌ MediaRecorder state is not recording after start:', recorder.state);
          throw new Error(`Failed to start recording. MediaRecorder state: ${recorder.state}`);
        }
        
        // ✅ بررسی فوری track ها بعد از start() (بدون delay) - SYNCHRONOUS CHECK
        const tracksImmediatelyAfterStart = combinedStream.getTracks();
        const endedTracksImmediately = tracksImmediatelyAfterStart.filter(t => t.readyState === 'ended');
        console.log('[LocalRecorder] 🔍 DEBUG: Track check IMMEDIATELY after start() (synchronous):', {
          totalTracks: tracksImmediatelyAfterStart.length,
          endedTracks: endedTracksImmediately.length,
          liveTracks: tracksImmediatelyAfterStart.filter(t => t.readyState === 'live').length,
          tracks: tracksImmediatelyAfterStart.map(t => ({
            id: t.id,
            kind: t.kind,
            readyState: t.readyState,
            enabled: t.enabled,
            muted: t.muted,
            label: t.label
          }))
        });
        
        if (endedTracksImmediately.length > 0) {
          console.error('[LocalRecorder] 🔍 DEBUG: ❌ Some tracks ended IMMEDIATELY after start (synchronous, no delay):', endedTracksImmediately.map(t => ({
            id: t.id,
            kind: t.kind,
            readyState: t.readyState,
            enabled: t.enabled,
            muted: t.muted,
            label: t.label
          })));
        } else {
          console.log('[LocalRecorder] 🔍 DEBUG: ✅ All tracks are still live immediately after start() (synchronous check)');
        }
        
        // ✅ بررسی track ها در چند نقطه زمانی مختلف
        // Check at 10ms
        setTimeout(() => {
          const tracksAt10ms = combinedStream.getTracks();
          const endedAt10ms = tracksAt10ms.filter(t => t.readyState === 'ended');
          const elapsed = Date.now() - recordingStartTimeRef.current;
          console.log('[LocalRecorder] 🔍 DEBUG: Track check at 10ms after start():', {
            elapsedTime: elapsed,
            totalTracks: tracksAt10ms.length,
            endedTracks: endedAt10ms.length,
            liveTracks: tracksAt10ms.filter(t => t.readyState === 'live').length,
            tracks: tracksAt10ms.map(t => ({
              id: t.id,
              kind: t.kind,
              readyState: t.readyState,
              enabled: t.enabled,
              muted: t.muted
            }))
          });
        }, 10);
        
        // Check at 50ms
        setTimeout(() => {
          const tracksAt50ms = combinedStream.getTracks();
          const endedAt50ms = tracksAt50ms.filter(t => t.readyState === 'ended');
          const elapsed = Date.now() - recordingStartTimeRef.current;
          console.log('[LocalRecorder] 🔍 DEBUG: Track check at 50ms after start():', {
            elapsedTime: elapsed,
            totalTracks: tracksAt50ms.length,
            endedTracks: endedAt50ms.length,
            liveTracks: tracksAt50ms.filter(t => t.readyState === 'live').length,
            tracks: tracksAt50ms.map(t => ({
              id: t.id,
              kind: t.kind,
              readyState: t.readyState,
              enabled: t.enabled,
              muted: t.muted
            }))
          });
        }, 50);
        
        // ✅ بررسی track ها بعد از start() که ended نشده‌اند
        // استفاده از setTimeout برای بررسی بعد از یک delay کوچک
        setTimeout(() => {
          const tracksAfterStart = combinedStream.getTracks();
          const endedTracksAfterStart = tracksAfterStart.filter(t => t.readyState === 'ended');
          const elapsed = Date.now() - recordingStartTimeRef.current;
          
          console.log('[LocalRecorder] 🔍 DEBUG: Track check at 100ms after start():', {
            elapsedTime: elapsed,
            totalTracks: tracksAfterStart.length,
            endedTracks: endedTracksAfterStart.length,
            liveTracks: tracksAfterStart.filter(t => t.readyState === 'live').length,
            tracks: tracksAfterStart.map(t => ({
              id: t.id,
              kind: t.kind,
              readyState: t.readyState,
              enabled: t.enabled,
              muted: t.muted,
              label: t.label
            }))
          });
          
          if (endedTracksAfterStart.length > 0) {
            console.error('[LocalRecorder] 🔍 DEBUG: ❌ Some tracks ended after 100ms:', endedTracksAfterStart.map(t => ({
              id: t.id,
              kind: t.kind,
              readyState: t.readyState,
              enabled: t.enabled,
              muted: t.muted,
              label: t.label
            })));
            
            // ✅ اگر همه track ها ended شده‌اند، این یک مشکل جدی است
            if (endedTracksAfterStart.length === tracksAfterStart.length) {
              console.error('[LocalRecorder] 🔍 DEBUG: ❌ ALL tracks ended after 100ms! This is a critical issue.');
              console.error('[LocalRecorder] 🔍 DEBUG: Full diagnostic info:', {
                elapsedTime: elapsed,
                recorderState: recorder.state,
                streamActive: combinedStream.active,
                displayStreamActive: displayStream.active,
                audioStreamActive: audioStream?.active,
                allTracks: tracksAfterStart.map(t => ({
                  id: t.id,
                  kind: t.kind,
                  readyState: t.readyState,
                  enabled: t.enabled,
                  muted: t.muted,
                  label: t.label
                }))
              });
              
              if (elapsed < MIN_RECORDING_TIME) {
                onError?.(`همه track ها بلافاصله بعد از شروع recording متوقف شدند. لطفاً:\n• صفحه را رفرش کنید\n• مطمئن شوید که صفحه نمایش و میکروفون دسترسی دارند\n• دوباره تلاش کنید`);
              }
            }
          } else {
            console.log('[LocalRecorder] 🔍 DEBUG: ✅ All tracks are still live after 100ms');
          }
        }, 100); // بررسی بعد از 100ms
        
        // Check at 200ms for additional diagnostics
        setTimeout(() => {
          const tracksAt200ms = combinedStream.getTracks();
          const endedAt200ms = tracksAt200ms.filter(t => t.readyState === 'ended');
          const elapsed = Date.now() - recordingStartTimeRef.current;
          console.log('[LocalRecorder] 🔍 DEBUG: Track check at 200ms after start():', {
            elapsedTime: elapsed,
            totalTracks: tracksAt200ms.length,
            endedTracks: endedAt200ms.length,
            liveTracks: tracksAt200ms.filter(t => t.readyState === 'live').length,
            recorderState: recorder.state
          });
        }, 200);
        
        // ✅ علامت‌گذاری که recording شروع شده (بعد از start() موفق)
        recordingStartedRef.current = true;
        
        // ✅ Reset starting flag now that recording has actually started
        // This allows cleanup to work normally if component unmounts after recording starts
        isStartingRecordingRef.current = false;
        console.log('[LocalRecorder] 🔍 DEBUG: ✅ Recording started successfully, resetting isStartingRecordingRef = false', {
          recordingStarted: recordingStartedRef.current,
          isStartingRecording: isStartingRecordingRef.current,
          mediaRecorderState: recorder.state,
          timestamp: Date.now()
        });
      } catch (error: any) {
        console.error('[LocalRecorder] ❌ Error starting MediaRecorder:', error);
        recordingStartedRef.current = false;
        isStartingRecordingRef.current = false; // ✅ Reset starting flag on error
        throw error;
      }
      
      console.log('[LocalRecorder] 🔍 DEBUG: About to call setIsRecording(true)...', {
        currentIsRecording: isRecording,
        recordingStarted: recordingStartedRef.current,
        mediaRecorderState: recorder.state,
        timestamp: Date.now()
      });
      
      setIsRecording(true);
      
      console.log('[LocalRecorder] 🔍 DEBUG: setIsRecording(true) called (state update is async)', {
        recordingStarted: recordingStartedRef.current,
        mediaRecorderState: recorder.state,
        timestamp: Date.now(),
        note: 'State update will be applied in next render'
      });
      
      // بلافاصله بعد از start() یک requestData() صدا بزنیم تا اولین chunk را بگیریم
      // این برای recording های کوتاه بسیار مهم است
      setTimeout(() => {
        if (recorder.state === 'recording') {
          try {
            recorder.requestData();
            console.log('[LocalRecorder] Immediate data request (50ms after start)');
          } catch (error) {
            console.warn('[LocalRecorder] Could not request immediate data:', error);
          }
        }
      }, 50);
      
      // ✅ Wait for first chunk before considering recording ready
      // این مهم است که قبل از اینکه recording شروع بشه، حداقل یک chunk دریافت شده باشه
      console.log('[LocalRecorder] Waiting for first chunk...');
      const waitForFirstChunk = new Promise<void>((resolve) => {
        let attempts = 0;
        const maxAttempts = 100; // 10 seconds max wait (100 * 100ms)
        
        const checkInterval = setInterval(() => {
          attempts++;
          
          // اگر اولین chunk با داده واقعی دریافت شد (نرم‌تر: > 100)
          if (firstChunkReceivedRef.current || chunksRef.current.some(c => c.size > 100)) {
            firstChunkReceivedRef.current = true;
            console.log('[LocalRecorder] ✅ First chunk received! Recording is ready.');
            clearInterval(checkInterval);
            resolve();
            return;
          }
          
          // درخواست chunk در ۳ ثانیه اول هر ۱۰۰ms برای دریافت سریع‌تر اولین chunk
          if (attempts <= 30 && recorder.state === 'recording') {
            try {
              recorder.requestData();
              console.log(`[LocalRecorder] Requesting chunk (attempt ${attempts})`);
            } catch (error) {
              console.warn('[LocalRecorder] Could not request chunk:', error);
            }
          }
          
          // Timeout بعد از maxAttempts - اما فقط warning می‌دهیم، resolve نمی‌کنیم
          // چون می‌خواهیم مطمئن بشیم که chunk دریافت شده
          if (attempts >= maxAttempts) {
            console.warn('[LocalRecorder] ⚠️ Timeout waiting for first chunk after', maxAttempts * 100, 'ms');
            console.warn('[LocalRecorder] Chunks so far:', chunksRef.current.length, 'sizes:', chunksRef.current.map(c => c.size));
            // اگر هنوز chunk نداریم، resolve می‌کنیم اما warning می‌دهیم
            // این برای جلوگیری از blocking کردن recording است
            clearInterval(checkInterval);
            resolve();
          }
        }, 100);
      });
      
      // ✅ صبر برای اولین chunk (await می‌کنیم تا مطمئن بشیم chunk دریافت شده)
      // اما non-blocking می‌کنیم تا recording شروع بشه
      waitForFirstChunk.then(() => {
        console.log('[LocalRecorder] First chunk check completed');
      }).catch((error) => {
        console.error('[LocalRecorder] Error waiting for first chunk:', error);
      });
      
      // درخواست چند chunk برای اطمینان از جمع شدن داده واقعی
      // درخواست chunk اول بعد از 200ms
      setTimeout(() => {
        if (recorder.state === 'recording') {
          try {
            recorder.requestData();
            console.log('[LocalRecorder] First chunk requested (200ms)');
          } catch (error) {
            console.warn('[LocalRecorder] Could not request first chunk:', error);
          }
        }
      }, 200);
      
      // درخواست chunk دوم بعد از 400ms
      setTimeout(() => {
        if (recorder.state === 'recording') {
          try {
            recorder.requestData();
            console.log('[LocalRecorder] Second chunk requested (400ms)');
          } catch (error) {
            console.warn('[LocalRecorder] Could not request second chunk:', error);
          }
        }
      }, 400);
      
      // درخواست chunk سوم بعد از 600ms
      setTimeout(() => {
        if (recorder.state === 'recording') {
          try {
            recorder.requestData();
            console.log('[LocalRecorder] Third chunk requested (600ms)');
          } catch (error) {
            console.warn('[LocalRecorder] Could not request third chunk:', error);
          }
        }
      }, 600);
      setIsPaused(false);
      startTimeRef.current = Date.now();
      pausedTimeRef.current = 0;
      setDuration(0);
      setPausedDuration(0);

      // شروع تایمر
      if (durationIntervalRef.current) {
        clearInterval(durationIntervalRef.current);
      }
      durationIntervalRef.current = setInterval(() => {
        setDuration((prev) => {
          if (!isPaused) {
            const elapsed = Math.floor((Date.now() - startTimeRef.current - pausedTimeRef.current) / 1000);
            return Math.max(elapsed, prev);
          }
          return prev;
        });
        
        // 🔍 DEBUG: Periodic track state monitoring during recording
        if (streamRef.current && recordingStartedRef.current && mediaRecorder) {
          const allTracks = streamRef.current.getTracks();
          const endedTracks = allTracks.filter(t => t.readyState === 'ended');
          const liveTracks = allTracks.filter(t => t.readyState === 'live');
          const elapsed = Date.now() - recordingStartTimeRef.current;
          const elapsedSeconds = Math.round(elapsed / 1000);
          
          // Check for critical issues
          const recorderState = mediaRecorder.state;
          const streamActive = streamRef.current.active;
          const chunksCount = chunksRef.current.length;
          const totalChunksSize = chunksRef.current.reduce((sum, c) => sum + c.size, 0);
          
          if (endedTracks.length > 0) {
            console.error(`[LocalRecorder] 🔍 DEBUG: ❌❌❌ CRITICAL - Tracks ended during recording!`, {
              elapsedTime: elapsed,
              elapsedTimeSeconds: elapsedSeconds,
              totalTracks: allTracks.length,
              endedTracks: endedTracks.length,
              liveTracks: liveTracks.length,
              endedTracksDetails: endedTracks.map(t => ({
                id: t.id,
                kind: t.kind,
                readyState: t.readyState,
                enabled: t.enabled,
                muted: t.muted,
                label: t.label
              })),
              liveTracksDetails: liveTracks.map(t => ({
                id: t.id,
                kind: t.kind,
                readyState: t.readyState,
                enabled: t.enabled,
                muted: t.muted,
                label: t.label
              })),
              recorderState: recorderState,
              streamActive: streamActive,
              chunksCount: chunksCount,
              totalChunksSize: totalChunksSize,
              isStopping: isStoppingRef.current,
              documentHidden: document.hidden,
              documentVisibilityState: document.visibilityState,
              windowHasFocus: document.hasFocus()
            });
          } else {
            // Log every 10 seconds with detailed health check
            if (elapsed % 10000 < 1000) {
              console.log(`[LocalRecorder] 🔍 DEBUG: ✅ Health check at ${elapsedSeconds}s:`, {
                totalTracks: allTracks.length,
                liveTracks: liveTracks.length,
                recorderState: recorderState,
                streamActive: streamActive,
                chunksCount: chunksCount,
                totalChunksSize: totalChunksSize,
                isPaused: isPaused,
                isStopping: isStoppingRef.current,
                documentHidden: document.hidden,
                documentVisibilityState: document.visibilityState,
                windowHasFocus: document.hasFocus(),
                allTracks: allTracks.map(t => ({
                  id: t.id,
                  kind: t.kind,
                  readyState: t.readyState,
                  enabled: t.enabled,
                  muted: t.muted
                }))
              });
            }
            
            // Log every 60 seconds with summary
            if (elapsed % 60000 < 1000) {
              console.log(`[LocalRecorder] 🔍 DEBUG: 📊 Recording summary at ${Math.floor(elapsedSeconds / 60)}m ${elapsedSeconds % 60}s:`, {
                duration: elapsedSeconds,
                chunksCount: chunksCount,
                totalChunksSize: totalChunksSize,
                estimatedFileSizeMB: Math.round(totalChunksSize / (1024 * 1024) * 100) / 100,
                recorderState: recorderState,
                streamActive: streamActive,
                allTracksLive: liveTracks.length === allTracks.length
              });
            }
          }
          
          // Check for MediaRecorder state issues
          if (recorderState !== 'recording' && recorderState !== 'paused' && !isStoppingRef.current) {
            console.error(`[LocalRecorder] 🔍 DEBUG: ❌ MediaRecorder in unexpected state during recording!`, {
              recorderState: recorderState,
              elapsedTime: elapsed,
              elapsedTimeSeconds: elapsedSeconds,
              isRecording: isRecording,
              isPaused: isPaused,
              isStopping: isStoppingRef.current
            });
          }
          
          // Check for stream issues
          if (!streamActive && !isStoppingRef.current) {
            console.error(`[LocalRecorder] 🔍 DEBUG: ❌ Stream is not active during recording!`, {
              streamActive: streamActive,
              elapsedTime: elapsed,
              elapsedTimeSeconds: elapsedSeconds,
              tracksState: allTracks.map(t => ({
                id: t.id,
                kind: t.kind,
                readyState: t.readyState
              }))
            });
          }
        }
      }, 1000);

      // 🔍 DEBUG: Add visibility and focus change listeners to detect external factors
      const handleVisibilityChange = () => {
        const elapsed = Date.now() - recordingStartTimeRef.current;
        const elapsedSeconds = Math.round(elapsed / 1000);
        const isHidden = document.hidden;
        const visibilityState = document.visibilityState;
        
        console.error('[LocalRecorder] 🔍 DEBUG: ⚠️⚠️⚠️ Page visibility changed!', {
          hidden: isHidden,
          visibilityState: visibilityState,
          elapsedTime: elapsed,
          elapsedTimeSeconds: elapsedSeconds,
          streamRefExists: !!streamRef.current,
          streamActive: streamRef.current?.active,
          tracksState: streamRef.current?.getTracks().map(t => ({
            id: t.id,
            kind: t.kind,
            readyState: t.readyState,
            enabled: t.enabled,
            muted: t.muted
          })),
          recorderState: recorder.state,
          isRecording: isRecording,
          recordingStarted: recordingStartedRef.current,
          isStopping: isStoppingRef.current,
          chunksCount: chunksRef.current.length,
          totalChunksSize: chunksRef.current.reduce((sum, c) => sum + c.size, 0),
          stackTrace: new Error().stack
        });
        
        // Check if visibility change might have affected tracks
        if (isHidden && streamRef.current) {
          const endedTracks = streamRef.current.getTracks().filter(t => t.readyState === 'ended');
          if (endedTracks.length > 0) {
            console.error('[LocalRecorder] 🔍 DEBUG: ❌❌❌ Tracks ended after visibility change!', {
              endedTracks: endedTracks.map(t => ({
                id: t.id,
                kind: t.kind,
                readyState: t.readyState
              }))
            });
          }
        }
      };
      
      const handleFocusChange = () => {
        const elapsed = Date.now() - recordingStartTimeRef.current;
        const elapsedSeconds = Math.round(elapsed / 1000);
        const hasFocus = document.hasFocus();
        
        console.warn('[LocalRecorder] 🔍 DEBUG: ⚠️ Window focus changed!', {
          hasFocus: hasFocus,
          elapsedTime: elapsed,
          elapsedTimeSeconds: elapsedSeconds,
          streamRefExists: !!streamRef.current,
          streamActive: streamRef.current?.active,
          tracksState: streamRef.current?.getTracks().map(t => ({
            id: t.id,
            kind: t.kind,
            readyState: t.readyState,
            enabled: t.enabled,
            muted: t.muted
          })),
          recorderState: recorder.state,
          isRecording: isRecording,
          recordingStarted: recordingStartedRef.current,
          isStopping: isStoppingRef.current
        });
        
        // Check if focus change might have affected tracks
        if (!hasFocus && streamRef.current) {
          const endedTracks = streamRef.current.getTracks().filter(t => t.readyState === 'ended');
          if (endedTracks.length > 0) {
            console.error('[LocalRecorder] 🔍 DEBUG: ❌ Tracks ended after focus loss!', {
              endedTracks: endedTracks.map(t => ({
                id: t.id,
                kind: t.kind,
                readyState: t.readyState
              }))
            });
          }
        }
      };
      
      document.addEventListener('visibilitychange', handleVisibilityChange);
      window.addEventListener('focus', handleFocusChange);
      window.addEventListener('blur', handleFocusChange);
      
      // Store handlers for cleanup
      (recorder as any)._visibilityHandler = handleVisibilityChange;
      (recorder as any)._focusHandler = handleFocusChange;
      
      // 🔍 DEBUG: Wrap track.stop() to log when tracks are stopped
      const originalStopMethods = new Map<MediaStreamTrack, () => void>();
      combinedStream.getTracks().forEach(track => {
        const originalStop = track.stop.bind(track);
        originalStopMethods.set(track, originalStop);
        
        track.stop = function() {
          const elapsed = Date.now() - recordingStartTimeRef.current;
          console.error('[LocalRecorder] 🔍 DEBUG: ⚠️⚠️⚠️ track.stop() was called!', {
            trackId: track.id,
            trackKind: track.kind,
            trackLabel: track.label,
            readyState: track.readyState,
            elapsedTime: elapsed,
            elapsedTimeSeconds: Math.round(elapsed / 1000),
            recordingStarted: recordingStartedRef.current,
            isStopping: isStoppingRef.current,
            recorderState: recorder.state,
            stackTrace: new Error().stack
          });
          return originalStop();
        };
      });
      (recorder as any)._originalStopMethods = originalStopMethods;

      // متوقف کردن ضبط وقتی کاربر screen share را قطع کند
      const videoTrackForHandler = displayStream.getVideoTracks()[0];
      if (videoTrackForHandler) {
        // ✅ بررسی دوباره که track ended نشده باشد
        if (videoTrackForHandler.readyState === 'ended') {
          console.error('[LocalRecorder] ❌ Video track ended before adding event listener!');
          throw new Error('Screen share track has already ended. Please start screen sharing again.');
        }

        const handleTrackEnded = () => {
          const trackEndedTime = Date.now();
          const elapsedTime = Date.now() - recordingStartTimeRef.current;
          
          console.log('[LocalRecorder] 🔍 DEBUG: Screen share track ended event fired!');
          console.log('[LocalRecorder] 🔍 DEBUG: Track ended - Full diagnostic:', {
            trackEndedTime: trackEndedTime,
            elapsedTime: elapsedTime,
            elapsedTimeSeconds: Math.round(elapsedTime / 1000),
            recorderState: recorder?.state,
            recordingStarted: recordingStartedRef.current,
            isStopping: isStoppingRef.current,
            streamRefExists: !!streamRef.current,
            streamActive: streamRef.current?.active,
            allTracksState: streamRef.current?.getTracks().map(t => ({
              id: t.id,
              kind: t.kind,
              readyState: t.readyState,
              enabled: t.enabled,
              muted: t.muted
            })),
            videoTrackState: videoTrackForHandler.readyState,
            videoTrackEnabled: videoTrackForHandler.enabled,
            videoTrackMuted: videoTrackForHandler.muted,
            stackTrace: new Error().stack
          });
          
          // ✅ اضافه کردن بررسی minimum recording time
          // این مهم است که اگر track خیلی زود ended شد، recording را متوقف نکنیم
          if (elapsedTime < MIN_RECORDING_TIME) {
            const remainingTime = Math.ceil((MIN_RECORDING_TIME - elapsedTime) / 1000);
            console.warn(`[LocalRecorder] ⚠️ Track ended too soon! Elapsed: ${elapsedTime}ms, Minimum: ${MIN_RECORDING_TIME}ms`);
            console.warn(`[LocalRecorder] ⚠️ Not stopping recording yet. Please wait ${remainingTime} more seconds.`);
            // به جای stop، فقط warning می‌دهیم و recording را ادامه می‌دهیم
            // یا می‌توانیم یک پیام خطا به کاربر نشان دهیم
            onError?.(`اشتراک صفحه نمایش قطع شد. برای ذخیره ضبط، لطفاً حداقل ${remainingTime} ثانیه دیگر صبر کنید.`);
            return; // ✅ return می‌کنیم تا recording متوقف نشود
          }
          
          // بررسی کنیم که آیا recording هنوز فعال است
          // استفاده از recorder که در scope فعلی است
          if (recorder && (recorder.state === 'recording' || recorder.state === 'paused') && !isStoppingRef.current) {
            console.log('[LocalRecorder] MediaRecorder is active, calling stopRecording...');
            // استفاده از setTimeout برای جلوگیری از race condition
            setTimeout(() => {
              // بررسی دوباره state و flag
              if (recorder.state === 'recording' || recorder.state === 'paused') {
                if (!isStoppingRef.current) {
                  stopRecording();
                } else {
                  console.log('[LocalRecorder] Already stopping, skipping track ended handler');
                }
              } else {
                console.log('[LocalRecorder] MediaRecorder already stopped during delay, state:', recorder.state);
              }
            }, 100);
          } else {
            console.log('[LocalRecorder] MediaRecorder already stopped or stopping, state:', recorder?.state, 'isStopping:', isStoppingRef.current);
          }
        };
        
        videoTrackForHandler.addEventListener('ended', handleTrackEnded);
        
        // ذخیره handler و track برای cleanup بعدی
        (recorder as any)._trackEndedHandler = handleTrackEnded;
        (recorder as any)._videoTrack = videoTrackForHandler;
      }
    } catch (error: any) {
      console.warn('[LocalRecorder] Start failed:', error?.name, error?.message);
      console.error('Error starting recording:', error);
      stopCompositor();
      if (displayStream) displayStream.getTracks().forEach((t) => t.stop());
      if (cameraStreamObj) {
        cameraStreamObj.getTracks().forEach((t) => t.stop());
      }
      setCameraStream(null);
      setDisplayStream(null);
      let errorMessage = 'خطا در شروع ضبط';
      if (error.name === 'NotAllowedError' || error.message?.includes('permission')) {
        errorMessage = 'دسترسی به صفحه نمایش یا میکروفون رد شد. لطفاً مجوزها را بررسی کنید.';
      } else if (error.name === 'NotFoundError' || error.message?.includes('not found')) {
        errorMessage = 'دستگاه ضبط یافت نشد. لطفاً مطمئن شوید که صفحه یا میکروفون در دسترس است.';
      } else if (error.name === 'NotReadableError' || error.message?.includes('Could not start video source')) {
        errorMessage = 'ضبط صفحه در دسترس نیست. لطفاً برنامهٔ دیگری که از همین صفحه یا پنجره استفاده می‌کند را ببندید و دوباره امتحان کنید. در صورت استفاده از دسکتاپ از راه دور، ممکن است ضبط پشتیبانی نشود.';
      } else if (error.message) {
        errorMessage = error.message.startsWith('منبع ویدیو') ? error.message : `خطا در شروع ضبط: ${error.message}`;
      }
      onError?.(errorMessage);
    }
  }, [classId, uploadRecording, isPaused, onError, stopCompositor]);

  // متوقف کردن موقت (pause)
  const pauseRecording = useCallback(() => {
    if (mediaRecorder && mediaRecorder.state === 'recording') {
      mediaRecorder.pause();
      setIsPaused(true);
      pausedTimeRef.current = Date.now();
    }
  }, [mediaRecorder]);

  // ادامه دادن (resume)
  const resumeRecording = useCallback(() => {
    if (mediaRecorder && mediaRecorder.state === 'paused') {
      mediaRecorder.resume();
      setIsPaused(false);
      const pausedElapsed = Date.now() - pausedTimeRef.current;
      pausedTimeRef.current += pausedElapsed;
      setPausedDuration((prev) => prev + Math.floor(pausedElapsed / 1000));
      startTimeRef.current = Date.now() - (duration * 1000) - pausedTimeRef.current;
    }
  }, [mediaRecorder, duration]);

  // متوقف کردن کامل (stop)
  const stopRecording = useCallback(async () => {
    console.log('[LocalRecorder] 🛑 Stop recording called');
    console.log('[LocalRecorder] Current state:', {
      isRecording,
      mediaRecorderState: mediaRecorder?.state,
      duration,
      pausedDuration,
      chunksCount: chunksRef.current.length,
      isStopping: isStoppingRef.current
    });
    
    // ✅ بررسی minimum recording time را به اول تابع منتقل می‌کنیم
    // این مهم است که قبل از هر چیز دیگری بررسی شود
    const elapsedTime = Date.now() - recordingStartTimeRef.current;
    if (elapsedTime < MIN_RECORDING_TIME) {
      const remainingTime = Math.ceil((MIN_RECORDING_TIME - elapsedTime) / 1000);
      console.warn(`[LocalRecorder] ⚠️ Recording too short! Elapsed: ${elapsedTime}ms, Minimum: ${MIN_RECORDING_TIME}ms`);
      onError?.(`ضبط خیلی کوتاه است. لطفاً حداقل ${remainingTime} ثانیه دیگر صبر کنید.`);
      // ✅ Reset flags (اما recording را متوقف نمی‌کنیم)
      recordingStartedRef.current = false;
      firstChunkReceivedRef.current = false;
      return; // ✅ زودتر return می‌کنیم تا recording متوقف نشود
    }
    
    // اگر در حال متوقف کردن هستیم، return
    if (isStoppingRef.current) {
      console.log('[LocalRecorder] ⚠️ Already stopping, skipping duplicate call');
      return;
    }
    
    // اگر recording قبلاً متوقف شده، return
    if (!mediaRecorder || mediaRecorder.state === 'inactive') {
      console.log('[LocalRecorder] ⚠️ MediaRecorder already stopped or inactive, skipping stop');
      return;
    }
    
    // بررسی اینکه آیا اولین chunk دریافت شده
    if (!firstChunkReceivedRef.current) {
      console.warn('[LocalRecorder] ⚠️ First chunk not received yet, retrying with requestData...');
      // فاز retry: حدود ۲ ثانیه با requestData هر ۲۰۰ms
      const retryMs = 200;
      const retryCount = 10;
      for (let i = 0; i < retryCount && !firstChunkReceivedRef.current; i++) {
        if (mediaRecorder.state === 'recording') {
          try {
            mediaRecorder.requestData();
          } catch (e) {
            console.warn('[LocalRecorder] requestData during retry failed:', e);
          }
        }
        await new Promise((r) => setTimeout(r, retryMs));
        if (chunksRef.current.some((c) => c.size > 100)) {
          firstChunkReceivedRef.current = true;
          console.log('[LocalRecorder] ✅ First chunk received after retry!');
          break;
        }
      }
      // در صورت عدم دریافت، همان انتظار کوتاه قبلی
      if (!firstChunkReceivedRef.current) {
        let attempts = 0;
        while (!firstChunkReceivedRef.current && attempts < 10) {
          await new Promise((r) => setTimeout(r, 100));
          attempts++;
          if (chunksRef.current.some((c) => c.size > 100)) {
            firstChunkReceivedRef.current = true;
            console.log('[LocalRecorder] ✅ First chunk received after waiting!');
            break;
          }
        }
      }
      if (!firstChunkReceivedRef.current) {
        console.error('[LocalRecorder] ❌ First chunk not received after waiting');
        onError?.('خطا در شروع ضبط. لطفاً دوباره تلاش کنید.');
        recordingStartedRef.current = false;
        firstChunkReceivedRef.current = false;
        return;
      }
    }
    
    // علامت‌گذاری که در حال متوقف کردن هستیم
    isStoppingRef.current = true;
    
    if (mediaRecorder && (mediaRecorder.state === 'recording' || mediaRecorder.state === 'paused')) {
      // حذف event listener برای track ended
      if ((mediaRecorder as any)._trackEndedHandler && (mediaRecorder as any)._videoTrack) {
        (mediaRecorder as any)._videoTrack.removeEventListener('ended', (mediaRecorder as any)._trackEndedHandler);
        console.log('[LocalRecorder] Removed track ended event listener');
      }
      
      // بررسی اینکه آیا حداقل یک chunk با داده واقعی داریم
      // نرم‌تر کردن: اگر chunk size > 100 باشد، قبول کنیم
      const hasRealData = chunksRef.current.some(chunk => chunk.size > 100);
      const totalSize = chunksRef.current.reduce((sum, c) => sum + c.size, 0);
      console.log('[LocalRecorder] Checking for real data before stop:', {
        hasRealData,
        totalSize,
        chunksCount: chunksRef.current.length,
        chunkSizes: chunksRef.current.map(c => c.size)
      });
      
      // Force data request برای recording های کوتاه
      // نرم‌تر کردن: اگر totalSize < 200 باشد یا chunks نداریم، درخواست کنیم
      if (!hasRealData || totalSize < 200 || chunksRef.current.length === 0) {
        console.log('[LocalRecorder] ⚠️ No real data available, requesting more data before stop...');
        console.log('[LocalRecorder] Current state:', {
          hasRealData,
          totalSize,
          chunksCount: chunksRef.current.length,
          recorderState: mediaRecorder.state
        });
        
        // درخواست چند chunk دیگر با تلاش بیشتر
        // این مهم است که قبل از stop() انجام شود
        for (let i = 0; i < 10; i++) {
          if (mediaRecorder.state === 'recording') {
            try {
              mediaRecorder.requestData();
              console.log(`[LocalRecorder] Force data request before stop ${i + 1}/10`);
              await new Promise(resolve => setTimeout(resolve, 200)); // delay برای دریافت chunks
            } catch (error) {
              console.warn('[LocalRecorder] Could not request additional data:', error);
            }
          } else {
            console.log(`[LocalRecorder] Recorder state changed to ${mediaRecorder.state}, stopping requests`);
            break;
          }
        }
        
        // صبر بیشتر برای دریافت chunks
        console.log('[LocalRecorder] Waiting for chunks to arrive...');
        await new Promise(resolve => setTimeout(resolve, 1000)); // صبر برای دریافت chunks
        
        // بررسی دوباره
        const hasRealDataNow = chunksRef.current.some(chunk => chunk.size > 100);
        const totalSizeNow = chunksRef.current.reduce((sum, c) => sum + c.size, 0);
        console.log('[LocalRecorder] After requesting additional data:', {
          chunksCount: chunksRef.current.length,
          totalSize: totalSizeNow,
          chunkSizes: chunksRef.current.map(c => c.size),
          hasRealDataNow: hasRealDataNow
        });
        
        // اگر هنوز داده واقعی نداریم، خطا بده
        if (!hasRealDataNow && totalSizeNow < 200) {
          console.error('[LocalRecorder] ❌ Still no real data after force requests');
          onError?.('ضبط ناموفق بود. هیچ داده‌ای دریافت نشد. لطفاً:\n• حداقل 2-3 ثانیه ضبط کنید\n• مطمئن شوید صفحه نمایش و میکروفون فعال هستند\n• دوباره تلاش کنید');
          isStoppingRef.current = false;
          firstChunkReceivedRef.current = false;
          return;
        }
      }
      
      // قبل از waitForFinalChunk، چند بار requestData صدا بزنیم و صبر کنیم
      // این مهم است که قبل از stop() انجام شود
      console.log('[LocalRecorder] Requesting data chunks before stop...');
      
      // درخواست چند chunk با delay برای دریافت
      for (let i = 0; i < 15; i++) {
        if (mediaRecorder.state === 'recording') {
          try {
            mediaRecorder.requestData();
            console.log(`[LocalRecorder] Pre-stop data request ${i + 1}/15`);
            await new Promise(resolve => setTimeout(resolve, 100)); // delay برای دریافت chunks
          } catch (error) {
            console.warn('[LocalRecorder] Could not request pre-stop data:', error);
          }
        } else {
          console.log(`[LocalRecorder] Recorder state changed to ${mediaRecorder.state}, stopping pre-stop requests`);
          break;
        }
      }
      
      // صبر برای دریافت chunks
      console.log('[LocalRecorder] Waiting for chunks to arrive before stop...');
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // بررسی chunks قبل از stop
      const chunksBeforeStop = chunksRef.current.length;
      const totalSizeBeforeStop = chunksRef.current.reduce((sum, c) => sum + c.size, 0);
      const hasRealDataBeforeStop = chunksRef.current.some(chunk => chunk.size > 100);
      console.log('[LocalRecorder] Chunks before stop:', {
        count: chunksBeforeStop,
        totalSize: totalSizeBeforeStop,
        hasRealData: hasRealDataBeforeStop,
        chunkSizes: chunksRef.current.map(c => c.size)
      });
      
      // اگر هنوز داده واقعی نداریم، خطا بده
      if (!hasRealDataBeforeStop && totalSizeBeforeStop < 200) {
        console.error('[LocalRecorder] ❌ No real data before stop, aborting...');
        onError?.('ضبط ناموفق بود. هیچ داده‌ای دریافت نشد. لطفاً:\n• حداقل 2-3 ثانیه ضبط کنید\n• مطمئن شوید صفحه نمایش و میکروفون فعال هستند\n• دوباره تلاش کنید');
        isStoppingRef.current = false;
        firstChunkReceivedRef.current = false;
        return;
      }
      
      console.log('[LocalRecorder] Requesting final data chunk before stop...');
      
      // استفاده از Promise برای اطمینان از دریافت آخرین chunk
      const waitForFinalChunk = new Promise<void>((resolve) => {
        if (mediaRecorder.state === 'recording') {
          let chunkReceived = false;
          
          // یک listener موقت برای آخرین chunk
          const finalChunkHandler = (event: BlobEvent) => {
            console.log('[LocalRecorder] Final chunk received:', {
              size: event.data?.size || 0,
              type: event.data?.type
            });
            
            if (event.data && event.data.size > 0) {
              chunksRef.current.push(event.data);
              chunkReceived = true;
              console.log('[LocalRecorder] ✅ Final chunk added. Total chunks:', chunksRef.current.length);
            } else {
              console.warn('[LocalRecorder] ⚠️ Final chunk is empty');
            }
            
            mediaRecorder.removeEventListener('dataavailable', finalChunkHandler);
            
            // کمی delay برای اطمینان از پردازش
            setTimeout(() => {
              resolve();
            }, 50);
          };
          
          mediaRecorder.addEventListener('dataavailable', finalChunkHandler);
          
          try {
            // درخواست آخرین chunk
            mediaRecorder.requestData();
            console.log('[LocalRecorder] Final data requested');
            
            // همچنین درخواست دوباره برای اطمینان
            setTimeout(() => {
              if (mediaRecorder.state === 'recording' && !chunkReceived) {
                try {
                  mediaRecorder.requestData();
                  console.log('[LocalRecorder] Second final data request');
                } catch (error) {
                  console.warn('[LocalRecorder] Could not request second final data:', error);
                }
              }
            }, 100);
          } catch (error) {
            console.warn('[LocalRecorder] Could not request final data:', error);
            mediaRecorder.removeEventListener('dataavailable', finalChunkHandler);
            resolve(); // Continue anyway
          }
          
          // Timeout fallback - اگر بعد از 500ms داده نیامد، ادامه بده
          setTimeout(() => {
            if (!chunkReceived) {
              console.log('[LocalRecorder] ⏱️ Timeout waiting for final chunk');
            }
            mediaRecorder.removeEventListener('dataavailable', finalChunkHandler);
            resolve();
          }, 500);
        } else {
          resolve();
        }
      });
      
      // صبر برای آخرین chunk، سپس stop
      waitForFinalChunk.then(() => {
        console.log('[LocalRecorder] Stopping MediaRecorder after receiving final chunk...');
        console.log('[LocalRecorder] Chunks before stop:', chunksRef.current.length);
        console.log('[LocalRecorder] Chunks sizes:', chunksRef.current.map(c => c.size));
        console.log('[LocalRecorder] Total chunks size:', chunksRef.current.reduce((sum, c) => sum + c.size, 0));
        
        try {
          // یک بار دیگر requestData قبل از stop برای اطمینان
          if (mediaRecorder.state === 'recording') {
            try {
              mediaRecorder.requestData();
            } catch (error) {
              console.warn('[LocalRecorder] Could not request data before stop:', error);
            }
            
            // کمی صبر برای دریافت آخرین chunk
            setTimeout(() => {
              // بررسی دوباره state قبل از stop
              if (mediaRecorder.state === 'recording' || mediaRecorder.state === 'paused') {
                try {
                  mediaRecorder.stop();
                  console.log('[LocalRecorder] MediaRecorder stopped, waiting for onstop event...');
                } catch (error) {
                  console.error('[LocalRecorder] Error stopping MediaRecorder:', error);
                }
              } else {
                console.log('[LocalRecorder] MediaRecorder already stopped, state:', mediaRecorder.state);
              }
              
              setIsRecording(false);
              setIsPaused(false);
              setMediaRecorder(null);
              
              if (durationIntervalRef.current) {
                clearInterval(durationIntervalRef.current);
                durationIntervalRef.current = null;
              }
            }, 100);
          } else {
            // برای paused state
            try {
              mediaRecorder.stop();
              console.log('[LocalRecorder] MediaRecorder stopped from paused state');
            } catch (error) {
              console.error('[LocalRecorder] Error stopping MediaRecorder:', error);
            }
            
            setIsRecording(false);
            setIsPaused(false);
            setMediaRecorder(null);
            
            if (durationIntervalRef.current) {
              clearInterval(durationIntervalRef.current);
              durationIntervalRef.current = null;
            }
          }
        } catch (error) {
          console.error('[LocalRecorder] Error stopping MediaRecorder:', error);
          setIsRecording(false);
          setIsPaused(false);
          setMediaRecorder(null);
        }
      });
    } else {
      console.warn('[LocalRecorder] ⚠️ Cannot stop - MediaRecorder not in valid state:', mediaRecorder?.state);
    }
  }, [mediaRecorder, isRecording, duration, pausedDuration, onError]);

  // لغو آپلود
  const cancelUpload = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    if (uploaderRef.current) {
      uploaderRef.current.cancel();
    }
    setIsUploading(false);
    setUploadProgress(null);
  }, []);

  // فرمت زمان
  const formatTime = useCallback((seconds: number) => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    if (hrs > 0) {
      return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    }
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }, []);

  // فرمت حجم فایل
  const formatFileSize = useCallback((bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)} KB`;
    if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
  }, []);

  // Cleanup on dependency change or unmount; skip cleanup when recording is active or starting
  useEffect(() => {
    return () => {
      // ✅ CRITICAL: Check if recording is active (using state, refs, and starting flag)
      // This prevents cleanup from running during the async state update window
      // isStartingRecordingRef prevents cleanup during the critical window between setMediaRecorder and recordingStartedRef = true
      const isRecordingActive = isRecording || recordingStartedRef.current || isStartingRecordingRef.current;
      
      if (isRecordingActive) {
        // ✅ CRITICAL FIX: Return early to prevent cleanup from stopping tracks
        return;
      }
      
      // ✅ Only proceed with cleanup if recording is NOT active or starting
      if (mediaRecorder && (mediaRecorder.state === 'recording' || mediaRecorder.state === 'paused')) {
        mediaRecorder.stop();
      }
      if (streamRef.current) {
        stopCompositor(streamRef.current);
        const s = streamRef.current as MediaStream & { _displayStream?: MediaStream | null; _cameraStream?: MediaStream | null };
        if (s._displayStream) s._displayStream.getTracks().forEach((t) => t.stop());
        if (s._cameraStream) s._cameraStream.getTracks().forEach((t) => t.stop());
        streamRef.current.getTracks().forEach((track) => track.stop());
        setCameraStream(null);
        setDisplayStream(null);
      }
      if (durationIntervalRef.current) {
        clearInterval(durationIntervalRef.current);
      }
    };
  }, [mediaRecorder, isRecording, stopCompositor]);

  return {
    isRecording,
    isPaused,
    duration,
    isUploading,
    uploadProgress,
    estimatedFileSize,
    recordingFileName,
    cameraStream,
    displayStream,
    startRecording,
    pauseRecording,
    resumeRecording,
    stopRecording,
    cancelUpload,
    formatTime,
    formatFileSize,
  };
}
