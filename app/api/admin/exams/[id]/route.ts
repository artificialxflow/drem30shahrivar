import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getUserFromJWT } from '@/lib/auth';
import { resolveManagedExamStatus } from '@/lib/managedExam/status';
import { writeAdminAuditLog } from '@/lib/admin/writeAuditLog';
import {
  answerKeyJsonToLegacyString,
  mergePackAnswerKeys,
} from '@/lib/managedExam/answerKey';
import { buildExamPdfsFromPacks } from '@/lib/managedExam/buildExamPdfsFromPacks';
import { validateExamPdfsOnDisk } from '@/lib/managedExam/examPdfOnDisk';
import { buildAnswerCompare } from '@/lib/managedExam/compareAnswers';
import { parseAnswerKeyJson } from '@/lib/managedExam/answerKey';
import { getManagedExamGrading } from '@/lib/managedExam/loadGrading';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getUserFromJWT(request);
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
  }
  const { id } = await params;
  const exam = await prisma.managedExam.findUnique({
    where: { id },
    include: {
      examPacks: {
        orderBy: { sortOrder: 'asc' },
        include: { questionPack: true },
      },
      enrollments: { include: { student: { select: { id: true, name: true, phone: true, major: true, gradeKey: true } } } },
      results: {
        include: { student: { select: { id: true, name: true, phone: true } } },
        orderBy: { submittedAt: 'desc' },
      },
    },
  });
  if (!exam) return NextResponse.json({ error: 'یافت نشد' }, { status: 404 });

  const packs = exam.examPacks.map((ep) => ({
    id: ep.id,
    packId: ep.questionPackId,
    title: ep.questionPack.title,
    lesson: ep.questionPack.lesson,
    grade: ep.questionPack.grade,
    questionCount: ep.questionPack.questionCount,
    durationMinutes: ep.durationOverrideMinutes ?? ep.questionPack.durationMinutes,
    bookletIndex: ep.bookletIndex,
  }));

  const totalQuestions = packs.reduce((s, p) => s + (p.questionCount || 0), 0);
  const totalMinutes = packs.reduce((s, p) => s + (p.durationMinutes || 0), 0);
  const bookletCount = new Set(packs.map((p) => p.bookletIndex)).size || 1;

  const grading = await getManagedExamGrading(id);
  const mergedKey = grading?.mergedJson ?? {};

  const ranked = exam.results
    .filter((r) => r.submittedAt)
    .sort((a, b) => (b.score ?? 0) - (a.score ?? 0))
    .map((r, idx) => ({
      rank: idx + 1,
      studentId: r.studentId,
      name: r.student.name || r.student.phone,
      score: r.score,
      startedAt: r.startedAt,
      submittedAt: r.submittedAt,
      compare: buildAnswerCompare(
        mergedKey,
        parseAnswerKeyJson(r.answers) ?? {},
      ),
    }));

  return NextResponse.json({
    success: true,
    exam: {
      ...exam,
      status: resolveManagedExamStatus(exam.status, exam.startAt, exam.endAt),
      questionPdfName: exam.questionPdfName,
      answerPdfName: exam.answerPdfName,
      packs,
      stats: {
        totalQuestions,
        totalMinutes,
        bookletCount,
        participantCount: exam.enrollments.length,
      },
    },
    results: ranked,
  });
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getUserFromJWT(request);
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
  }
  const { id } = await params;
  const exam = await prisma.managedExam.findUnique({ where: { id } });
  if (!exam) return NextResponse.json({ error: 'یافت نشد' }, { status: 404 });

  const body = await request.json();
  const resolved = resolveManagedExamStatus(exam.status, exam.startAt, exam.endAt);
  if (resolved === 'ongoing' || resolved === 'finished') {
    const lockedFields = ['studentIds', 'packs', 'title', 'audience', 'startAt', 'endAt'];
    if (lockedFields.some((f) => body[f] !== undefined)) {
      return NextResponse.json(
        { error: 'پس از شروع آزمون، محتوا و مخاطب قابل تغییر نیست.' },
        { status: 409 },
      );
    }
  }
  const data: Record<string, unknown> = {};
  if (body.title != null) data.title = String(body.title).trim();
  if (body.audience != null) data.audience = String(body.audience).trim();
  if (body.startAt) data.startAt = new Date(body.startAt);
  if (body.endAt) data.endAt = new Date(body.endAt);
  if (body.status === 'draft') data.status = 'draft';
  if (body.status === 'scheduled') data.status = 'scheduled';
  if (body.status === 'cancelled') data.status = 'cancelled';
  if (body.questionPdfName !== undefined) {
    data.questionPdfName = body.questionPdfName ? String(body.questionPdfName) : null;
  }
  if (body.answerPdfName !== undefined) {
    data.answerPdfName = body.answerPdfName ? String(body.answerPdfName) : null;
  }
  if (body.answerKey !== undefined) data.answerKey = body.answerKey ? String(body.answerKey) : null;
  if (body.showAnswerAfterEnd != null) data.showAnswerAfterEnd = Boolean(body.showAnswerAfterEnd);
  if (body.preventRetake != null) data.preventRetake = Boolean(body.preventRetake);
  if (body.includeInAverage != null) data.includeInAverage = Boolean(body.includeInAverage);
  if (body.countAbsence != null) data.countAbsence = Boolean(body.countAbsence);
  if (body.multiBooklet != null) data.multiBooklet = Boolean(body.multiBooklet);
  if (body.entranceDeadlineMinutes != null) {
    data.entranceDeadlineMinutes = Number(body.entranceDeadlineMinutes) || 15;
  }
  if (body.extraTimeSeconds != null) data.extraTimeSeconds = Number(body.extraTimeSeconds) || 0;

  const updated = await prisma.managedExam.update({ where: { id }, data: data as never });

  if (Array.isArray(body.studentIds)) {
    await prisma.managedExamEnrollment.deleteMany({ where: { managedExamId: id } });
    const studentIds = (body.studentIds as unknown[]).map((s) => String(s)).filter(Boolean);
    if (studentIds.length > 0) {
      await prisma.managedExamEnrollment.createMany({
        data: studentIds.map((studentId) => ({ managedExamId: id, studentId })),
        skipDuplicates: true,
      });
    }
  }

  if (Array.isArray(body.packs)) {
    const packRows = body.packs as { packId?: string; durationOverrideMinutes?: number; bookletIndex?: number }[];
    await prisma.managedExamPack.deleteMany({ where: { managedExamId: id } });
    const valid = packRows.filter((r) => r.packId);
    if (valid.length > 0) {
      await prisma.managedExamPack.createMany({
        data: valid.map((row, idx) => ({
          managedExamId: id,
          questionPackId: String(row.packId),
          sortOrder: idx,
          bookletIndex: Number(row.bookletIndex) || idx + 1,
          durationOverrideMinutes:
            row.durationOverrideMinutes != null ? Number(row.durationOverrideMinutes) : null,
        })),
      });
    }
  }
  let pdfBuildWarnings: string[] = [];
  if (body.status === 'scheduled') {
    const packRows = await prisma.managedExamPack.findMany({
      where: { managedExamId: id },
      include: { questionPack: true },
      orderBy: { sortOrder: 'asc' },
    });
    const ordered = packRows.map((ep) => ep.questionPack);
    if (ordered.length > 0) {
      const merged = mergePackAnswerKeys(
        ordered.map((p) => ({ answerKeyJson: p.answerKeyJson, questionCount: p.questionCount })),
      );
      if (Object.keys(merged).length > 0) {
        const derived = answerKeyJsonToLegacyString(merged);
        await prisma.managedExam.update({ where: { id }, data: { answerKey: derived } });
      }
      const hasQuestionOverride = Boolean(updated.questionPdfName);
      const hasAnswerOverride = Boolean(updated.answerPdfName);
      if (!hasQuestionOverride || !hasAnswerOverride) {
        const built = await buildExamPdfsFromPacks(id, ordered);
        const patch: { questionPdfName?: string | null; answerPdfName?: string | null } = {};
        if (!hasQuestionOverride && built.questionPdfName) patch.questionPdfName = built.questionPdfName;
        if (!hasAnswerOverride && built.answerPdfName) patch.answerPdfName = built.answerPdfName;
        if (Object.keys(patch).length > 0) {
          await prisma.managedExam.update({ where: { id }, data: patch });
        }
        pdfBuildWarnings = [...built.warnings];
        const after = await prisma.managedExam.findUnique({ where: { id } });
        const disk = await validateExamPdfsOnDisk(after?.questionPdfName, after?.answerPdfName);
        pdfBuildWarnings.push(...disk.missing);
        if (body.status === 'scheduled' && after && !after.questionPdfName) {
          return NextResponse.json(
            {
              error: 'PDF سوالات موجود نیست؛ بسته یا آپلود دستی را تکمیل کنید.',
              pdfBuildWarnings,
            },
            { status: 422 },
          );
        }
        if (body.status === 'scheduled' && !disk.ok && after?.questionPdfName) {
          return NextResponse.json(
            { error: disk.missing.join(' · '), pdfBuildWarnings },
            { status: 422 },
          );
        }
      }
    }
  }

  await writeAdminAuditLog({
    actorId: user.id,
    action: 'managed_exam.patch',
    entityType: 'managed_exam',
    entityId: id,
    payload: { fields: Object.keys(data) },
  });
  return NextResponse.json({ success: true, exam: updated, pdfBuildWarnings });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getUserFromJWT(request);
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
  }
  const { id } = await params;
  const exam = await prisma.managedExam.findUnique({
    where: { id },
    select: { id: true, title: true },
  });
  if (!exam) return NextResponse.json({ error: 'یافت نشد' }, { status: 404 });

  await prisma.managedExam.delete({ where: { id } });
  await writeAdminAuditLog({
    actorId: user.id,
    action: 'managed_exam.delete',
    entityType: 'managed_exam',
    entityId: id,
    payload: { title: exam.title },
  });

  return NextResponse.json({ success: true });
}
