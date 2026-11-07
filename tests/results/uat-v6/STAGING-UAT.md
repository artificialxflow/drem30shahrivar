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

## Smoke

```bash
curl -s https://<staging>/api/health/ready
```

گزارش دستی: [`report-2026-11-07.md`](report-2026-11-07.md)
