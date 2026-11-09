# UAT دور دوم — v7

ادامهٔ [`REPORT.md`](REPORT.md) · چک‌لیست [`todo-v7.md`](../../../todo-v7.md).

## اپراتور prod

| زمان | دستور | نتیجه |
|------|--------|--------|
| 2026-11-08 | `npx prisma migrate deploy` (pod) | **No pending** |
| 2026-11-08 | `BASE_URL=https://drem.ir npm run smoke:health` (pod) | ۳× OK JSON |
| 2026-11-08 | `operator-staging-v7.mjs --smoke-only` (agent) | **exit 0** — لاگ: [`tests/results/uat-v7/SMOKE-PROD-2026-11-08.log`](../../../tests/results/uat-v7/SMOKE-PROD-2026-11-08.log) |

نمونه `/api/ai/health` (2026-11-08):

- `aiEnabled: true` · `activeProvider: gapgpt` · `ragEnabled: true` · `pgvector: true` · `ragChunkCount: 2`

## Smoke خودکار در ریپو

```bash
BASE_URL=https://drem.ir node scripts/operator-staging-v7.mjs --smoke-only
BASE_URL=https://drem.ir npm run smoke:ai-leak
BASE_URL=https://drem.ir npm run smoke:copilot-a3   # COPILOT A3
```

## re-UAT UI (نیاز Playwright)

| دستور | وضعیت 2026-11-08 |
|--------|------------------|
| `npm run test:e2e:v7-uat` | **اجرا نشد** — Chromium/headless-shell نصب ناقص روی agent Windows |
| `npm run test:e2e:v7-roles` | همان |
| `npm run capture:uat-v7` | همان · PNG در `tests/results/uat-v7/` خالی |

جزئیات: [`tests/results/uat-v7/E2E-RUN-2026-11-08.md`](../../../tests/results/uat-v7/E2E-RUN-2026-11-08.md) · [`OPERATOR-NEXT.md`](../../../tests/results/uat-v7/OPERATOR-NEXT.md)

## COPILOT A1–A5

| ID | prod/staging |
|----|----------------|
| A3 | **PASS** (`smoke:copilot-a3`) |
| A1 | باز — settings/ai دستی |
| A2 | باز — FAQ |
| A4 | باز — progress analyze |
| A5 | باز — admin/ai chat |

## نقش‌ها

| نقش | UAT دستی prod | e2e ریپو |
|-----|----------------|----------|
| student | ✅ [`updates/04/student/REPORT.md`](../student/REPORT.md) — STU-01..03 در کد 2026-11-08 | spec موجود · سبز باز |
| parent | گزارش [`updates/04/parents/REPORT.md`](../parents/REPORT.md) · `ragCitations` analyze باز | spec موجود |
| guard | باز | spec موجود |

## هدف امتیاز

Stability ≥85 · UX ≥85 — پس از capture + re-UAT دستی.
