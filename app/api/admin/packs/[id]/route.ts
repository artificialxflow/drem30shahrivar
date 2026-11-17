import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getUserFromJWT } from '@/lib/auth';
import { assertValidPackMajor } from '@/lib/packs/major';
import { mergedQuestionCount } from '@/lib/packs/questionCountFromKey';
import { resolveManagedExamStatus } from '@/lib/managedExam/status';

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getUserFromJWT(request);
  if (!user || user.role !== 'admin') return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
  const { id } = await params;
  const body = await request.json();

  if (body.major != null) {
    const majorParsed = assertValidPackMajor(body.major);
    if (!majorParsed) {
      return NextResponse.json({ error: 'رشته باید تجربی، ریاضی یا انسانی باشد' }, { status: 400 });
    }
  }

  const nextQ = body.questionCount != null ? Number(body.questionCount) : undefined;
  const nextDur = body.durationMinutes != null ? Number(body.durationMinutes) : undefined;
  if (nextQ === 0 || nextDur === 0) {
    const links = await prisma.managedExamPack.findMany({
      where: { questionPackId: id },
      include: { managedExam: true },
    });
    const now = new Date();
    const blocked = links.some((l) => {
      const st = resolveManagedExamStatus(l.managedExam.status, l.managedExam.startAt, l.managedExam.endAt, now);
      return st === 'scheduled' || st === 'ongoing';
    });
    if (blocked) {
      return NextResponse.json(
        { error: 'این بسته به آزمون فعال وصل است؛ تعداد سؤال یا زمان را صفر نکنید' },
        { status: 400 },
      );
    }
  }

  let questionCountPatch: number | undefined;
  if (body.questionCount != null || body.answerKeyJson !== undefined) {
    const existing = await prisma.questionPack.findUnique({
      where: { id },
      select: { questionCount: true, answerKeyJson: true },
    });
    const declared =
      body.questionCount != null ? Number(body.questionCount) : (existing?.questionCount ?? 0);
    const keyJson =
      body.answerKeyJson !== undefined
        ? (body.answerKeyJson as Record<string, unknown>)
        : (existing?.answerKeyJson as Record<string, unknown> | null);
    questionCountPatch = mergedQuestionCount(declared, keyJson);
  }

  if (body.archived === true || body.archived === false) {
    const existing = await prisma.questionPack.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: 'بسته یافت نشد' }, { status: 404 });
    }
    const pack = await prisma.questionPack.update({
      where: { id },
      data: { archived: Boolean(body.archived) },
    });
    return NextResponse.json({ success: true, pack });
  }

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
      major: body.major != null ? assertValidPackMajor(body.major) ?? undefined : undefined,
      questionCount: questionCountPatch,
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

  const pack = await prisma.questionPack.findUnique({
    where: { id },
    select: {
      id: true,
      title: true,
      _count: { select: { examPacks: true } },
    },
  });
  if (!pack) {
    return NextResponse.json({ error: 'بسته یافت نشد' }, { status: 404 });
  }
  if (pack._count.examPacks > 0) {
    const links = await prisma.managedExamPack.findMany({
      where: { questionPackId: id },
      include: { managedExam: { select: { id: true, title: true, status: true } } },
    });
    return NextResponse.json(
      {
        error: 'بسته به آزمون(ها) وصل است. حذف فیزیکی مجاز نیست؛ بسته را در آزمون جدا یا عنوان را بایگانی کنید.',
        code: 'PACK_HAS_EXAM_LINKS',
        examCount: pack._count.examPacks,
        exams: links.map((l) => ({
          examId: l.managedExam.id,
          title: l.managedExam.title,
          status: l.managedExam.status,
        })),
      },
      { status: 409 },
    );
  }

  await prisma.questionPack.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
