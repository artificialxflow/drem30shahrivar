import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getUserFromJWT } from '@/lib/auth';
import { isValidGradeLessonPair } from '@/lib/packs/curriculumLookup';
import { parsePackImportWorkbook } from '@/lib/packs/excel';
import { assertValidPackMajor } from '@/lib/packs/major';

export async function POST(request: NextRequest) {
  const user = await getUserFromJWT(request);
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
  }

  const formData = await request.formData();
  const file = formData.get('file');
  if (!(file instanceof File)) {
    return NextResponse.json({ error: 'فایل اکسل ارسال نشده است' }, { status: 400 });
  }
  const name = file.name.toLowerCase();
  if (!name.endsWith('.xlsx') && !name.endsWith('.xls')) {
    return NextResponse.json({ error: 'فقط فایل Excel (.xlsx) مجاز است' }, { status: 400 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const rows = parsePackImportWorkbook(buffer);
  if (rows.length === 0) {
    return NextResponse.json({ error: 'هیچ سطر معتبری در فایل پیدا نشد' }, { status: 400 });
  }

  const errors: { row: number; message: string }[] = [];
  const warnings: { row: number; message: string }[] = [];
  let created = 0;

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const rowNum = i + 2;
    if (!row.grade || !row.lesson) {
      errors.push({ row: rowNum, message: 'پایه و درس الزامی است' });
      continue;
    }
    const valid = await isValidGradeLessonPair(row.grade, row.lesson);
    if (!valid) {
      errors.push({
        row: rowNum,
        message: `پایه «${row.grade}» و درس «${row.lesson}» در مدیریت دروس تعریف نشده است`,
      });
      continue;
    }
    const majorParsed = assertValidPackMajor(row.major);
    if (row.major && !majorParsed) {
      errors.push({ row: rowNum, message: 'رشته نامعتبر (تجربی، ریاضی، انسانی)' });
      continue;
    }

    const duplicate = await prisma.questionPack.findFirst({
      where: {
        grade: row.grade,
        lesson: row.lesson,
        title: row.title,
        questionCount: row.questionCount,
        durationMinutes: row.durationMinutes,
      },
      select: { id: true },
    });
    if (duplicate) {
      warnings.push({
        row: rowNum,
        message: `بسته مشابه از قبل وجود دارد (${duplicate.id.slice(0, 8)}…)؛ ردیف جدید باز هم ثبت شد`,
      });
    }

    await prisma.questionPack.create({
      data: {
        grade: row.grade,
        lesson: row.lesson,
        title: row.title,
        major: majorParsed ?? 'تجربی',
        packages: row.packages,
        booklets: row.booklets,
        coefficient: row.coefficient,
        questionCount: row.questionCount,
        durationMinutes: row.durationMinutes,
        missingCount: 0,
      },
    });
    created += 1;
  }

  return NextResponse.json({
    success: true,
    created,
    errors,
    warnings,
    message: created > 0 ? `${created} بسته ثبت شد` : 'ثبت انجام نشد',
  });
}
