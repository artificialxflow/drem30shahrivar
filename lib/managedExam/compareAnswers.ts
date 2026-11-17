import type { AnswerKeyJson } from '@/lib/managedExam/answerKey';

export type QuestionCompareRow = {
  questionNumber: number;
  studentOption: number | null;
  correctOption: number | null;
  isCorrect: boolean | null;
};

export function buildAnswerCompare(
  mergedKey: AnswerKeyJson,
  studentAnswers: AnswerKeyJson,
): QuestionCompareRow[] {
  const indices = Object.keys(mergedKey)
    .map(Number)
    .filter((n) => Number.isFinite(n))
    .sort((a, b) => a - b);
  return indices.map((q) => {
    const correct = mergedKey[String(q)] ?? null;
    const student = studentAnswers[String(q)] ?? null;
    const isCorrect =
      correct != null && student != null ? correct === student : student != null ? false : null;
    return {
      questionNumber: q,
      studentOption: student,
      correctOption: correct,
      isCorrect,
    };
  });
}