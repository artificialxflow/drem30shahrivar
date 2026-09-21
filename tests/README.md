# تست‌های پروژه DREM

## ساختار

```
tests/
├── scripts/           # اسکریپت‌های قابل اجرا
│   ├── check-static.js   # lint + tsc + build
│   ├── check-apis.js     # چک APIهای عمومی
│   └── run-all.js        # اجرای همه چک‌ها
├── e2e/               # تست E2E با Playwright
│   ├── playwright.config.ts
│   ├── auth.setup.ts     # لاگین برای تست‌ها
│   ├── login.spec.ts
│   ├── admin.spec.ts
│   ├── student.spec.ts
│   └── parent.spec.ts
├── results/           # خروجی و گزارش تست‌ها
│   ├── summary.md       # خلاصه وضعیت
│   ├── static.log       # خروجی test:static
│   ├── apis.log         # خروجی test:apis
│   ├── e2e.log          # خروجی test:e2e
│   ├── e2e-report/      # گزارش HTML Playwright
│   └── e2e-results.json # نتایج JSON Playwright
├── CHECKLIST.md       # چک‌لیست دستی
└── README.md
```

## اجرای تست‌ها

### ۱. تست‌های استاتیک (بدون نیاز به سرور)
```bash
npm run test:static
```
اجرای lint، TypeScript و build.

### ۲. چک APIها (نیاز به سرور بالا)
```bash
npm run dev   # در ترمینال دیگر
npm run test:apis
```
چک `/api/webrtc/health` و `/api/webrtc/test-server`.

### ۳. تست E2E (نیاز به سرور و دیتابیس)
```bash
npm run dev   # در ترمینال دیگر
npm run test:e2e
```

**پیش‌نیاز برای E2E:**
- `BYPASS_PHONE` و `MASTER_OTP_CODE` در `.env` برای لاگین تستی
- دیتابیس (Prisma migrate deploy انجام شده)
- سرور روی پورت 3000 (یا `BASE_URL`)

### ۴. همه چک‌ها
```bash
npm run test:all
```
ابتدا static، سپس APIs. سرور باید برای فاز دوم بالا باشد.

## متغیرهای محیطی تست

| متغیر | توضیح | پیش‌فرض |
|-------|-------|---------|
| BASE_URL | آدرس سرور | http://localhost:3000 |
| BYPASS_PHONE | شماره برای ورود تستی | 09126723365 |
| MASTER_OTP_CODE | کد OTP برای bypass | 0000 |

## چک‌لیست دستی

برای صفحاتی که E2E پوشش نمی‌دهد، [CHECKLIST.md](CHECKLIST.md) را استفاده کنید.
