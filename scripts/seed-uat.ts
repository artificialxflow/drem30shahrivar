/**
 * Seed دادهٔ UAT برای dev/staging — نه production.
 * اجرا: npm run seed:uat
 * env: TEST_ADMIN_PHONE, TEST_STUDENT_PHONE, TEST_PARENT_PHONE
 */
import prisma from '../lib/prisma';

const TAG = 'UAT-V5';

function assertSafeEnv() {
  if (process.env.SEED_UAT_ALLOW === 'true') return;
  if (process.env.NODE_ENV === 'production') {
    console.error('seed-uat: در production اجرا نشود. SEED_UAT_ALLOW=true فقط برای staging کنترل‌شده.');
    process.exit(1);
  }
}

async function upsertUser(phone: string, role: string, name: string) {
  return prisma.user.upsert({
    where: { phone },
    create: { phone, role, name, isVerified: true },
    update: { role, name, isVerified: true },
  });
}

async function main() {
  assertSafeEnv();

  const adminPhone = process.env.TEST_ADMIN_PHONE || '09120000001';
  const studentPhone = process.env.TEST_STUDENT_PHONE || '09120000002';
  const parentPhone = process.env.TEST_PARENT_PHONE || '09120000003';

  const admin = await upsertUser(adminPhone, 'admin', `${TAG} Admin`);
  const student = await upsertUser(studentPhone, 'student', `${TAG} Student`);
  const parent = await upsertUser(parentPhone, 'parent', `${TAG} Parent`);

  await prisma.parentChild.upsert({
    where: { parentId_childId: { parentId: parent.id, childId: student.id } },
    create: { parentId: parent.id, childId: student.id },
    update: {},
  });

  let grade = await prisma.curriculumItem.findFirst({
    where: { type: 'grade', title: 'دهم', parentId: null },
  });
  if (!grade) {
    grade = await prisma.curriculumItem.create({
      data: { type: 'grade', title: 'دهم', gradeKey: '10' },
    });
  }

  let subject = await prisma.curriculumItem.findFirst({
    where: { type: 'subject', title: 'ریاضی', parentId: grade.id },
  });
  if (!subject) {
    subject = await prisma.curriculumItem.create({
      data: { type: 'subject', title: 'ریاضی', parentId: grade.id, gradeKey: '10' },
    });
  }

  const chapterExists = await prisma.curriculumItem.findFirst({
    where: { type: 'chapter', title: 'فصل ۱', parentId: subject.id },
  });
  if (!chapterExists) {
    await prisma.curriculumItem.create({
      data: { type: 'chapter', title: 'فصل ۱', parentId: subject.id, gradeKey: '10' },
    });
  }

  const now = new Date();
  const scheduleStart = new Date(now.getTime() + 60 * 60 * 1000);
  const scheduleEnd = new Date(scheduleStart.getTime() + 2 * 60 * 60 * 1000);

  const existingSchedule = await prisma.scheduleEvent.findFirst({
    where: { title: `${TAG} رویداد` },
  });
  if (!existingSchedule) {
    await prisma.scheduleEvent.create({
      data: {
        title: `${TAG} رویداد`,
        classGroup: 'دهم',
        startAt: scheduleStart,
        endAt: scheduleEnd,
        createdById: admin.id,
      },
    });
  }

  const examStart = new Date(now.getTime() - 5 * 60 * 1000);
  const examEnd = new Date(now.getTime() + 2 * 60 * 60 * 1000);

  let exam = await prisma.managedExam.findFirst({
    where: { title: `${TAG} آزمون` },
  });
  if (!exam) {
    exam = await prisma.managedExam.create({
      data: {
        title: `${TAG} آزمون`,
        audience: 'دهم',
        startAt: examStart,
        endAt: examEnd,
        answerKey: 'ABCD',
        createdById: admin.id,
      },
    });
  } else {
    exam = await prisma.managedExam.update({
      where: { id: exam.id },
      data: { startAt: examStart, endAt: examEnd, answerKey: 'ABCD' },
    });
  }

  await prisma.managedExamEnrollment.upsert({
    where: {
      managedExamId_studentId: { managedExamId: exam.id, studentId: student.id },
    },
    create: { managedExamId: exam.id, studentId: student.id },
    update: {},
  });

  const guardPhone = process.env.TEST_GUARD_PHONE || '09120000004';
  await prisma.user.upsert({
    where: { phone: guardPhone },
    create: {
      phone: guardPhone,
      name: `${TAG} مراقب`,
      role: 'guard',
      userKind: 'staff',
      isVerified: true,
    },
    update: { role: 'guard', userKind: 'staff' },
  });

  await prisma.serviceCatalogItem.upsert({
    where: { code: 'library' },
    create: { code: 'library', title: 'استفاده کتابخانه', defaultPrice: 50000 },
    update: {},
  });

  console.log('seed-uat OK');
  console.log({ adminPhone, studentPhone, parentPhone, guardPhone, examId: exam.id });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
