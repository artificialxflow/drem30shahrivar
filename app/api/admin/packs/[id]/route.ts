import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getUserFromJWT } from '@/lib/auth';

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getUserFromJWT(request);
  if (!user || user.role !== 'admin') return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
  const { id } = await params;
  const body = await request.json();
  const pack = await prisma.questionPack.update({
    where: { id },
    data: {
      title: body.title != null ? String(body.title) : undefined,
      grade: body.grade != null ? String(body.grade) : undefined,
      lesson: body.lesson != null ? String(body.lesson) : undefined,
      packages: body.packages != null ? Number(body.packages) : undefined,
      booklets: body.booklets != null ? Number(body.booklets) : undefined,
      coefficient: body.coefficient != null ? Number(body.coefficient) : undefined,
      missingCount: body.missingCount != null ? Number(body.missingCount) : undefined,
      fileName: body.fileName != null ? String(body.fileName) : undefined,
      originalFileName: body.originalFileName != null ? String(body.originalFileName) : undefined,
      major: body.major != null ? String(body.major) : undefined,
      questionCount: body.questionCount != null ? Number(body.questionCount) : undefined,
      durationMinutes: body.durationMinutes != null ? Number(body.durationMinutes) : undefined,
      answerPdfName: body.answerPdfName != null ? String(body.answerPdfName) : undefined,
      answerOriginalFileName: body.answerOriginalFileName != null ? String(body.answerOriginalFileName) : undefined,
      answerKeyJson: body.answerKeyJson !== undefined ? body.answerKeyJson : undefined,
    },
  });
  return NextResponse.json({ success: true, pack });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getUserFromJWT(request);
  if (!user || user.role !== 'admin') return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
  const { id } = await params;
  await prisma.questionPack.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
