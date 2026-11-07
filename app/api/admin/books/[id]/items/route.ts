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
  const isSeparator = Boolean(body.isSeparator);
  const name = isSeparator ? '—' : String(body.name || '').trim();
  if (!isSeparator && !name) {
    return NextResponse.json({ error: 'نام مورد الزامی است' }, { status: 400 });
  }

  const agg = await prisma.studyBookItem.aggregate({
    where: { bookId },
    _max: { sortOrder: true },
  });
  const sortOrder = (agg._max.sortOrder ?? -1) + 1;
  const durationHours =
    body.durationHours != null ? Number(body.durationHours) : book.defaultDurationHours;

  const item = await prisma.studyBookItem.create({
    data: {
      bookId,
      name,
      sortOrder,
      isSeparator,
      durationHours,
    },
  });

  return NextResponse.json({ success: true, item }, { status: 201 });
}
