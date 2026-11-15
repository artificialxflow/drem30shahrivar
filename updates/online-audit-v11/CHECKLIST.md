# بازممیزی پس از v11

**مبنا:** [`../../todo-v11.md`](../../todo-v11.md) · [`../online-audit-2026-11-15/REPORT.md`](../online-audit-2026-11-15/REPORT.md)

## قبل از شروع

- [ ] deploy v11 + `prisma migrate deploy` روی prod
- [ ] backfill major / isTest (در صورت نیاز)

## مسیر UAT سریع

| # | مسیر | انتظار |
|---|------|--------|
| 1 | `/admin/packs` تب تجربی/ریاضی | بدون ناسازگاری رشته پس از backfill |
| 2 | `/admin/exams` | بدون آزمون ناقص جدید؛ UAT مخفی با hideTest |
| 3 | `/student/progress` | پیشرفت کلاس + پیشرفت آزمون |
| 4 | `/student/schedule` | بلوک آزمون‌های فعال |
| 5 | `/parent/dashboard` | نمودار بدون خطای Recharts |
| 6 | زمان آزمون — چیپ ساعت | دقیقه :۰۰ |

## OPS دستی (پس از ممیزی)

- [ ] آزمون ناقص `cmw29os9h000uw9xbtyr36vs6` — حذف یا تکمیل
- [ ] رابطه والد–فرزند آزمایشی
- [ ] آرشیو «آزمون UAT شماره ۱» در صورت باقی‌ماندن

## خروجی

- [ ] `REPORT.md` در همین پوشه با اسکرین و جدول LIVE