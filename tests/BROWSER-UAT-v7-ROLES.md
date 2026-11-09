# UAT مرورگر v7 — سه نقش (بعد از deploy)

**محیط:** `https://drem.ir` (یا staging شما)  
**اسکرین:** full-page · نام فایل: `YYYY-MM-DD__{role}__{slug}__view.png`  
**حریم:** شماره/OTP/کلید API در تصویر ماسک یا حذف شود.

> تست امنیت نقش: برای رد دسترسی ادمین **فقط** URL `/admin/dashboard` را باز کنید؛ منتظر بنر زرد «دسترسی به پنل ادمین مجاز نیست» باشید. از `POST /api/ai/analyze` در کنسول دانش‌آموز تست نکنید — به‌جای آن `GET /api/auth/me` و فیلد `capabilities` را ببینید.

---

## ۰ — قبل از شروع

1. خروج از همهٔ نقش‌ها (یا مرورگر ناشناس جدا برای هر نقش).
2. پوشهٔ ذخیره: `updates/04/uat-audit-full/screenshots/` (ادمین) · `updates/04/student/screenshots/` · `updates/04/parents/screenshots/`.

---

## ۱ — نقش ادمین

**ورود:** `/login` → OTP ادمین.

| # | مسیر | چک |
|---|------|-----|
| A1 | `/admin/dashboard` | کارت‌ها، نمودار، بدون خطای قرمز کنسول |
| A2 | `/admin/packs` | تب رشته‌ها — پیام خالی با جدول **هم‌خوان** |
| A3 | `/admin/exams` | بدون hydration `#418` در کنسول |
| A4 | `/admin/settings/ai` | breadcrumb بدون لینک شکسته به `/admin/settings`؛ کلید **ماسک** |
| A5 | `/admin/exams` → جزئیات یک آزمون | بج «ناقص» اگر ۰ سؤال |
| A6 | `/admin/faq` | لیست + فرم (ذخیره در صورت مجاز) |
| A7 | `/admin/progress` | تحلیل هوشمند (در صورت کلید AI) |
| A8 | `/admin/ai` | یک پیام چت تست |
| A9 | `/admin/schedules` ، `/admin/attendance` ، `/admin/accounting` | بارگذاری 200 |

**اسکرین پیشنهادی:** dashboard · packs (تب ریاضی) · exams · settings-ai · exam-detail

---

## ۲ — نقش دانش‌آموز

**ورود:** خروج ادمین → `/login` → OTP دانش‌آموز.

| # | مسیر | چک |
|---|------|-----|
| S1 | `/student/dashboard` | «آزمون‌های پیش‌رو» = تعداد منطقی vs `/student/exams` |
| S2 | `/student/exams` | فهرست ongoing/finished؛ شروع آزمون **فقط اگر عمداً می‌خواهید attempt بسازید** |
| S3 | `/student/schedule` | empty state + دکمه‌ها |
| S4 | `/student/progress` | سه تب — empty جدا اگر کلاس نیست |
| S5 | مشاور روی dashboard | یک سؤال عمومی → پاسخ فارسی |
| S6 | `/admin/dashboard` | برگشت به student + بنر `admin_denied` |
| S7 | DevTools → Network: `GET /api/auth/me` | `capabilities.aiAnalyze: false` |

**اسکرین:** S1–S5 هر صفحه · S6 بنر · S5 قبل/بعد مشاور

---

## ۳ — نقش والد

**ورود:** خروج → `/login` → OTP والد.

| # | مسیر / عمل | چک |
|---|------------|-----|
| P1 | `/parent/dashboard` | هدر «فرزند فعال» از API (نه نام ثابت) |
| P2 | افزودن فرزند | شماره در UI؛ قبل از submit تأیید خودتان |
| P3 | کارت شفاف‌سازی AI | متن دادهٔ ارسالی قبل از تحلیل |
| P4 | تحلیل هوشمند | پاسخ + `ragCitations` در صورت RAG |
| P5 | فیلتر ماه/فصل/سال | با فرزند متصل |
| P6 | `/admin/dashboard` | برگشت + بنر |
| P7 | دکمه تحلیل بدون فرزند | غیرفعال |

**اسکرین:** dashboard · add-child form · disclaimer · analyze after · admin_denied

---

## ۴ — بعد از UAT

- فایل‌ها را در پوشه‌های بالا قرار دهید.
- جدول Pass/Fail در `REPORT.md` هر نقش را به‌روز کنید.
- smoke اختیاری روی سرور:  
  `BASE_URL=https://drem.ir node scripts/operator-staging-v7.mjs --smoke-only`
