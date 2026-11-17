import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getUserFromJWT } from '@/lib/auth';
import { resolveManagedExamStatus } from '@/lib/managedExam/status';
import {
  answerKeyJsonToLegacyString,
  mergePackAnswerKeys,
} from '@/lib/managedExam/answerKey';
import { buildExamPdfsFromPacks } from '@/lib/managedExam/buildExamPdfsFromPacks';
import { validateExamPacksFromRecords } from '@/lib/managedExam/validateExamPacks';
import { validateExamPdfsOnDisk } from '@/lib/managedExam/examPdfOnDisk';

export async function GET(request: NextRequest) {
  const user = await getUserFromJWT(request);
  if (!user || user.role !== 'admin') return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
  const hideTest = request.nextUrl.searchParams.get('hideTest') === '1';
  const statusFilter = request.nextUrl.searchParams.get('status');
  const includeDraft = request.nextUrl.searchParams.get('includeDraft') === '1';
  const where: { isTest?: boolean; status?: string | { not: string } } = {};
  if (hideTest) where.isTest = false;
  if (statusFilter) where.status = statusFilter;
  else if (!includeDraft) where.status = { not: 'draft' };

  const rows = await prisma.managedExam.findMany({
    where: Object.keys(where).length ? where : undefined,
    orderBy: { createdAt: 'desc' },
    include: {
      examPacks: { include: { questionPack: { select: { questionCount: true, durationMinutes: true } } } },
    },
  });
  const exams = rows.map((e) => {
    const packRows = e.examPacks.map((ep) => ({
      questionCount: ep.questionPack.questionCount,
      durationMinutes: ep.questionPack.durationMinutes,
      durationOverrideMinutes: ep.durationOverrideMinutes,
    }));
    const validation = validateExamPacksFromRecords(packRows);
    const { examPacks: _omit, ...rest } = e;
    return {
      ...rest,
      storedStatus: e.status,
      status:
        e.status === 'draft' ? 'draft' : resolveManagedExamStatus(e.status, e.startAt, e.endAt),
      incomplete: !validation.ok,
      stats: { totalQuestions: validation.totalQuestions, totalMinutes: validation.totalMinutes },
    };
  });
  return NextResponse.json({ success: true, exams });
}

