# UAT دور دوم — v7 (پس از fixهای 2026-11-08)

ادامهٔ [`REPORT.md`](REPORT.md) · چک‌لیست [`todo-v7.md`](../../../todo-v7.md).

## اپراتور prod (pod deploy)

| زمان | دستور | نتیجه |
|------|--------|--------|
| 2026-11-08 | `npx prisma migrate deploy` | 11 migration · **No pending** |
| 2026-11-08 | `BASE_URL=https://drem.ir npm run smoke:health` | webrtc **OK JSON** · `health/ready` + `ai/health` **HTML صفحه login** (build قدیمی بدون whitelist middleware / اسکریپت قدیمی) |

**اقدام:** deploy آخرین ریپو (شامل `middleware.ts` + `scripts/smoke-health.mjs`) و دوباره:

```bash
BASE_URL=https://drem.ir npm run smoke:health
# یا
BASE_URL=https://drem.ir node scripts/operator-staging-v7.mjs --smoke-only
```

انتظار: سه endpoint با `200` و بدنهٔ JSON (`success: true`).

## نقش‌ها (دور دوم)

| نقش | وضعیت | یادداشت |
|-----|--------|---------|
| admin | باز | re-UAT پس از deploy |
| student | باز | `npm run test:e2e:v7-roles` |
| parent | باز | e2e dashboard |
| guard | باز | نیاز `TEST_GUARD_PHONE` در e2e |

## هدف امتیاز

Stability ≥85 · UX ≥85 (مثل گزارش اول).
