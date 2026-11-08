# UAT دور دوم — خروجی اسکرین (v7)

دور اول: [`updates/04/uat-audit-full/screenshots/`](../../updates/04/uat-audit-full/screenshots/).

## شواهد prod (بدون seed)

- [`SMOKE-PROD-2026-11-08.log`](SMOKE-PROD-2026-11-08.log)
- [`E2E-RUN-2026-11-08.md`](E2E-RUN-2026-11-08.md)
- [`OPERATOR-NEXT.md`](OPERATOR-NEXT.md)

## پیش‌نیاز Playwright

```bash
npx playwright install chromium
```

## ثبت اسکرین prod/dev

```bash
# لوکال با سرور + لاگین e2e
npm run dev
npx playwright test --config=tests/e2e/playwright.config.ts v7-capture-admin.spec.ts --project=admin

# prod (با OTP/MASTER در env)
set BASE_URL=https://drem.ir
npm run capture:uat-v7
```

فایل‌های PNG این پوشه پس از capture پر می‌شوند.
