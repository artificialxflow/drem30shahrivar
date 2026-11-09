# محیط UAT — drem.ir (v8)

## حساب‌ها

| نقش | حداقل | یادداشت |
|-----|--------|---------|
| **admin** | ۲ | یکی برای تغییر نقش/داده؛ یکی برای smoke بدون demote حساب اصلی |
| **student** | ۱ | شمارهٔ اختصاصی UAT؛ **نقش باید `student` باشد**، نه admin |
| **parent** | ۱ | اختیاری برای v8-12 |

## قبل از UAT

1. `git push` + deploy آخرین build
2. `npx prisma migrate deploy` (migration `20261109120000_study_plan_advisor`)
3. smoke: `GET /api/health/ready`, `/api/ai/health`, `/api/webrtc/health` → 200

## نقش حساب دانش‌آموز تست

- در `/admin/users` فیلتر «دانش‌آموز» بزنید؛ اگر کاربر UAT در لیست نیست یا نقش **مدیر** دارد، با **admin دوم** نقش را `student` کنید.
- UI از v8-10 هنگام فیلتر student و وجود admin در نتایج، **هشدار زرد** نشان می‌دهد.

## timezone

- برای UAT-07 ترجیحاً timezone مرورگر **Asia/Tehran** (نه Chicago workaround).
- ورود زمان فقط از picker شمسی/تهران در فرم آزمون.

## اسکرین‌شات

مسیر: [`screenshots/`](./screenshots/) — نام‌گذاری `YYYY-MM-DD__role__صفحه-عرض.png`
