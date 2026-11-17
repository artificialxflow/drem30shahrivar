import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getUserFromJWT } from '@/lib/auth';
import { writeAdminAuditLog } from '@/lib/admin/writeAuditLog';

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const actor = await getUserFromJWT(request);
    if (!actor || actor.role !== 'admin') {
      return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
    }

    const { id } = await params;
    const body = await request.json();
    if (typeof body.isActive !== 'boolean') {
      return NextResponse.json({ error: 'isActive الزامی است' }, { status: 400 });
    }

    const target = await prisma.user.findUnique({
      where: { id },
      select: { id: true, role: true, isActive: true, phone: true, name: true },
    });
    if (!target) {
      return NextResponse.json({ error: 'کاربر یافت نشد' }, { status: 404 });
    }

    if (body.isActive === false && target.role === 'admin') {
      const adminActive = await prisma.user.count({
        where: { role: 'admin', isActive: true, NOT: { id } },
      });
      if (adminActive < 1) {
        return NextResponse.json(
          { error: 'حداقل یک مدیر فعال در سیستم باید باقی بماند' },
          { status: 400 },
        );
      }
    }

    const counts = await prisma.user.findUnique({
      where: { id },
      select: {
        _count: {
          select: {
            classes: true,
            managedExamEnrollments: true,
            parentChildren: true,
            childParents: true,
            ledgerEntries: true,
          },
        },
      },
    });

    const updated = await prisma.user.update({
      where: { id },
      data: { isActive: body.isActive },
      select: {
        id: true,
        phone: true,
        name: true,
        role: true,
        isActive: true,
        isVerified: true,
      },
    });

    await writeAdminAuditLog({
      actorId: actor.id,
      action: body.isActive ? 'user.activate' : 'user.deactivate',
      entityType: 'user',
      entityId: id,
      payload: {
        phone: target.phone,
        dependencyCounts: counts?._count,
      },
    });

    return NextResponse.json({
      success: true,
      user: updated,
      dependencyCounts: counts?._count,
    });
  } catch (error) {
    console.error('Error updating user status:', error);
    return NextResponse.json({ error: 'خطا در به‌روزرسانی وضعیت کاربر' }, { status: 500 });
  }
}