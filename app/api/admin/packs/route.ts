import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getUserFromJWT } from '@/lib/auth';
import { isValidGradeLessonPair } from '@/lib/packs/curriculumLookup';
import { ingestQuestionPackPdf } from '@/lib/ai/rag/packIngest';

export async function GET(request: NextRequest) {
  const user = await getUserFromJWT(request);
  if (!user || user.role !== 'admin') return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
  const packs = await prisma.questionPack.findMany({ orderBy: { updatedAt: 'desc' } });
  return NextResponse.json({ success: true, packs });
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
  const pack = await prisma.questionPack.create({
    data: {
      title,
      grade,
      lesson,
      packages: Number(body.packages) || 0,
      booklets: Number(body.booklets) || 1,
      coefficient: Number(body.coefficient) || 1,
      missingCount: Number(body.missingCount) || 0,
      fileName: body.fileName ? String(body.fileName) : null,
      originalFileName: body.originalFileName ? String(body.originalFileName) : null,
    },
  });
  if (pack.fileName) {
    ingestQuestionPackPdf(pack.id, pack.fileName).catch((err) =>
      console.warn('[RAG] pack ingest failed', err),
    );
  }
  return NextResponse.json({ success: true, pack }, { status: 201 });
}
