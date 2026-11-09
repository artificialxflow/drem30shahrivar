/** آزمون‌های پیش‌رو: زمان‌بندی‌شده یا ongoing هنوز ارسال نشده */
export function countStudentUpcomingExams(
  exams: { status: string; hasSubmitted?: boolean; canTake?: boolean }[],
): number {
  return exams.filter(
    (e) =>
      e.status === 'scheduled' ||
      (e.status === 'ongoing' && !e.hasSubmitted && e.canTake !== false),
  ).length;
}
