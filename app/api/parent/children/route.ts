import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getUserFromJWT } from '@/lib/auth';

export async function GET(request: NextRequest) {
  try {
    const user = await getUserFromJWT(request);
    if (!user || (user.role !== 'parent' && user.role !== 'admin')) {
      return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
    }

    const relations = await prisma.parentChild.findMany({
      where: { parentId: user.id },
      include: {
        child: {
          select: { id: true, phone: true, name: true, role: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const children = relations.map((r) => ({
      id: r.child.id,
      phone: r.child.phone,
      name: r.child.name,
      role: r.child.role,
      linkedAt: r.createdAt.toISOString(),
    }));

    return NextResponse.json({ success: true, children });
  } catch (error) {
    console.error('Error fetching parent children:', error);
    return NextResponse.json(
      { error: 'خطا در دریافت لیست فرزندان' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getUserFromJWT(request);
    if (!user || (user.role !== 'parent' && user.role !== 'admin')) {
      return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
    }

    const body = await request.json();
    const { childId, childPhone } = body;

    let child;
    if (childId) {
      child = await prisma.user.findUnique({
        where: { id: childId },
      });
    } else if (childPhone) {
      const phone = String(childPhone).replace(/\D/g, '');
      const normalized = phone.startsWith('0') ? phone : `0${phone}`;
      child = await prisma.user.findUnique({
        where: { phone: normalized },
      });
    }

    if (!child) {
      return NextResponse.json(
        { error: 'فرزند یافت نشد. شماره یا شناسه را بررسی کنید.' },
        { status: 404 }
      );
    }

    if (child.role !== 'student') {
      return NextResponse.json(
        { error: 'فقط کاربران با نقش دانش‌آموز قابل افزودن هستند.' },
        { status: 400 }
      );
    }

    const existing = await prisma.parentChild.findUnique({
      where: {
        parentId_childId: { parentId: user.id, childId: child.id },
      },
    });

    if (existing) {
      return NextResponse.json(
        { error: 'این فرزند قبلاً اضافه شده است.' },
        { status: 400 }
      );
    }

    await prisma.parentChild.create({
      data: {
        parentId: user.id,
        childId: child.id,
      },
    });

    if (user.role === 'admin') {
      await prisma.adminAuditLog.create({
        data: {
          actorId: user.id,
          action: 'parent_child.link',
          entityType: 'parent_child',
          entityId: `${user.id}:${child.id}`,
          payload: { childId: child.id },
        },
      });
    }

    return NextResponse.json({
      success: true,
      child: {
        id: child.id,
        phone: child.phone,
        name: child.name,
      },
    }, { status: 201 });
  } catch (error) {
    console.error('Error adding parent child:', error);
    return NextResponse.json(
      { error: 'خطا در افزودن فرزند' },
      { status: 500 }
    );
  }
}
