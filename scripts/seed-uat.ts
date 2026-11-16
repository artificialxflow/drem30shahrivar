/**
 * Seed دادهٔ UAT برای dev/staging — نه production.
 * اجرا: npm run seed:uat
 * env: TEST_ADMIN_PHONE, TEST_STUDENT_PHONE, TEST_PARENT_PHONE
 */
import prisma from '../lib/prisma';
import {
  answerKeyJsonToLegacyString,
  mergePackAnswerKeys,
} from '../lib/managedExam/answerKey';

const TAG = 'UAT-V5';
const V6_TAG = 'UAT-V6';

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

  const expSubjects = ['زیست‌شناسی', 'شیمی', 'ریاضی'];
  for (const title of expSubjects) {
    const existing = await prisma.curriculumItem.findFirst({
      where: { type: 'subject', title, parentId: grade.id },
    });
    const subj =
      existing ??
      (await prisma.curriculumItem.create({
        data: { type: 'subject', title, parentId: grade.id, gradeKey: '10', major: 'تجربی' },
      }));
    const chExists = await prisma.curriculumItem.findFirst({
      where: { type: 'chapter', title: 'فصل ۱ — دفترچه ۱', parentId: subj.id },
    });
    if (!chExists) {
      await prisma.curriculumItem.create({
        data: {
          type: 'chapter',
          title: 'فصل ۱ — دفترچه ۱',
          parentId: subj.id,
          gradeKey: '10',
          major: 'تجربی',
        },
      });
    }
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

  const v6Pack1Title = `${V6_TAG} زیست دفترچه۱`;
  const v6Pack2Title = `${V6_TAG} شیمی دفترچه۲`;
  let pack1 = await prisma.questionPack.findFirst({ where: { title: v6Pack1Title } });
  if (!pack1) {
    pack1 = await prisma.questionPack.create({
      data: {
        title: v6Pack1Title,
        grade: 'دهم',
        lesson: 'زیست',
        major: 'تجربی',
        questionCount: 2,
        durationMinutes: 12,
        answerKeyJson: { '1': 1, '2': 2 },
      },
    });
  } else {
    pack1 = await prisma.questionPack.update({
      where: { id: pack1.id },
      data: {
        questionCount: 2,
        answerKeyJson: { '1': 1, '2': 2 },
      },
    });
  }

  let pack2 = await prisma.questionPack.findFirst({ where: { title: v6Pack2Title } });
  if (!pack2) {
    pack2 = await prisma.questionPack.create({
      data: {
        title: v6Pack2Title,
        grade: 'دهم',
        lesson: 'شیمی',
        major: 'تجربی',
        questionCount: 2,
        durationMinutes: 15,
        answerKeyJson: { '1': 3, '2': 4 },
      },
    });
  } else {
    pack2 = await prisma.questionPack.update({
      where: { id: pack2.id },
      data: {
        questionCount: 2,
        answerKeyJson: { '1': 3, '2': 4 },
      },
    });
  }

  const mergedKey = mergePackAnswerKeys([
    { answerKeyJson: pack1.answerKeyJson, questionCount: pack1.questionCount },
    { answerKeyJson: pack2.answerKeyJson, questionCount: pack2.questionCount },
  ]);
  const derivedAnswerKey = answerKeyJsonToLegacyString(mergedKey);

  let v6Exam = await prisma.managedExam.findFirst({ where: { title: `${V6_TAG} آزمون دو بسته` } });
  if (!v6Exam) {
    v6Exam = await prisma.managedExam.create({
      data: {
        title: `${V6_TAG} آزمون دو بسته`,
        audience: 'دهم',
        startAt: examStart,
        endAt: examEnd,
        answerKey: derivedAnswerKey,
        multiBooklet: true,
        createdById: admin.id,
      },
    });
  } else {
    v6Exam = await prisma.managedExam.update({
      where: { id: v6Exam.id },
      data: {
        startAt: examStart,
        endAt: examEnd,
        answerKey: derivedAnswerKey,
        multiBooklet: true,
      },
    });
  }

  await prisma.managedExamPack.deleteMany({ where: { managedExamId: v6Exam.id } });
  await prisma.managedExamPack.createMany({
    data: [
      {
        managedExamId: v6Exam.id,
        questionPackId: pack1.id,
        sortOrder: 0,
        bookletIndex: 1,
      },
      {
        managedExamId: v6Exam.id,
        questionPackId: pack2.id,
        sortOrder: 1,
        bookletIndex: 2,
      },
    ],
  });

  await prisma.managedExamEnrollment.upsert({
    where: {
      managedExamId_studentId: { managedExamId: v6Exam.id, studentId: student.id },
    },
    create: { managedExamId: v6Exam.id, studentId: student.id },
    update: {},
  });

  const v13WizardTitle = 'UAT-V13 ویزارد بسته';
  let v13Pack = await prisma.questionPack.findFirst({ where: { title: v13WizardTitle } });
  if (!v13Pack) {
    v13Pack = await prisma.questionPack.create({
      data: {
        title: v13WizardTitle,
        grade: 'دهم',
        lesson: 'فیزیک',
        major: 'تجربی',
        questionCount: 5,
        durationMinutes: 20,
        answerKeyJson: { '1': 1, '2': 2, '3': 3, '4': 4, '5': 5 },
      },
    });
  }

  console.log('seed-uat OK');
  console.log({
    adminPhone,
    studentPhone,
    parentPhone,
    guardPhone,
    examId: exam.id,
    v6ExamId: v6Exam.id,
    v6PackIds: [pack1.id, pack2.id],
    v6AnswerKey: derivedAnswerKey,
    v6QuestionCount: 4,
    v13WizardPackId: v13Pack.id,
    v13WizardPackTitle: v13WizardTitle,
  });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
