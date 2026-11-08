/** فرمت تاریخ برای نمایش client-only (جلوگیری از hydration mismatch). */
export function formatDateTimeFa(iso: string): string {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleString('fa-IR', { timeZone: 'Asia/Tehran' });
  } catch {
    return iso;
  }
}
