import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getUserFromJWT } from '@/lib/auth';
import { writeAdminAuditLog } from '@/lib/admin/writeAuditLog';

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

    const classData = await prisma.class.findUnique({
      where: { id },
      include: {
        teacher: {
          select: {
            id: true,
            name: true,
            phone: true,
          },
        },
        recordings: {
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!classData) {
      return NextResponse.json(
        { error: 'کلاس یافت نشد' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      class: {
        id: classData.id,
        name: classData.name,
        subject: classData.subject,
        date: classData.date,
        time: classData.time,
        maxParticipants: classData.maxParticipants,
        currentParticipants: classData.currentParticipants,
        status: classData.status,
        roomName: classData.roomName,
        roomUrl: classData.roomUrl,
        enableRecording: classData.enableRecording,
        duration: classData.duration,
        startTime: classData.startTime?.toISOString(),
        endTime: classData.endTime?.toISOString(),
        teacherId: classData.teacherId,
        teacher: classData.teacher,
        recordings: classData.recordings.map((r) => ({
          id: r.id,
          filePath: r.filePath,
          fileName: r.fileName,
          fileSize: r.fileSize.toString(),
          duration: r.duration,
          pausedDuration: r.pausedDuration,
          status: r.status,
          recordingType: r.recordingType,
          createdAt: r.createdAt.toISOString(),
        })),
        createdAt: classData.createdAt.toISOString(),
        updatedAt: classData.updatedAt.toISOString(),
      },
    });
  } catch (error) {
    console.error('Error fetching class:', error);
    return NextResponse.json(
      { error: 'خطا در دریافت کلاس' },
      { status: 500 }
    );
  }
}

export async function PUT(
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
    const body = await request.json();

    const updateData: any = {};
    if (body.name !== undefined) updateData.name = body.name;
    if (body.subject !== undefined) updateData.subject = body.subject;
    if (body.date !== undefined) updateData.date = body.date;
    if (body.time !== undefined) updateData.time = body.time;
    if (body.maxParticipants !== undefined) updateData.maxParticipants = parseInt(body.maxParticipants);
    if (body.enableRecording !== undefined) updateData.enableRecording = body.enableRecording;
    if (body.duration !== undefined) updateData.duration = body.duration ? parseInt(body.duration) : null;
    if (body.roomName !== undefined) updateData.roomName = String(body.roomName);
    if (body.teacherId !== undefined) updateData.teacherId = String(body.teacherId);
    if (body.status !== undefined) updateData.status = body.status;
    if (body.startTime !== undefined) updateData.startTime = body.startTime ? new Date(body.startTime) : null;
    if (body.endTime !== undefined) updateData.endTime = body.endTime ? new Date(body.endTime) : null;

    const allowedStatuses = ['scheduled', 'ongoing', 'finished', 'cancelled'];
    if (body.status !== undefined && !allowedStatuses.includes(body.status)) {
      return NextResponse.json({ error: 'وضعیت نامعتبر است' }, { status: 400 });
    }

    const updatedClass = await prisma.class.update({
      where: { id },
      data: updateData,
      include: {
        teacher: {
          select: {
            id: true,
            name: true,
            phone: true,
          },
        },
      },
    });

    if (body.status === 'cancelled') {
      await writeAdminAuditLog({
        actorId: user.id,
        action: 'class.cancel',
        entityType: 'class',
        entityId: id,
        payload: { name: updatedClass.name },
      });
    } else {
      await writeAdminAuditLog({
        actorId: user.id,
        action: 'class.update',
        entityType: 'class',
        entityId: id,
        payload: { fields: Object.keys(updateData) },
      });
    }

    return NextResponse.json({
      success: true,
      class: {
        id: updatedClass.id,
        name: updatedClass.name,
        subject: updatedClass.subject,
        date: updatedClass.date,
        time: updatedClass.time,
        maxParticipants: updatedClass.maxParticipants,
        currentParticipants: updatedClass.currentParticipants,
        status: updatedClass.status,
        roomName: updatedClass.roomName,
        roomUrl: updatedClass.roomUrl,
        enableRecording: updatedClass.enableRecording,
        duration: updatedClass.duration,
        startTime: updatedClass.startTime?.toISOString(),
        endTime: updatedClass.endTime?.toISOString(),
        teacherId: updatedClass.teacherId,
        teacher: updatedClass.teacher,
        createdAt: updatedClass.createdAt.toISOString(),
        updatedAt: updatedClass.updatedAt.toISOString(),
      },
    });
  } catch (error: any) {
    console.error('Error updating class:', error);
    if (error.code === 'P2025') {
      return NextResponse.json(
        { error: 'کلاس یافت نشد' },
        { status: 404 }
      );
    }
    return NextResponse.json(
      { error: 'خطا در به‌روزرسانی کلاس' },
      { status: 500 }
    );
  }
}

export async function DELETE(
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

    const existing = await prisma.class.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        _count: { select: { enrollments: true, recordings: true, exams: true } },
      },
    });
    if (!existing) {
      return NextResponse.json({ error: 'کلاس یافت نشد' }, { status: 404 });
    }
    const deps =
      existing._count.enrollments + existing._count.recordings + existing._count.exams;
    if (deps > 0) {
      return NextResponse.json(
        {
          error: 'کلاس دارای ثبت‌نام، رکورد یا آزمون است. از لغو (cancelled) استفاده کنید.',
          code: 'CLASS_HAS_DEPENDENCIES',
          counts: existing._count,
        },
        { status: 409 },
      );
    }

    await prisma.class.delete({ where: { id } });
    await writeAdminAuditLog({
      actorId: user.id,
      action: 'class.delete',
      entityType: 'class',
      entityId: id,
      payload: { name: existing.name },
    });

    return NextResponse.json({
      success: true,
      message: 'کلاس با موفقیت حذف شد',
    });
  } catch (error: any) {
    console.error('Error deleting class:', error);
    if (error.code === 'P2025') {
      return NextResponse.json(
        { error: 'کلاس یافت نشد' },
        { status: 404 }
      );
    }
    return NextResponse.json(
      { error: 'خطا در حذف کلاس' },
      { status: 500 }
    );
  }
}

