import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getUserFromJWT } from '@/lib/auth';
import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';
import { existsSync } from 'fs';
import { getUniqueRecordingFileName } from '@/lib/upload/recordingFileName';
import { getUploadBaseDir } from '@/lib/upload/baseDir';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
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

    const { id } = await params;

    // بررسی وجود کلاس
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

    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const duration = formData.get('duration') as string | null;
    const pausedDuration = formData.get('pausedDuration') as string | null;

    console.log('[Upload API] Received upload request:', {
      classId: id,
      fileSize: file?.size || 0,
      fileName: file?.name || 'N/A',
      duration,
      pausedDuration
    });

    if (!file) {
      console.error('[Upload API] ❌ No file provided');
      return NextResponse.json(
        { error: 'فایل الزامی است' },
        { status: 400 }
      );
    }

    // بررسی حجم فایل (حداکثر 2GB)
    const MAX_FILE_SIZE = 2 * 1024 * 1024 * 1024; // 2GB
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: 'حجم فایل بیش از حد مجاز است (حداکثر 2GB)' },
        { status: 400 }
      );
    }

    const UPLOAD_BASE_DIR = getUploadBaseDir();
    if (!UPLOAD_BASE_DIR) {
      return NextResponse.json(
        { error: 'مسیر ذخیره‌سازی تنظیم نشده است' },
        { status: 500 }
      );
    }

    // ساخت مسیر دایرکتوری
    const recordingsDir = join(UPLOAD_BASE_DIR, 'recordings', id);
    if (!existsSync(recordingsDir)) {
      await mkdir(recordingsDir, { recursive: true });
    }

    // ساخت نام فایل (یکتا بر اساس نام ارسال‌شده)
    const desiredFileName = file?.name || 'recording.webm';
    const fileName = await getUniqueRecordingFileName(prisma, id, desiredFileName);
    const filePath = join(recordingsDir, fileName);

    // تبدیل File به Buffer و ذخیره
    console.log('[Upload API] Converting file to buffer...');
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    console.log('[Upload API] Buffer created, size:', buffer.length, 'bytes');
    
    console.log('[Upload API] Writing file to disk:', filePath);
    await writeFile(filePath, buffer);
    console.log('[Upload API] ✅ File written successfully');

    // ذخیره metadata در دیتابیس
    console.log('[Upload API] Saving recording to database...');
    const recording = await prisma.classRecording.create({
      data: {
        classId: id,
        filePath: filePath,
        fileName: fileName,
        fileSize: BigInt(buffer.length),
        duration: duration ? parseInt(duration) : 0,
        pausedDuration: pausedDuration ? parseInt(pausedDuration) : 0,
        status: 'completed',
        recordingType: 'local',
      },
    });
    console.log('[Upload API] ✅ Recording saved to database, ID:', recording.id);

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
    }, { status: 201 });
  } catch (error: any) {
    console.error('Error uploading recording:', error);
    
    // پیام خطای واضح‌تر
    let errorMessage = 'خطا در آپلود رکورد';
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

