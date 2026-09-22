import { randomUUID } from 'crypto';
import { persistInstagramExport } from '@/lib/video/instagramStore';
import { log } from '@/lib/logger';
import {
  cleanupExportFile,
  exportInstagramMp4,
  INSTAGRAM_FORMAT_SIZE,
  InstagramExportError,
  type InstagramFormat,
  type InstagramFraming,
  type InstagramQuality,
} from '@/lib/video/instagramExport';

export type InstagramJobStatus = 'queued' | 'running' | 'done' | 'error';

export interface InstagramJob {
  id: string;
  classId: string;
  recordingId: string;
  downloadName: string;
  status: InstagramJobStatus;
  progress: number;
  message: string;
  error?: string;
  outputPath?: string;
  createdAt: number;
}

interface JobInput {
  classId: string;
  recordingId: string;
  downloadName: string;
  inputPath: string;
  format: InstagramFormat;
  framing: InstagramFraming;
  quality: InstagramQuality;
  startSec: number;
  durationSec: number;
  classTitle?: string;
}

type Store = {
  jobs: Map<string, InstagramJob>;
  queue: string[];
  running: boolean;
};

const g = globalThis as typeof globalThis & { __instagramJobs?: Store };

function store(): Store {
  if (!g.__instagramJobs) {
    g.__instagramJobs = { jobs: new Map(), queue: [], running: false };
  }
  return g.__instagramJobs;
}

export function getInstagramJob(jobId: string): InstagramJob | undefined {
  return store().jobs.get(jobId);
}

function patch(jobId: string, partial: Partial<InstagramJob>) {
  const job = store().jobs.get(jobId);
  if (!job) return;
  store().jobs.set(jobId, { ...job, ...partial });
}

async function runNext() {
  const s = store();
  if (s.running) return;
  const jobId = s.queue.shift();
  if (!jobId) return;
  const job = s.jobs.get(jobId);
  if (!job) {
    void runNext();
    return;
  }
  s.running = true;
  patch(jobId, { status: 'running', progress: 1, message: 'در حال تبدیل ویدئو…' });

  const input = (job as InstagramJob & { _input?: JobInput })._input;
  if (!input) {
    patch(jobId, { status: 'error', error: 'ورودی جاب نامعتبر است.', message: 'خطا' });
    s.running = false;
    void runNext();
    return;
  }

  try {
    const outputPath = await exportInstagramMp4({
      inputPath: input.inputPath,
      format: input.format,
      framing: input.framing,
      quality: input.quality,
      startSec: input.startSec,
      durationSec: input.durationSec,
      recordingId: input.recordingId,
      classTitle: input.classTitle,
      onProgress: (percent) => {
        patch(jobId, { progress: percent, status: 'running', message: `در حال تبدیل… ${percent}٪` });
      },
    });
    const saved = await persistInstagramExport({
      id: jobId,
      classId: input.classId,
      recordingId: input.recordingId,
      downloadName: job.downloadName,
      format: input.format,
      framing: input.framing,
      quality: input.quality,
      tempPath: outputPath,
    });
    await cleanupExportFile(outputPath);
    patch(jobId, {
      status: 'done',
      progress: 100,
      outputPath: saved.filePath,
      message: 'آمادهٔ دانلود',
    });
    log('info', 'instagram job done', { jobId, recordingId: input.recordingId });
  } catch (err) {
    const message = err instanceof InstagramExportError ? err.message : 'خطا در ساخت خروجی اینستاگرام';
    patch(jobId, { status: 'error', error: message, message: 'ناموفق', progress: 0 });
    log('error', 'instagram job failed', { jobId, message });
  } finally {
    s.running = false;
    void runNext();
  }
}

export function enqueueInstagramJob(input: JobInput): InstagramJob {
  const id = randomUUID();
  const size = INSTAGRAM_FORMAT_SIZE[input.format];
  const job: InstagramJob & { _input: JobInput } = {
    id,
    classId: input.classId,
    recordingId: input.recordingId,
    downloadName: input.downloadName || `instagram-${size.w}x${size.h}.mp4`,
    status: 'queued',
    progress: 0,
    message: 'در صف انتظار',
    createdAt: Date.now(),
    _input: input,
  };
  store().jobs.set(id, job);
  store().queue.push(id);
  log('info', 'instagram job queued', { jobId: id, recordingId: input.recordingId });
  setImmediate(() => {
    void runNext();
  });
  return job;
}

export function publicJob(job: InstagramJob) {
  return {
    id: job.id,
    classId: job.classId,
    recordingId: job.recordingId,
    downloadName: job.downloadName,
    status: job.status,
    progress: job.progress,
    message: job.message,
    error: job.error,
    createdAt: job.createdAt,
  };
}
