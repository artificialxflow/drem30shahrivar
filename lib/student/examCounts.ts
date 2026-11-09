/** آزمون‌های قابل‌توجه در کارت «پیش‌رو»: زمان‌بندی‌شده یا ongoing با امکان شرکت */
export function countStudentUpcomingExams(
  exams: { status: string; canTake?: boolean }[],
): number {
  return exams.filter(
    (e) =>
      e.status === 'scheduled' ||
      (e.status === 'ongoing' && e.canTake !== false),
  ).length;
}
