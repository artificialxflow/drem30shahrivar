import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getUserFromJWT } from '@/lib/auth';
import { isValidGradeLessonPair } from '@/lib/packs/curriculumLookup';
import { ingestQuestionPackPdf } from '@/lib/ai/rag/packIngest';
import { groupQuestionPacks } from '@/lib/packs/groupPacks';
import { assertValidPackMajor, normalizePackMajor } from '@/lib/packs/major';
import { mergedQuestionCount } from '@/lib/packs/questionCountFromKey';
import { formatPackPdfSize } from '@/lib/packs/pdfSize';

export async function GET(request: NextRequest) {
  const user = await getUserFromJWT(request);
  if (!user || user.role !== 'admin') return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
  const major = request.nextUrl.searchParams.get('major') || undefined;
  const grouped = request.nextUrl.searchParams.get('grouped') === '1';
  const includeArchived = request.nextUrl.searchParams.get('includeArchived') === '1';
  const packs = await prisma.questionPack.findMany({
    where: includeArchived ? undefined : { archived: false },
    orderBy: { updatedAt: 'desc' },
  });
  if (grouped) {
    const groups = groupQuestionPacks(packs, major);
    await Promise.all(
      groups.flatMap((g) =>
        g.series.map(async (s) => {
          s.questionPdfSize = await formatPackPdfSize(s.fileName);
        }),
      ),
    );
    return NextResponse.json({ success: true, groups });
  }
  const list = major
    ? packs.filter((p) => normalizePackMajor(p.major) === major)
    : packs;
  return NextResponse.json({ success: true, packs: list });
}

export async function POST(request: NextRequest) {
  const user = await getUserFromJWT(request);
  if (!user || user.role !== 'admin') return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
  const body = await request.json();
  const title = String(body.title || '').trim();
  const grade = String(body.grade || '').trim();
  const lesson = String(body.lesson || '').trim();
  if (!title || !grade || !lesson) {
    return NextResponse.json({ error: 'عنوان، پایه و درس الزامی است' }, { status: 400 });
  }
  if (!(await isValidGradeLessonPair(grade, lesson))) {
    return NextResponse.json(
      { error: 'پایه و درس باید از «مدیریت دروس» انتخاب شوند (عنوان دقیقاً یکسان باشد)' },
      { status: 400 },
    );
  }
  const majorParsed = assertValidPackMajor(body.major);
  if (body.major != null && body.major !== '' && !majorParsed) {
    return NextResponse.json({ error: 'رشته باید تجربی، ریاضی یا انسانی باشد' }, { status: 400 });
  }
  const keyJson = body.answerKeyJson != null && typeof body.answerKeyJson === 'object' ? body.answerKeyJson : null;
  const declaredQ = Number(body.questionCount) || 0;
  const questionCount = mergedQuestionCount(declaredQ, keyJson as Record<string, unknown> | null);

  const pack = await prisma.questionPack.create({
    data: {
      title,
      grade,
      lesson,
      major: majorParsed ?? 'تجربی',
      packages: Number(body.packages) || 0,
      booklets: Number(body.booklets) || 1,
      coefficient: Number(body.coefficient) || 1,
      missingCount: Number(body.missingCount) || 0,
      questionCount: questionCount || 0,
      durationMinutes: Number(body.durationMinutes) || 15,
      fileName: body.fileName ? String(body.fileName) : null,
      originalFileName: body.originalFileName ? String(body.originalFileName) : null,
      answerPdfName: body.answerPdfName ? String(body.answerPdfName) : null,
      answerOriginalFileName: body.answerOriginalFileName ? String(body.answerOriginalFileName) : null,
      answerKeyJson: body.answerKeyJson != null ? body.answerKeyJson : undefined,
    },
  });
  if (pack.fileName) {
    ingestQuestionPackPdf(pack.id, pack.fileName).catch((err) =>
      console.warn('[RAG] pack ingest failed', err),
    );
  }
  return NextResponse.json({ success: true, pack }, { status: 201 });
}
