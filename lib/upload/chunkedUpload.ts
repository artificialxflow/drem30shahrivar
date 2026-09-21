/**
 * Chunked Upload Utility
 * مدیریت آپلود فایل‌های بزرگ به صورت تکه‌ای
 */

export interface ChunkedUploadOptions {
  file: Blob;
  url: string;
  fileName?: string; // نام فایل نهایی (اختیاری)
  chunkSize?: number; // اندازه هر chunk به بایت (پیش‌فرض: 5MB)
  maxConcurrent?: number; // تعداد chunks همزمان (پیش‌فرض: 2)
  maxRetries?: number; // تعداد تلاش مجدد برای هر chunk (پیش‌فرض: 3)
  duration?: number; // مدت زمان ضبط
  pausedDuration?: number; // مدت زمان pause شده
  onProgress?: (progress: UploadProgress) => void;
  onError?: (error: string) => void;
  abortSignal?: AbortSignal;
}

export interface UploadProgress {
  loaded: number; // بایت‌های آپلود شده
  total: number; // کل بایت‌ها
  percentage: number; // درصد پیشرفت (0-100)
  speed: number; // سرعت آپلود به بایت بر ثانیه
  timeRemaining: number; // زمان باقی‌مانده به ثانیه
  chunksUploaded: number; // تعداد chunks آپلود شده
  totalChunks: number; // کل تعداد chunks
}

export interface ChunkMetadata {
  chunkIndex: number;
  totalChunks: number;
  chunkSize: number;
  totalSize: number;
  fileName: string;
  fileType: string;
  uploadId: string; // شناسه یکتا برای این آپلود
  duration?: number; // مدت زمان ضبط
  pausedDuration?: number; // مدت زمان pause شده
}

export class ChunkedUploader {
  private options: Required<Omit<ChunkedUploadOptions, 'onProgress' | 'onError' | 'abortSignal' | 'duration' | 'pausedDuration'>> & {
    duration?: number;
    pausedDuration?: number;
    onProgress?: (progress: UploadProgress) => void;
    onError?: (error: string) => void;
    abortSignal?: AbortSignal;
  };
  private chunks: Blob[] = [];
  private uploadId: string;
  private startTime: number = 0;
  private lastProgressTime: number = 0;
  private lastProgressLoaded: number = 0;
  private uploadedChunks: Set<number> = new Set();
  private failedChunks: Map<number, number> = new Map(); // chunkIndex -> retry count

  constructor(options: ChunkedUploadOptions) {
    this.options = {
      chunkSize: options.chunkSize || 5 * 1024 * 1024, // 5MB default
      maxConcurrent: options.maxConcurrent || 2,
      maxRetries: options.maxRetries || 3,
      file: options.file,
      url: options.url,
      fileName: options.fileName || `recording-${Date.now()}.webm`,
      duration: options.duration,
      pausedDuration: options.pausedDuration,
      onProgress: options.onProgress,
      onError: options.onError,
      abortSignal: options.abortSignal,
    };
    this.uploadId = `upload-${Date.now()}-${Math.random().toString(36).substring(7)}`;
    this.splitFileIntoChunks();
  }

  /**
   * تقسیم فایل به chunks
   */
  private splitFileIntoChunks(): void {
    const { file, chunkSize } = this.options;
    this.chunks = [];
    
    for (let i = 0; i < file.size; i += chunkSize) {
      const end = Math.min(i + chunkSize, file.size);
      this.chunks.push(file.slice(i, end));
    }
  }

