import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getUserFromJWT } from '@/lib/auth';

export async function POST(request: NextRequest) {
  const user = await getUserFromJWT(request);
  if (!user) return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
  const body = await request.json();
  const action = String(body.action || '').slice(0, 100);
  const status = String(body.status || 'unknown').slice(0, 20);
  if (!action) return NextResponse.json({ error: 'action الزامی است' }, { status: 400 });
  await prisma.adminAuditLog.create({
    data: {
      actorId: user.id,
      action: `ui.${action}`,
      entityType: 'ui_action',
      entityId: body.entityId ? String(body.entityId).slice(0, 100) : 'none',
      payload: { status, page: body.page || null, meta: body.meta || null },
    },
  });
  return NextResponse.json({ success: true });
}
