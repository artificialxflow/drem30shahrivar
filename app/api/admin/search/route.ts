import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getUserFromJWT } from '@/lib/auth';
import { matchAdminPages, type AdminSearchHit } from '@/lib/admin/adminQuickSearch';

export async function GET(request: NextRequest) {
  const user = await getUserFromJWT(request);
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
  }

  const q = request.nextUrl.searchParams.get('q')?.trim() ?? '';
  if (q.length < 2) {
    return NextResponse.json({ success: true, results: [] as AdminSearchHit[] });
  }

  const pages = matchAdminPages(q);
  const users = await prisma.user.findMany({
    where: {
      OR: [
        { name: { contains: q } },
        { phone: { contains: q } },
      ],
    },
    select: { id: true, name: true, phone: true, role: true },
    take: 6,
    orderBy: { updatedAt: 'desc' },
  });

  const userHits: AdminSearchHit[] = users.map((u) => ({
    type: 'user',
    label: u.name?.trim() || u.phone,
    href: `/admin/users?search=${encodeURIComponent(u.phone)}`,
    hint: `${u.role} · ${u.phone}`,
  }));

  return NextResponse.json({
    success: true,
    results: [...pages.slice(0, 8), ...userHits].slice(0, 12),
  });
}