# UAT دانش‌آموز — پس از آزمون جدید (v8-11)

**پیش‌نیاز:** UAT-06 PASS — آزمون با عنوان مشخص در `/admin/exams` ثبت شده و دانش‌آموز تست در مخاطب است.

## مراحل

1. ورود با حساب **student** (نه admin) — ر. [`UAT-ENV.md`](./UAT-ENV.md)
2. `/student/exams` — آزمون جدید در لیست «پیش‌رو» یا «فعال»
3. **شروع** — Network: `PATCH` progress → **200** (نه 500)
4. صفحهٔ سؤال — PDF یا پیام «فایل PDF موجود نیست»
5. انتخاب پاسخ‌ها → **ارسال**
6. لیست آزمون: وضعیت «ارسال‌شده» / نمره
7. `/student/dashboard` و `/student/progress` — KPI با آخرین آزمون هم‌خوان

## اسکرین (۳۶۰ / ۷۶۸ / ۱۲۸۰)

- `student__exams-*`
- `student__dashboard-stable-*` (اختیاری پس از ارسال)
- `student__progress-stable-*`

## شکست رایج

| علامت | اقدام |
|-------|--------|
| آزمون در لیست نیست | بازهٔ زمانی، مخاطب، deploy v8-7 |
| PATCH 500 | لاگ سرور + retest پس از deploy |
| 0% در progress | صفحه refresh سخت؛ بررسی API progress |
