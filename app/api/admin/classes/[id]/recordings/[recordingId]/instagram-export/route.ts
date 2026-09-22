import { NextRequest } from 'next/server';
import { existsSync } from 'fs';
import { join } from 'path';
import prisma from '@/lib/prisma';
import { getUserFromJWT } from '@/lib/auth';
import { fail, ok } from '@/lib/api/response';
import { instagramExportSchema } from '@/lib/api/validators';
import { INSTAGRAM_FORMAT_SIZE, InstagramExportError, validateTimeRange } from '@/lib/video/instagramExport';
import { enqueueInstagramJob, publicJob } from '@/lib/video/instagramJobs';
import { getUploadBaseDir } from '@/lib/upload/baseDir';

export const maxDuration = 30;

function resolveRecordingPath(filePath: string, classId: string, fileName: string): string | null {
  const candidatePaths: string[] = [filePath];
  const uploadBaseDir = getUploadBaseDir();
  if (uploadBaseDir) {
    const recomputedPath = join(uploadBaseDir, 'recordings', classId, fileName);
    if (!candidatePaths.includes(recomputedPath)) candidatePaths.push(recomputedPath);
  }
  const rawEnv = process.env.UPLOAD_BASE_DIR?.trim();
  if (rawEnv) {
    const asWritten = join(rawEnv, 'recordings', classId, fileName);
    if (!candidatePaths.includes(asWritten)) candidatePaths.push(asWritten);
  }
  return candidatePaths.find((p) => existsSync(p)) ?? null;
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; recordingId: string }> }
) {
  try {
    const user = await getUserFromJWT(request);
    if (!user || user.role !== 'admin') {
      return fail('دسترسی غیرمجاز', 403);
    }

    const { id, recordingId } = await params;
    const json = await request.json().catch(() => ({}));
    const parsed = instagramExportSchema.safeParse(json);
    if (!parsed.success) {
      return fail('پارامترهای خروجی نامعتبر است.', 400, parsed.error.flatten());
    }

    const recording = await prisma.classRecording.findFirst({
      where: { id: recordingId, classId: id, recordingType: 'local' },
      include: { class: { select: { name: true, subject: true } } },
    });
    if (!recording) return fail('رکورد یافت نشد', 404);

    const existingPath = resolveRecordingPath(recording.filePath, id, recording.fileName);
    if (!existingPath) {
      return fail(
        'فایل ویدئو روی دیسک سرور نیست. معمولاً بعد از دیپلوی بدون دیسک پایدار پاک می‌شود. یک بار دیگر ضبط را آپلود کنید و مسیر UPLOAD_BASE_DIR را روی /app/uploads با volume تنظیم کنید.',
        404
      );
    }

    const range = validateTimeRange(parsed.data.startSec, parsed.data.endSec, recording.duration);
    const size = INSTAGRAM_FORMAT_SIZE[parsed.data.format];
    const ratioLabel = `${size.w}x${size.h}`;
    const baseName = recording.fileName.replace(/\.[^.]+$/, '') || 'recording';
    const downloadName = `${baseName}-instagram-${ratioLabel}.mp4`;

    const job = enqueueInstagramJob({
      classId: id,
      recordingId,
      downloadName,
      inputPath: existingPath,
      format: parsed.data.format,
      framing: parsed.data.framing,
      quality: parsed.data.quality,
      startSec: range.startSec,
      durationSec: range.durationSec,
      classTitle: [recording.class?.name, recording.class?.subject].filter(Boolean).join(' — '),
    });

    return ok({ job: publicJob(job) });
  } catch (error: unknown) {
    if (error instanceof InstagramExportError) {
      return fail(error.message, error.status);
    }
    return fail('خطا در شروع خروجی اینستاگرام', 500);
  }
}
