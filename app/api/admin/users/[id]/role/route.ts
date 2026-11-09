import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getUserFromJWT } from '@/lib/auth';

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
    const { role } = body;

    // بررسی نقش معتبر
    if (!['admin', 'student', 'parent'].includes(role)) {
      return NextResponse.json(
        { error: 'نقش نامعتبر است' },
        { status: 400 }
      );
    }

    const current = await prisma.user.findUnique({
      where: { id },
      select: { role: true },
    });
    if (!current) {
      return NextResponse.json({ error: 'کاربر یافت نشد' }, { status: 404 });
    }
    if (current.role === 'admin' && role !== 'admin') {
      const adminCount = await prisma.user.count({ where: { role: 'admin' } });
      if (adminCount <= 1) {
        return NextResponse.json(
          { error: 'حداقل یک مدیر در سیستم باید باقی بماند' },
          { status: 400 },
        );
      }
    }

    // به‌روزرسانی نقش کاربر
    const updatedUser = await prisma.user.update({
      where: { id },
      data: { role },
    });

    await prisma.adminAuditLog.create({
      data: {
        actorId: user.id,
        action: 'user.role.update',
        entityType: 'user',
        entityId: id,
        payload: { role },
      },
    });

    return NextResponse.json({
      success: true,
      user: {
        id: updatedUser.id,
        phone: updatedUser.phone,
        name: updatedUser.name,
        role: updatedUser.role,
      },
    });
  } catch (error) {
    console.error('Error updating user role:', error);
    return NextResponse.json(
      { error: 'خطا در به‌روزرسانی نقش کاربر' },
      { status: 500 }
    );
  }
}

