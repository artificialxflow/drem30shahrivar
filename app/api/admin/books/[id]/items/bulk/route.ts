import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getUserFromJWT } from '@/lib/auth';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getUserFromJWT(request);
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
  }
  const { id: bookId } = await params;
  const book = await prisma.studyBook.findUnique({ where: { id: bookId } });
  if (!book) return NextResponse.json({ error: 'کتاب یافت نشد' }, { status: 404 });

  const body = await request.json();
  const lines: string[] = Array.isArray(body.lines)
    ? body.lines.map((l: unknown) => String(l))
    : String(body.text || '')
        .split('\n')
        .map((l: string) => l.trim())
        .filter(Boolean);

  const agg = await prisma.studyBookItem.aggregate({
    where: { bookId },
    _max: { sortOrder: true },
  });
  let order = (agg._max.sortOrder ?? -1) + 1;
  const data = lines.map((raw) => {
    const isSeparator = raw === '_';
    return {
      bookId,
      name: isSeparator ? '—' : raw,
      sortOrder: order++,
      isSeparator,
      durationHours: book.defaultDurationHours,
    };
  });
  if (data.length) await prisma.studyBookItem.createMany({ data });

  const items = await prisma.studyBookItem.findMany({
    where: { bookId },
    orderBy: { sortOrder: 'asc' },
  });
  return NextResponse.json({ success: true, items }, { status: 201 });
}
