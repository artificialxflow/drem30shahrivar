import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getUserFromJWT } from '@/lib/auth';

export async function GET(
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

    // دریافت رکوردهای محلی از دیتابیس
    const localRecordings = await prisma.classRecording.findMany({
      where: { classId: id },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({
      success: true,
      recordings: localRecordings.map((r) => ({
        id: r.id,
        classId: r.classId,
        filePath: r.filePath,
        fileName: r.fileName,
        fileSize: r.fileSize.toString(),
        duration: r.duration,
        pausedDuration: r.pausedDuration,
        status: r.status,
        recordingType: r.recordingType,
        createdAt: r.createdAt.toISOString(),
      })),
    });
  } catch (error) {
    console.error('Error fetching recordings:', error);
    return NextResponse.json(
      { error: 'خطا در دریافت رکوردها' },
      { status: 500 }
    );
  }
}

