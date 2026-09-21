# خلاصه نتایج تست‌ها

تاریخ اجرا: بر اساس زمان اجرای اسکریپت

## ۱. تست استاتیک (test:static)

**وضعیت:** FAIL

**دلیل:** ESLint با ۱۳۰ خطا و ۵۴ هشدار خروج داده است. خطاهای اصلی:
- `@typescript-eslint/no-explicit-any` در فایل‌های متعدد
- چند خطای React (استفاده از ref در render، کامپوننت در حین render، و غیره)
- `prefer-const` و `no-require-imports` در scripts

**خروجی کامل:** [static.log](static.log)

---

## ۲. تست API (test:apis)

**وضعیت:** SKIP (سرور بالا نبود / تایم‌اوت)

برای اجرا: ابتدا `npm run dev`، سپس `npm run test:apis`.  
خروجی را می‌توان در `tests/results/apis.log` ذخیره کرد.

---

## ۳. تست E2E (test:e2e)

**وضعیت:** SKIP (تایم‌اوت یا سرور/env آماده نبود)

پیش‌نیاز: سرور، دیتابیس، BYPASS_PHONE و MASTER_OTP_CODE، و نصب مرورگر (`npx playwright install chromium`).  
بعد از اجرای `npm run test:e2e` گزارش در `tests/results/e2e-report/` و `tests/results/e2e-results.json` ایجاد می‌شود.
