import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getUserFromJWT } from '@/lib/auth';
import { writeFile, mkdir, readFile, readdir, rm } from 'fs/promises';
import { join } from 'path';
import { existsSync } from 'fs';
import { getUniqueRecordingFileName } from '@/lib/upload/recordingFileName';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  let body: { uploadId?: string; totalChunks?: number; fileName?: string; duration?: number; pausedDuration?: number } = {};

  try {
    const user = await getUserFromJWT(request);
    if (!user || user.role !== 'admin') {
      return NextResponse.json(
        { error: 'دسترسی غیرمجاز' },
        { status: 403 }
      );
    }

    const UPLOAD_BASE_DIR = process.env.UPLOAD_BASE_DIR;
    if (!UPLOAD_BASE_DIR) {
      return NextResponse.json(
        { error: 'مسیر ذخیره‌سازی تنظیم نشده است' },
        { status: 500 }
      );
    }

    const { id } = await params;

    const classData = await prisma.class.findUnique({
      where: { id },
      select: { id: true, roomName: true },
    });

    if (!classData) {
      return NextResponse.json(
        { error: 'کلاس یافت نشد' },
        { status: 404 }
      );
    }

    body = await request.json();
    const { uploadId, totalChunks, fileName, duration, pausedDuration } = body;

    if (!uploadId || !totalChunks || !fileName) {
      return NextResponse.json(
        { error: 'داده‌های ناقص' },
        { status: 400 }
      );
    }

    const chunkDir = join(UPLOAD_BASE_DIR, '.chunk-uploads', uploadId);
    if (!existsSync(chunkDir)) {
      return NextResponse.json(
        { error: 'همه chunks دریافت نشده‌اند' },
        { status: 400 }
      );
    }

    const chunkFiles = await readdir(chunkDir);
    const receivedCount = chunkFiles.filter((f) => f.startsWith('chunk-')).length;
    if (receivedCount !== totalChunks) {
      return NextResponse.json(
        { error: 'همه chunks دریافت نشده‌اند' },
        { status: 400 }
      );
    }

    const chunks: Buffer[] = [];
    for (let i = 0; i < totalChunks; i++) {
      const chunkPath = join(chunkDir, `chunk-${i}`);
      if (!existsSync(chunkPath)) {
        return NextResponse.json(
          { error: `Chunk ${i} یافت نشد` },
          { status: 400 }
        );
      }
      chunks.push(await readFile(chunkPath));
    }

    const fileBuffer = Buffer.concat(chunks);
    const recordingsDir = join(UPLOAD_BASE_DIR, 'recordings', id);
    if (!existsSync(recordingsDir)) {
      await mkdir(recordingsDir, { recursive: true });
    }
    const desiredFileName = fileName || 'recording.webm';
    const uniqueFileName = await getUniqueRecordingFileName(prisma, id, desiredFileName);
    const filePath = join(recordingsDir, uniqueFileName);

    await writeFile(filePath, fileBuffer);

    let finalDuration = duration;
    let finalPausedDuration = pausedDuration;
    const metaPath = join(chunkDir, 'metadata.json');
    if (existsSync(metaPath)) {
      try {
        const meta = JSON.parse(await readFile(metaPath, 'utf-8'));
        if (finalDuration === undefined) finalDuration = meta.duration ?? 0;
        if (finalPausedDuration === undefined) finalPausedDuration = meta.pausedDuration ?? 0;
      } catch {
        // ignore
      }
    }
    if (finalDuration === undefined) finalDuration = 0;
    if (finalPausedDuration === undefined) finalPausedDuration = 0;

    const recording = await prisma.classRecording.create({
      data: {
        classId: id,
        filePath: filePath,
        fileName: uniqueFileName,
        fileSize: BigInt(fileBuffer.length),
        duration: finalDuration,
        pausedDuration: finalPausedDuration,
        status: 'completed',
        recordingType: 'local',
      },
    });

    await rm(chunkDir, { recursive: true, force: true }).catch(() => {});

    return NextResponse.json({
      success: true,
      recording: {
        id: recording.id,
        classId: recording.classId,
        fileName: recording.fileName,
        fileSize: recording.fileSize.toString(),
        duration: recording.duration,
        pausedDuration: recording.pausedDuration,
        status: recording.status,
        recordingType: recording.recordingType,
        createdAt: recording.createdAt.toISOString(),
      },
      recordingId: recording.id,
    }, { status: 201 });
  } catch (error: any) {
    console.error('Error finalizing upload:', error);

    if (body.uploadId && process.env.UPLOAD_BASE_DIR) {
      const chunkDir = join(process.env.UPLOAD_BASE_DIR, '.chunk-uploads', body.uploadId);
      await rm(chunkDir, { recursive: true, force: true }).catch(() => {});
    }

    let errorMessage = 'خطا در نهایی‌سازی آپلود';
    if (error.code === 'ENOSPC') {
      errorMessage = 'فضای دیسک کافی نیست';
    } else if (error.code === 'EACCES') {
      errorMessage = 'دسترسی به مسیر ذخیره‌سازی رد شد';
    } else if (error.message) {
      errorMessage = error.message;
    }

    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    );
  }
}

