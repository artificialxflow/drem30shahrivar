import { NextRequest, NextResponse } from 'next/server';
import { createReadStream, existsSync } from 'fs';
import { join } from 'path';
import { Readable } from 'stream';
import prisma from '@/lib/prisma';
import { getUserFromJWT } from '@/lib/auth';
import { fail } from '@/lib/api/response';
import { instagramExportSchema } from '@/lib/api/validators';
import {
  cleanupExportFile,
  exportInstagramMp4,
  INSTAGRAM_FORMAT_SIZE,
  InstagramExportError,
  validateTimeRange,
} from '@/lib/video/instagramExport';
import { getUploadBaseDir } from '@/lib/upload/baseDir';
import { log } from '@/lib/logger';

export const maxDuration = 300;

function resolveRecordingPath(filePath: string, classId: string, fileName: string): string | null {
  const candidatePaths: string[] = [filePath];
  const uploadBaseDir = getUploadBaseDir();
  if (uploadBaseDir) {
    const recomputedPath = join(uploadBaseDir, 'recordings', classId, fileName);
    if (!candidatePaths.includes(recomputedPath)) {
      candidatePaths.push(recomputedPath);
    }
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
  let outputPath: string | null = null;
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
      where: {
        id: recordingId,
        classId: id,
        recordingType: 'local',
      },
    });

    if (!recording) {
      return fail('رکورد یافت نشد', 404);
    }

    const existingPath = resolveRecordingPath(recording.filePath, id, recording.fileName);
    if (!existingPath) {
      return fail('فایل یافت نشد', 404);
    }

    const range = validateTimeRange(parsed.data.startSec, parsed.data.endSec, recording.duration);

    log('info', 'instagram export start', {
      recordingId,
      classId: id,
      format: parsed.data.format,
      framing: parsed.data.framing,
      quality: parsed.data.quality,
      startSec: range.startSec,
      durationSec: range.durationSec,
    });

    outputPath = await exportInstagramMp4({
      inputPath: existingPath,
      format: parsed.data.format,
      framing: parsed.data.framing,
      quality: parsed.data.quality,
      startSec: range.startSec,
      durationSec: range.durationSec,
      recordingId,
    });

    const size = INSTAGRAM_FORMAT_SIZE[parsed.data.format];
    const ratioLabel = `${size.w}x${size.h}`;
    const baseName = recording.fileName.replace(/\.[^.]+$/, '') || 'recording';
    const asciiFallbackName = `${baseName}-instagram-${ratioLabel}.mp4`
      .normalize('NFKD')
      .replace(/[^\x00-\x7F]/g, '')
      .replace(/\s+/g, '_')
      .replace(/_+/g, '_')
      .replace(/^_+|_+$/g, '') || 'instagram.mp4';
    const utf8FileName = encodeURIComponent(`${baseName}-instagram-${ratioLabel}.mp4`);

    const nodeStream = createReadStream(outputPath);
    const webStream = Readable.toWeb(nodeStream) as ReadableStream;
    nodeStream.on('close', () => {
      if (outputPath) cleanupExportFile(outputPath);
    });
    nodeStream.on('error', () => {
      if (outputPath) cleanupExportFile(outputPath);
    });

    return new NextResponse(webStream, {
      headers: {
        'Content-Type': 'video/mp4',
        'Content-Disposition': `attachment; filename="${asciiFallbackName}"; filename*=UTF-8''${utf8FileName}`,
      },
    });
  } catch (error: unknown) {
    if (outputPath) await cleanupExportFile(outputPath);
    if (error instanceof InstagramExportError) {
      return fail(error.message, error.status);
    }
    log('error', 'instagram export failed', {
      message: error instanceof Error ? error.message : 'unknown',
    });
    return fail('خطا در ساخت خروجی اینستاگرام', 500);
  }
}
