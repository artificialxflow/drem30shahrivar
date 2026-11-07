import prisma from '@/lib/prisma';
import {
  answerKeyJsonToLegacyString,
  mergePackAnswerKeys,
  questionCountFromKey,
} from '@/lib/managedExam/answerKey';

export async function getManagedExamGrading(examId: string) {
  const exam = await prisma.managedExam.findUnique({
    where: { id: examId },
    include: {
      examPacks: {
        orderBy: { sortOrder: 'asc' },
        include: { questionPack: true },
      },
    },
  });
  if (!exam) return null;

  const packSources = exam.examPacks.map((ep) => ({
    answerKeyJson: ep.questionPack.answerKeyJson,
    questionCount: ep.questionPack.questionCount,
  }));
  const mergedJson = mergePackAnswerKeys(packSources);
  const totalFromPacks = exam.examPacks.reduce((s, ep) => s + (ep.questionPack.questionCount || 0), 0);
  const questionCount =
    totalFromPacks ||
    questionCountFromKey(mergedJson, exam.answerKey) ||
    exam.answerKey?.trim().length ||
    0;
  const legacyKey =
    Object.keys(mergedJson).length > 0
      ? answerKeyJsonToLegacyString(mergedJson)
      : exam.answerKey;

  return { exam, mergedJson, questionCount, legacyKey };
}