  /**
   * آپلود یک chunk
   */
  private async uploadChunk(
    chunkIndex: number,
    chunk: Blob,
    metadata: ChunkMetadata
  ): Promise<void> {
    const { url, maxRetries, abortSignal } = this.options;
    
    let retryCount = this.failedChunks.get(chunkIndex) || 0;

    while (retryCount <= maxRetries) {
      if (abortSignal?.aborted) {
        throw new Error('Upload cancelled');
      }

      try {
        const formData = new FormData();
        formData.append('chunk', chunk);
        formData.append('metadata', JSON.stringify(metadata));
        formData.append('chunkIndex', chunkIndex.toString());

        const response = await fetch(url, {
          method: 'POST',
          body: formData,
          signal: abortSignal,
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
          throw new Error(errorData.error || `HTTP ${response.status}`);
        }

        // موفق بود
        this.uploadedChunks.add(chunkIndex);
        this.failedChunks.delete(chunkIndex);
        return;
      } catch (error: any) {
        retryCount++;
        this.failedChunks.set(chunkIndex, retryCount);

        if (retryCount > maxRetries) {
          throw new Error(`Failed to upload chunk ${chunkIndex} after ${maxRetries} retries: ${error.message}`);
        }

        // انتظار قبل از retry (exponential backoff)
        await new Promise(resolve => setTimeout(resolve, Math.min(1000 * Math.pow(2, retryCount - 1), 10000)));
      }
    }
  }

  /**
   * محاسبه progress
   */
  private calculateProgress(): UploadProgress {
    const now = Date.now();
    const { file } = this.options;
    const total = file.size;
    const loaded = Array.from(this.uploadedChunks).reduce((sum, index) => {
      return sum + this.chunks[index].size;
    }, 0);

    const percentage = total > 0 ? Math.round((loaded / total) * 100) : 0;

    // محاسبه سرعت
    let speed = 0;
    if (this.lastProgressTime > 0 && now > this.lastProgressTime) {
      const timeDiff = (now - this.lastProgressTime) / 1000; // به ثانیه
      const loadedDiff = loaded - this.lastProgressLoaded;
      if (timeDiff > 0) {
        speed = loadedDiff / timeDiff;
      }
    }

    // محاسبه زمان باقی‌مانده
    let timeRemaining = 0;
    if (speed > 0 && loaded < total) {
      timeRemaining = Math.round((total - loaded) / speed);
    }

    this.lastProgressTime = now;
    this.lastProgressLoaded = loaded;

    return {
      loaded,
      total,
      percentage,
      speed,
      timeRemaining,
      chunksUploaded: this.uploadedChunks.size,
      totalChunks: this.chunks.length,
    };
  }

  /**
   * آپلود تمام chunks
   */
  async upload(): Promise<{ success: boolean; recordingId?: string }> {
    const { file, maxConcurrent, abortSignal } = this.options;
    this.startTime = Date.now();
    this.lastProgressTime = this.startTime;
    this.lastProgressLoaded = 0;

    const metadata: ChunkMetadata = {
      chunkIndex: 0,
      totalChunks: this.chunks.length,
      chunkSize: this.options.chunkSize,
      totalSize: file.size,
      fileName: this.options.fileName,
      fileType: file.type || 'video/webm',
      uploadId: this.uploadId,
      duration: this.options.duration,
      pausedDuration: this.options.pausedDuration,
    };

    // آپلود chunks به صورت موازی
    const inProgress = new Set<number>();
    const uploadQueue: number[] = Array.from({ length: this.chunks.length }, (_, i) => i);
    const errors: Array<{ chunkIndex: number; error: Error }> = [];

    const uploadChunkWithRetry = async (chunkIndex: number): Promise<void> => {
      if (abortSignal?.aborted) {
        throw new Error('Upload cancelled');
      }

      inProgress.add(chunkIndex);
      const chunkMetadata = { ...metadata, chunkIndex };

      try {
        await this.uploadChunk(chunkIndex, this.chunks[chunkIndex], chunkMetadata);
        
        // گزارش progress
        const progress = this.calculateProgress();
        this.options.onProgress?.(progress);
      } catch (error: any) {
        if (abortSignal?.aborted) {
          throw new Error('Upload cancelled');
        }
        errors.push({ chunkIndex, error });
        this.options.onError?.(`خطا در آپلود chunk ${chunkIndex}: ${error.message}`);
        throw error;
      } finally {
        inProgress.delete(chunkIndex);
      }
    };

    // آپلود موازی با محدودیت تعداد همزمان
    while (this.uploadedChunks.size < this.chunks.length) {
      if (abortSignal?.aborted) {
        throw new Error('Upload cancelled');
      }

      // پیدا کردن chunks آماده برای آپلود
      const readyChunks = uploadQueue.filter(
        (idx) => !this.uploadedChunks.has(idx) && !inProgress.has(idx)
      );

      if (readyChunks.length === 0 && inProgress.size === 0) {
        // همه chunks آپلود شدند یا خطا رخ داده
        break;
      }

      // شروع آپلود برای chunks آماده (تا maxConcurrent)
      const chunksToUpload = readyChunks.slice(0, maxConcurrent - inProgress.size);
      const uploadPromises = chunksToUpload.map((chunkIndex) =>
        uploadChunkWithRetry(chunkIndex).catch((error) => {
          // خطا را ثبت می‌کنیم اما ادامه می‌دهیم
          console.error(`Failed to upload chunk ${chunkIndex}:`, error);
        })
      );

      await Promise.all(uploadPromises);

      // اگر همه chunks آپلود شدند، منتظر بمان تا همه تمام شوند
      if (this.uploadedChunks.size === this.chunks.length && inProgress.size === 0) {
        break;
      }

      // کمی صبر کن قبل از تلاش مجدد
      await new Promise((resolve) => setTimeout(resolve, 100));
    }

    // بررسی اینکه آیا همه chunks آپلود شدند
    if (this.uploadedChunks.size !== this.chunks.length) {
      const failedChunks = uploadQueue.filter((idx) => !this.uploadedChunks.has(idx));
      throw new Error(
        `آپلود ناموفق: ${failedChunks.length} chunk آپلود نشد. Chunks: ${failedChunks.join(', ')}`
      );
    }

    // Finalize
    const finalizeResponse = await fetch(this.options.url.replace('/upload-chunk', '/upload-finalize'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        uploadId: this.uploadId,
        totalChunks: this.chunks.length,
        fileName: metadata.fileName,
        duration: metadata.duration ?? 0,
        pausedDuration: metadata.pausedDuration ?? 0,
      }),
      signal: abortSignal,
    });

    if (!finalizeResponse.ok) {
      const errorData = await finalizeResponse.json().catch(() => ({ error: 'Unknown error' }));
      throw new Error(errorData.error || 'Failed to finalize upload');
    }

    const result = await finalizeResponse.json();
    return result;
  }

  /**
   * لغو آپلود
   */
  cancel(): void {
    // این کار از طریق abortSignal انجام می‌شود
  }

  /**
   * بررسی اینکه آیا باید از chunked upload استفاده کرد
   */
  static shouldUseChunkedUpload(fileSize: number, threshold: number = 10 * 1024 * 1024): boolean {
    return fileSize > threshold; // بیشتر از 10MB
  }
}

