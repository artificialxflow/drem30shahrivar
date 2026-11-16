import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getUserFromJWT } from '@/lib/auth';
import { classCreateSchema } from '@/lib/api/validators';
import { fail } from '@/lib/api/response';
import { persianTodaySlash } from '@/lib/admin/dashboardAttention';
import { reconcilePastScheduledClasses } from '@/lib/admin/classLifecycle';

export async function GET(request: NextRequest) {
  try {
    // بررسی احراز هویت
    const user = await getUserFromJWT(request);
    if (!user || user.role !== 'admin') {
      return NextResponse.json(
        { error: 'دسترسی غیرمجاز' },
        { status: 403 }
      );
    }

    await reconcilePastScheduledClasses(prisma);

    const searchParams = request.nextUrl.searchParams;
    const status = searchParams.get('status');
    const search = searchParams.get('search');
    const dateFilter = searchParams.get('date');

    const where: any = {};
    if (status) {
      where.status = status;
    }
    if (search) {
      where.OR = [
        { name: { contains: search } },
        { subject: { contains: search } },
        { roomName: { contains: search } },
      ];
    }

    const classes = await prisma.class.findMany({
      where,
      include: {
        teacher: {
          select: {
            id: true,
            name: true,
            phone: true,
          },
        },
        _count: {
          select: {
            recordings: true,
          },
        },
      },
    });

    const statusRank: Record<string, number> = { ongoing: 0, scheduled: 1, finished: 2, cancelled: 3 };
    let sorted = classes.slice().sort((a, b) => {
      const ra = statusRank[a.status] ?? 9;
      const rb = statusRank[b.status] ?? 9;
      if (ra !== rb) return ra - rb;
      const da = `${a.date} ${a.time}`;
      const db = `${b.date} ${b.time}`;
      if (da !== db) return da.localeCompare(db);
      return b.createdAt.getTime() - a.createdAt.getTime();
    });

    if (dateFilter === 'today') {
      const today = persianTodaySlash();
      sorted = sorted.filter((c) => c.date === today);
    }

    return NextResponse.json({
      success: true,
      meta: dateFilter === 'today' ? { dateFilter: 'today', todayPersian: persianTodaySlash() } : undefined,
      classes: sorted.map((c) => ({
        id: c.id,
        name: c.name,
        subject: c.subject,
        date: c.date,
        time: c.time,
        maxParticipants: c.maxParticipants,
        currentParticipants: c.currentParticipants,
        status: c.status,
        roomName: c.roomName,
        roomUrl: c.roomUrl,
        enableRecording: c.enableRecording,
        duration: c.duration,
        startTime: c.startTime?.toISOString(),
        endTime: c.endTime?.toISOString(),
        teacherId: c.teacherId,
        teacher: c.teacher,
        recordingsCount: c._count.recordings,
        createdAt: c.createdAt.toISOString(),
        updatedAt: c.updatedAt.toISOString(),
      })),
    });
  } catch (error) {
    console.error('Error fetching classes:', error);
    return NextResponse.json(
      { error: 'خطا در دریافت کلاس‌ها' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    // بررسی احراز هویت
    const user = await getUserFromJWT(request);
    if (!user || user.role !== 'admin') {
      return NextResponse.json(
        { error: 'دسترسی غیرمجاز' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const parsed = classCreateSchema.safeParse({
      ...body,
      maxParticipants: body.maxParticipants ? Number(body.maxParticipants) : undefined,
      duration: body.duration ? Number(body.duration) : null,
    });
    if (!parsed.success) {
      return fail('ورودی نامعتبر است', 400, parsed.error.flatten());
    }
    const { name, subject, date, time, maxParticipants, enableRecording, duration, roomName } = parsed.data;

    // WebRTC room - no external service needed
    // roomName is used as roomId for WebRTC signaling
    const roomUrl = null; // Not needed for self-hosted WebRTC

    // ایجاد کلاس در دیتابیس
    const newClass = await prisma.class.create({
      data: {
        name,
        subject,
        date,
        time,
        maxParticipants,
        enableRecording,
        duration: duration ?? null,
        roomName,
        roomUrl,
        status: 'scheduled',
        teacherId: user.id,
      },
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

    return NextResponse.json({
      success: true,
      class: {
        id: newClass.id,
        name: newClass.name,
        subject: newClass.subject,
        date: newClass.date,
        time: newClass.time,
        maxParticipants: newClass.maxParticipants,
        currentParticipants: newClass.currentParticipants,
        status: newClass.status,
        roomName: newClass.roomName,
        roomUrl: newClass.roomUrl,
        enableRecording: newClass.enableRecording,
        duration: newClass.duration,
        teacherId: newClass.teacherId,
        teacher: newClass.teacher,
        createdAt: newClass.createdAt.toISOString(),
        updatedAt: newClass.updatedAt.toISOString(),
      },
    }, { status: 201 });
  } catch (error: any) {
    console.error('Error creating class:', error);
    if (error.code === 'P2002') {
      return NextResponse.json(
        { error: 'نام اتاق قبلاً استفاده شده است' },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: 'خطا در ایجاد کلاس' },
      { status: 500 }
    );
  }
}

export async function HEAD(request: NextRequest) {
  const user = await getUserFromJWT(request);
  if (!user || user.role !== 'admin') {
    return new NextResponse(null, { status: 403 });
  }
  return new NextResponse(null, { status: 200 });
}

