import PersianDate from 'persian-date';
import { persianTodaySlash } from '@/lib/admin/dashboardAttention';

/** مقایسه تاریخ شمسی YYYY/MM/DD — اگر a قدیمی‌تر از b باشد true */
export function isPersianDateBefore(a: string, b: string): boolean {
  const norm = (s: string) => s.trim().replace(/-/g, '/');
  return norm(a).localeCompare(norm(b)) < 0;
}

export function persianDateFromNowOffsetDays(offsetDays: number): string {
  const p = new PersianDate().add('day', offsetDays);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${p.year()}/${pad(p.month())}/${pad(p.date())}`;
}

/** کلاس‌های scheduled با تاریخ گذشته → finished */
export async function reconcilePastScheduledClasses(
  prisma: {
    class: {
      findMany: (args: object) => Promise<{ id: string }[]>;
      updateMany: (args: object) => Promise<{ count: number }>;
    };
  },
  limit = 80,
): Promise<number> {
  const today = persianTodaySlash();
  const stale = (await prisma.class.findMany({
    where: { status: 'scheduled' },
    select: { id: true, date: true },
    take: 200,
  })) as { id: string; date: string }[];
  const ids = stale.filter((c) => isPersianDateBefore(c.date, today)).map((c) => c.id).slice(0, limit);
  if (ids.length === 0) return 0;
  const result = await prisma.class.updateMany({
    where: { id: { in: ids } },
    data: { status: 'finished' },
  });
  return result.count;
}