export async function POST(request: NextRequest) {
  const user = await getUserFromJWT(request);
  if (!user || user.role !== 'admin') return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
  const body = await request.json();
  const isDraft = body.status === 'draft';
  const title = String(body.title || '').trim();
  const audience = String(body.audience || '').trim() || '—';
  const now = new Date();
  const startAt = body.startAt ? new Date(body.startAt) : now;
  const endAt = body.endAt ? new Date(body.endAt) : new Date(now.getTime() + 2 * 3600000);
  if (!title || Number.isNaN(startAt.getTime()) || Number.isNaN(endAt.getTime())) {
    return NextResponse.json({ error: 'ورودی نامعتبر است' }, { status: 400 });
  }
  if (!isDraft && (!audience || audience === '—')) {
    return NextResponse.json({ error: 'مخاطب الزامی است' }, { status: 400 });
  }
  if (!isDraft && (startAt.getTime() >= endAt.getTime())) {
    return NextResponse.json({ error: 'زمان پایان باید بعد از شروع باشد' }, { status: 400 });
  }
  const packRows = Array.isArray(body.packs) ? body.packs : [];
  const validPacksEarly = packRows.filter((row: { packId?: string }) => row?.packId && String(row.packId).length > 0);
  if (!isDraft && validPacksEarly.length === 0) {
    return NextResponse.json({ error: 'حداقل یک بسته سؤال انتخاب کنید' }, { status: 400 });
  }

  let packRecordsEarly: { id: string; answerKeyJson: unknown; questionCount: number | null; durationMinutes: number | null }[] = [];
  if (validPacksEarly.length > 0) {
    packRecordsEarly = await prisma.questionPack.findMany({
      where: { id: { in: validPacksEarly.map((r: { packId?: string }) => String(r.packId)) } },
    });
    const packValidation = validateExamPacksFromRecords(
      validPacksEarly.map((row: { packId?: string; durationOverrideMinutes?: number }) => {
        const rec = packRecordsEarly.find((p) => p.id === String(row.packId));
        return {
          questionCount: rec?.questionCount,
          durationMinutes: rec?.durationMinutes,
          durationOverrideMinutes: row.durationOverrideMinutes,
        };
      }),
    );
    if (!isDraft && !packValidation.ok) {
      return NextResponse.json({ error: packValidation.errors[0] || 'بسته‌های آزمون نامعتبرند' }, { status: 400 });
    }
  }

  const multiBooklet = Boolean(body.multiBooklet) || validPacksEarly.length > 1;
  const isTest = Boolean(body.isTest) || /uat|audit[-_]/i.test(title);

  const exam = await prisma.managedExam.create({
    data: {
      title,
      audience,
      startAt,
      endAt,
      isTest,
      questionPdfName: body.questionPdfName ? String(body.questionPdfName) : null,
      answerPdfName: body.answerPdfName ? String(body.answerPdfName) : null,
      answerKey: body.answerKey ? String(body.answerKey) : null,
      showAnswerAfterEnd: body.showAnswerAfterEnd !== false,
      preventRetake: Boolean(body.preventRetake),
      includeInAverage: body.includeInAverage !== false,
      countAbsence: Boolean(body.countAbsence),
      multiBooklet,
      entranceDeadlineMinutes: Number(body.entranceDeadlineMinutes) || 15,
      extraTimeSeconds: Number(body.extraTimeSeconds) || 0,
      status: isDraft ? 'draft' : 'scheduled',
      createdById: user.id,
    },
  });

  const validPacks = validPacksEarly;
  if (validPacks.length > 0) {
    await prisma.managedExamPack.createMany({
      data: validPacks.map((row: { packId?: string; durationOverrideMinutes?: number; bookletIndex?: number }, idx: number) => ({
        managedExamId: exam.id,
        questionPackId: String(row.packId),
        sortOrder: idx,
        bookletIndex: Number(row.bookletIndex) || idx + 1,
        durationOverrideMinutes:
          row.durationOverrideMinutes != null ? Number(row.durationOverrideMinutes) : null,
      })),
      skipDuplicates: true,
    });
  }

  const studentIds: string[] = Array.isArray(body.studentIds)
    ? (body.studentIds as unknown[])
        .map((id) => String(id))
        .filter((id: string) => id.length > 0)
    : [];
  if (studentIds.length > 0) {
    await prisma.managedExamEnrollment.createMany({
      data: studentIds.map((studentId: string) => ({
        managedExamId: exam.id,
        studentId,
      })),
      skipDuplicates: true,
    });
  }

  if (isDraft) {
    return NextResponse.json({ success: true, exam }, { status: 201 });
  }

  if (validPacks.length > 0) {
    const packRecords = await prisma.questionPack.findMany({
      where: { id: { in: validPacks.map((r: { packId?: string }) => String(r.packId)) } },
    });
    const order = validPacks.map((r: { packId?: string }) => String(r.packId));
    const ordered = packRecords
      .slice()
      .sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
    const merged = mergePackAnswerKeys(
      ordered.map((p) => ({ answerKeyJson: p.answerKeyJson, questionCount: p.questionCount })),
    );
    if (Object.keys(merged).length > 0) {
      const derived = answerKeyJsonToLegacyString(merged);
      await prisma.managedExam.update({
        where: { id: exam.id },
        data: { answerKey: derived },
      });
      exam.answerKey = derived;
    }

    const hasQuestionOverride = Boolean(body.questionPdfName && String(body.questionPdfName).trim());
    const hasAnswerOverride = Boolean(body.answerPdfName && String(body.answerPdfName).trim());
    if (!hasQuestionOverride || !hasAnswerOverride) {
      const built = await buildExamPdfsFromPacks(exam.id, ordered);
      const patch: {
        questionPdfName?: string | null;
        answerPdfName?: string | null;
      } = {};
      if (!hasQuestionOverride && built.questionPdfName) {
        patch.questionPdfName = built.questionPdfName;
        exam.questionPdfName = built.questionPdfName;
      }
      if (!hasAnswerOverride && built.answerPdfName) {
        patch.answerPdfName = built.answerPdfName;
        exam.answerPdfName = built.answerPdfName;
      }
      if (Object.keys(patch).length > 0) {
        await prisma.managedExam.update({ where: { id: exam.id }, data: patch });
      }
      const fresh = await prisma.managedExam.findUnique({ where: { id: exam.id } });
      const disk = await validateExamPdfsOnDisk(fresh?.questionPdfName, fresh?.answerPdfName);
      const pdfBuildWarnings = [...built.warnings, ...disk.missing];
      if (!fresh?.questionPdfName) {
        return NextResponse.json(
          {
            error:
              'PDF سوالات ساخته نشد. بسته باید PDF داشته باشد یا فایل را دستی آپلود کنید؛ UPLOAD_BASE_DIR را بررسی کنید.',
            pdfBuildWarnings,
          },
          { status: 422 },
        );
      }
      if (!disk.ok) {
        return NextResponse.json(
          { error: disk.missing.join(' · '), pdfBuildWarnings },
          { status: 422 },
        );
      }
      return NextResponse.json(
        { success: true, exam: fresh, pdfBuildWarnings },
        { status: 201 },
      );
    }
  }

  if (!isDraft) {
    const fresh = await prisma.managedExam.findUnique({ where: { id: exam.id } });
    const disk = await validateExamPdfsOnDisk(fresh?.questionPdfName, fresh?.answerPdfName);
    const pdfBuildWarnings = disk.missing;
    if (!fresh?.questionPdfName) {
      return NextResponse.json(
        {
          error:
            'PDF سوالات ثبت نشده. بسته یا آپلود دستی را تکمیل کنید؛ UPLOAD_BASE_DIR را بررسی کنید.',
          pdfBuildWarnings,
        },
        { status: 422 },
      );
    }
    if (!disk.ok) {
      return NextResponse.json(
        { error: disk.missing.join(' · '), pdfBuildWarnings },
        { status: 422 },
      );
    }
    return NextResponse.json({ success: true, exam: fresh, pdfBuildWarnings }, { status: 201 });
  }

  return NextResponse.json({ success: true, exam }, { status: 201 });
}
