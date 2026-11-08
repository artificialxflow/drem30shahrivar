# v7 — کارهای باقی‌مانده (اپراتور)

## انجام‌شده بدون تغییر داده prod (شواهد در این پوشه)

- [`SMOKE-PROD-2026-11-08.log`](SMOKE-PROD-2026-11-08.log) — `operator-staging-v7.mjs --smoke-only` exit **0**
- migrate deploy روی pod (اپراتور) — بدون migration معلق

## Playwright (لوکال یا CI)

```powershell
npx playwright install chromium
# اگر lock: حذف playwright\__dirlock در cache سندباکس
npm run dev
$env:BASE_URL="http://localhost:3000"
$env:MASTER_OTP_CODE="0000"   # فقط اگر ENABLE_DEV_BYPASS در .env.local
npm run test:e2e:v7-uat
npm run test:e2e:v7-roles
npm run capture:uat-v7
```

روی prod فقط با **OTP واقعی** یا staging با bypass؛ seed روی production **ممنوع** مگر `SEED_UAT_ALLOW=true` و تأیید صریح.

## COPILOT A1–A5

| ID | خودکار | دستی / env |
|----|--------|------------|
| A3 | `npm run smoke:copilot-a3` — **PASS prod 2026-11-08** | — |
| A1 | — | `/admin/settings/ai` ذخیره · mask · تست اتصال · `GAPGPT_*` در Runflare |
| A2 | — | `/admin/faq` CRUD + embed |
| A4 | — | `/admin/progress` analyze |
| A5 | — | `/admin/ai` chat واقعی |

## Env prod (فقط پنل — بدون commit)

- `RAG_ENABLED` — smoke prod: **true** (2026-11-08)
- FAQ / chunk بیشتر — بررسی دستی در FAQ و ingest
