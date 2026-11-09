# v7 — کارهای باقی‌مانده (اپراتور)

## انجام‌شده بدون تغییر داده prod (شواهد در این پوشه)

- [`SMOKE-PROD-2026-11-08.log`](SMOKE-PROD-2026-11-08.log) — `operator-staging-v7.mjs --smoke-only` exit **0**
- migrate deploy روی pod (اپراتور) — بدون migration معلق

## Playwright (لوکال یا CI)

```powershell
# Windows + Cursor sandbox: مرورگر را خارج از temp نصب کنید (جلوگیری از lock/ENOENT روی __dirlock)
$env:PLAYWRIGHT_BROWSERS_PATH="$env:USERPROFILE\.cache\ms-playwright"
New-Item -ItemType Directory -Force -Path $env:PLAYWRIGHT_BROWSERS_PATH | Out-Null
npx playwright install chromium
# فقط یک ترمینال — نصب موازی باعث ENOENT روی __dirlock می‌شود
# اگر lock قدیمی: Remove-Item -Recurse -Force ...\playwright\__dirlock
npm run dev
$env:BASE_URL="http://localhost:3000"
$env:MASTER_OTP_CODE="0000"   # فقط اگر ENABLE_DEV_BYPASS در .env.local
npm run test:e2e:v7-uat
npm run test:e2e:v7-roles
npm run capture:uat-v7
```

روی prod فقط با **OTP واقعی**؛ seed روی production **ممنوع** مگر `SEED_UAT_ALLOW=true` و تأیید صریح.

**UAT مرورگر سه نقش (بدون Playwright):** [`tests/BROWSER-UAT-v7-ROLES.md`](../../BROWSER-UAT-v7-ROLES.md)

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
