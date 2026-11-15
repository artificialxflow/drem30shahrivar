import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getUserFromJWT } from '@/lib/auth';

export async function GET(request: NextRequest) {
  const user = await getUserFromJWT(request);
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
  }

  const packs = await prisma.questionPack.findMany({
    select: {
      id: true,
      title: true,
      grade: true,
      lesson: true,
      questionCount: true,
      durationMinutes: true,
      updatedAt: true,
    },
    orderBy: { updatedAt: 'desc' },
  });

  const map = new Map<string, typeof packs>();
  for (const p of packs) {
    const key = `${p.grade}|${p.lesson}|${p.title}|${p.questionCount}|${p.durationMinutes}`;
    const list = map.get(key) || [];
    list.push(p);
    map.set(key, list);
  }

  const groups = Array.from(map.entries())
    .filter(([, list]) => list.length > 1)
    .map(([key, list]) => ({ key, count: list.length, packs: list }));

  return NextResponse.json({ success: true, groups });
}