import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getUserFromJWT } from '@/lib/auth';
import { readFile } from 'fs/promises';
import { existsSync } from 'fs';
import { join } from 'path';
import { getUploadBaseDir } from '@/lib/upload/baseDir';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; recordingId: string }> }
) {
  try {
    // بررسی احراز هویت
    const user = await getUserFromJWT(request);
    if (!user || user.role !== 'admin') {
      return NextResponse.json(
        { error: 'دسترسی غیرمجاز' },
        { status: 403 }
      );
    }

    const { id, recordingId } = await params;

    // دریافت اطلاعات recording
    const recording = await prisma.classRecording.findFirst({
      where: {
        id: recordingId,
        classId: id,
        recordingType: 'local',
      },
    });

    if (!recording) {
      return NextResponse.json(
        { error: 'رکورد یافت نشد' },
        { status: 404 }
      );
    }

    // بررسی وجود فایل با مسیر ثبت شده یا مسیر پایه‌ی جدید
    const candidatePaths: string[] = [recording.filePath];
    const uploadBaseDir = getUploadBaseDir();
    if (uploadBaseDir) {
      const recomputedPath = join(uploadBaseDir, 'recordings', id, recording.fileName);
      if (!candidatePaths.includes(recomputedPath)) {
        candidatePaths.push(recomputedPath);
      }
    }

    const existingPath = candidatePaths.find((p) => existsSync(p));
    if (!existingPath) {
      return NextResponse.json(
        { error: 'فایل یافت نشد' },
        { status: 404 }
      );
    }

    // خواندن فایل
    const fileBuffer = await readFile(existingPath);

    const asciiFallbackName = recording.fileName
      .normalize('NFKD')
      .replace(/[^\x00-\x7F]/g, '')
      .replace(/\s+/g, '_')
      .replace(/_+/g, '_')
      .replace(/^_+|_+$/g, '') || 'recording.webm';
    const utf8FileName = encodeURIComponent(recording.fileName);

    // بازگرداندن فایل
    return new NextResponse(fileBuffer, {
      headers: {
        'Content-Type': 'video/webm',
        'Content-Disposition': `attachment; filename="${asciiFallbackName}"; filename*=UTF-8''${utf8FileName}`,
        'Content-Length': fileBuffer.length.toString(),
      },
    });
  } catch (error: any) {
    console.error('Error downloading recording:', error);
    if (error?.code === 'ENOENT') {
      return NextResponse.json({ error: 'فایل یافت نشد' }, { status: 404 });
    }
    if (error?.code === 'EACCES') {
      return NextResponse.json({ error: 'دسترسی به فایل امکان‌پذیر نیست' }, { status: 403 });
    }
    return NextResponse.json({ error: 'خطا در دانلود رکورد' }, { status: 500 });
  }
}

