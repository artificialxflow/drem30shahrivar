type PackLike = {
  questionCount?: number | null;
  durationMinutes?: number | null;
  durationOverrideMinutes?: number | null;
};

export type ExamPackValidation = {
  ok: boolean;
  totalQuestions: number;
  totalMinutes: number;
  errors: string[];
};

export function validateExamPacksFromRecords(
  packs: PackLike[],
  options?: { minBooklets?: number },
): ExamPackValidation {
  const errors: string[] = [];
  if (packs.length < (options?.minBooklets ?? 1)) {
    errors.push('حداقل یک بسته سؤال لازم است');
  }
  let totalQuestions = 0;
  let totalMinutes = 0;
  for (const p of packs) {
    const q = Number(p.questionCount) || 0;
    const m = Number(p.durationOverrideMinutes ?? p.durationMinutes) || 0;
    totalQuestions += q;
    totalMinutes += m;
    if (q < 1) errors.push('یکی از بسته‌ها صفر سؤال دارد');
    if (m < 1) errors.push('یکی از بسته‌ها صفر دقیقه دارد');
  }
  if (totalQuestions < 1) errors.push('مجموع سؤال‌ها باید حداقل ۱ باشد');
  if (totalMinutes < 1) errors.push('مجموع زمان باید حداقل ۱ دقیقه باشد');
  return {
    ok: errors.length === 0,
    totalQuestions,
    totalMinutes,
    errors,
  };
}

export function isManagedExamIncomplete(
  packCount: number,
  totalQuestions: number,
  totalMinutes: number,
): boolean {
  return packCount === 0 || totalQuestions < 1 || totalMinutes < 1;
}