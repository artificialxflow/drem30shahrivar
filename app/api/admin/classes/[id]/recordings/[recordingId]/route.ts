import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getUserFromJWT } from '@/lib/auth';
import { unlink } from 'fs/promises';
import { existsSync } from 'fs';

export async function DELETE(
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

    // حذف فایل از disk
    if (existsSync(recording.filePath)) {
      try {
        await unlink(recording.filePath);
      } catch (error: any) {
        console.error('Error deleting file:', error);
        // Continue even if file deletion fails
      }
    }

    // حذف از دیتابیس
    await prisma.classRecording.delete({
      where: { id: recordingId },
    });

    return NextResponse.json({
      success: true,
      message: 'رکورد با موفقیت حذف شد',
    });
  } catch (error: any) {
    console.error('Error deleting recording:', error);
    if (error.code === 'P2025') {
      return NextResponse.json(
        { error: 'رکورد یافت نشد' },
        { status: 404 }
      );
    }
    return NextResponse.json(
      { error: 'خطا در حذف رکورد' },
      { status: 500 }
    );
  }
}

