# UAT v6 — staging (اپراتور)

## پیش‌نیاز

```bash
npx prisma migrate deploy
npm run seed:uat
```

## اسکرین P0 (ذخیره در همین پوشه)

| فایل پیشنهادی | مسیر |
|---------------|------|
| `ui-packs.png` | `/admin/packs` |
| `ui-exams.png` | `/admin/exams` |
| `ui-student-exam.png` | `/student/exams` |
| `ui-schedules.png` | `/admin/schedules` |
| `ui-attendance.png` | `/admin/attendance` |

## اتوماسیون (لوکال یا staging)

```bash
# migrate + seed + smoke (نیاز DATABASE_URL)
npm run staging:v6

# اسکرین P0 — سرور باید بالا باشد + login e2e
npm run capture:uat-v6

# بدون خطای کنسول روی مسیرهای P0
npm run test:e2e:v6
```

## Smoke

```bash
curl -s https://<staging>/api/health/ready
# یا
BASE_URL=https://<staging> npm run smoke:health
```

گزارش دستی: [`report-2026-11-07.md`](report-2026-11-07.md)
