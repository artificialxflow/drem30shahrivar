import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getUserFromJWT } from '@/lib/auth';
import { writeAdminAuditLog } from '@/lib/admin/writeAuditLog';

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getUserFromJWT(request);
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
  }

  const body = await request.json().catch(() => ({}));
  if (!body.confirm) {
    return NextResponse.json(
      { error: 'تأیید حذف لازم است (confirm: true)' },
      { status: 400 },
    );
  }

  const { id } = await params;
  const entry = await prisma.personLedgerEntry.findUnique({
    where: { id },
    include: { user: { select: { id: true, name: true, phone: true } } },
  });
  if (!entry) return NextResponse.json({ error: 'یافت نشد' }, { status: 404 });

  await prisma.personLedgerEntry.delete({ where: { id } });
  await writeAdminAuditLog({
    actorId: user.id,
    action: 'accounting.charge.delete',
    entityType: 'person_ledger_entry',
    entityId: id,
    payload: {
      userId: entry.userId,
      amount: entry.amount,
      summary: body.summary ?? null,
    },
  });

  return NextResponse.json({ success: true });
}