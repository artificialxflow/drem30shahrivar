import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getUserFromJWT } from '@/lib/auth';
import { writeAdminAuditLog } from '@/lib/admin/writeAuditLog';

export async function GET(request: NextRequest) {
  const user = await getUserFromJWT(request);
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
  }

  const rows = await prisma.personLedgerEntry.findMany({
    take: 100,
    orderBy: { occurredAt: 'desc' },
    include: {
      user: { select: { id: true, name: true, phone: true } },
      service: { select: { id: true, code: true, title: true } },
    },
  });

  return NextResponse.json({
    success: true,
    charges: rows.map((r) => ({
      id: r.id,
      userId: r.userId,
      userName: r.user.name || r.user.phone,
      serviceId: r.serviceId,
      serviceTitle: r.service?.title ?? null,
      amount: r.amount,
      note: r.note,
      occurredAt: r.occurredAt,
    })),
  });
}

export async function POST(request: NextRequest) {
  const user = await getUserFromJWT(request);
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
  }

  const body = await request.json();
  const userId = String(body.userId || '').trim();
  const phone = String(body.phone || '').trim();
  const amount = Number(body.amount);
  const serviceId = body.serviceId ? String(body.serviceId) : null;
  const note = body.note ? String(body.note) : null;

  let targetId = userId;
  if (!targetId && phone) {
    const u = await prisma.user.findUnique({ where: { phone } });
    if (!u) return NextResponse.json({ error: 'کاربر یافت نشد' }, { status: 404 });
    targetId = u.id;
  }
  if (!targetId) {
    return NextResponse.json({ error: 'userId یا phone الزامی است' }, { status: 400 });
  }
  if (!Number.isFinite(amount) || amount === 0) {
    return NextResponse.json({ error: 'مبلغ نامعتبر است' }, { status: 400 });
  }

  const entry = await prisma.personLedgerEntry.create({
    data: {
      userId: targetId,
      serviceId,
      amount: Math.round(amount),
      note,
      occurredAt: body.occurredAt ? new Date(body.occurredAt) : new Date(),
    },
  });

  await writeAdminAuditLog({
    actorId: user.id,
    action: 'accounting.charge.create',
    entityType: 'person_ledger_entry',
    entityId: entry.id,
    payload: { userId: targetId, amount: entry.amount, serviceId },
  });

  return NextResponse.json({ success: true, entry }, { status: 201 });
}
