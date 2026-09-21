import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getUserFromJWT } from '@/lib/auth';
import { writeFile, mkdir, readdir } from 'fs/promises';
import { join } from 'path';
import { existsSync } from 'fs';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  let chunkIndexStr: string | null = null;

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

    const formData = await request.formData();
    const chunk = formData.get('chunk') as File | null;
    const metadataStr = formData.get('metadata') as string | null;
    chunkIndexStr = formData.get('chunkIndex') as string | null;

    if (!chunk || !metadataStr || chunkIndexStr === null) {
      return NextResponse.json(
        { error: 'داده‌های ناقص' },
        { status: 400 }
      );
    }

    const metadata = JSON.parse(metadataStr);
    const chunkIndex = parseInt(chunkIndexStr);

    const chunkDir = join(UPLOAD_BASE_DIR, '.chunk-uploads', metadata.uploadId);
    if (!existsSync(chunkDir)) {
      await mkdir(chunkDir, { recursive: true });
    }

    const chunkBuffer = Buffer.from(await chunk.arrayBuffer());
    await writeFile(join(chunkDir, `chunk-${chunkIndex}`), chunkBuffer);

    const meta = {
      ...metadata,
      classId: id,
      duration: metadata.duration,
      pausedDuration: metadata.pausedDuration,
    };
    await writeFile(join(chunkDir, 'metadata.json'), JSON.stringify(meta), 'utf-8');

    const files = await readdir(chunkDir);
    const received = files.filter((f) => f.startsWith('chunk-')).length;

    return NextResponse.json({
      success: true,
      chunkIndex,
      totalChunks: metadata.totalChunks,
      receivedChunks: received,
    });
  } catch (error: any) {
    console.error('Error uploading chunk:', error);

    let errorMessage = 'خطا در آپلود chunk';
    if (error.message) {
      errorMessage = error.message;
    }

    return NextResponse.json(
      { error: errorMessage, chunkIndex: chunkIndexStr ? parseInt(chunkIndexStr) : -1 },
      { status: 500 }
    );
  }
}

