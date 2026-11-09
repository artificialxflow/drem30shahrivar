# TODO v7 — تکمیل پروژه (کد) + پیوست اپراتور

ادامهٔ [`todo-v6.md`](todo-v6.md).

**گزارش‌های UAT:** [`updates/04/uat-audit-full/`](updates/04/uat-audit-full/) · [`student`](updates/04/student/REPORT.md) · [`parents`](updates/04/parents/REPORT.md)

**اصول تیک کد:** `[x]` وقتی تغییر در ریپو merge-ready است؛ تأیید روی سرور = کار شما (پیوست B).

---

## هسته — تکمیل کد

### v7-1 ادمین (از REPORT.md)

| ID | وضعیت |
|----|--------|
| UAT-01 packs فیلتر | [x] |
| UAT-02 exams hydration | [x] جزئی — بازبینی روی سرور |
| UAT-03 settings breadcrumb | [x] |
| UAT-04 mask کلید AI | [x] |
| UAT-05 منو | [x] v7-3 |
| UAT-06 آزمون ناقص | [x] |

### v7-4b دانش‌آموز (STU)

| ID | وضعیت |
|----|--------|
| STU-01 شمارنده آزمون داشبورد | [x] |
| STU-02 schedule empty + CTA | [x] |
| STU-03 progress تب‌های empty | [x] |
| STU-04 امنیت UI / بدون تست analyze در کنسول | [x] بنر `admin_denied` · متن مشاور · `capabilities` در `/api/auth/me` |

**بک‌لاگ محصول (اختیاری P2):** اتصال `schedule` به `topic_progress`.

### v7-4c والد (PAR)

| ID | وضعیت |
|----|--------|
| PAR-01 هدر فرزند از API | [x] |
| PAR-02 شفاف‌سازی تحلیل AI + `studentId` در analyze | [x] |
| PAR-02 دکمه disabled بدون فرزند | [x] |
| PAR-04 ریدایرکت ادمین + بنر (بدون تست 403 دستی) | [x] |
| P4 پیش‌نمایش فیلتر وقتی فرزند نیست | [x] |

**بک‌لاگ P2:** لینک accounting → جزئیات کاربر؛ نام‌گذاری منو §۵ گزارش ادمین.

### v7-5 AI (کد)

| مورد | وضعیت |
|------|--------|
| A3 smoke | [x] در ریپو |
| قرارداد `ragCitations` analyze/advise | [x] |
| اعتبارسنجی والد→فرزند در `POST /api/ai/analyze` | [x] |

---

## پیوست A — شما: push و deploy

- [ ] commit + push (درخواست خودتان)
- [ ] deploy Runflare → `drem.ir`
- [ ] در صورت migration جدید: `npx prisma migrate deploy` روی pod
- [ ] smoke: `BASE_URL=https://drem.ir node scripts/operator-staging-v7.mjs --smoke-only`

**Playwright لوکال:** خارج از محدوده — تست شما روی سرور با مرورگر.

---

## پیوست B — شما: UAT مرورگر سه نقش

دستورالعمل کامل: [`tests/BROWSER-UAT-v7-ROLES.md`](tests/BROWSER-UAT-v7-ROLES.md)

**ترتیب:** ادمین → دانش‌آموز → والد → اسکرین در `updates/04/*/screenshots/`

---

## پیوست C — شما: COPILOT دستی (ادمین روی سرور)

- [ ] A1 settings/ai  
- [ ] A2 FAQ  
- [ ] A4 progress analyze  
- [ ] A5 admin/ai chat  

---

## تعریف «پروژه v7 از نظر کد»

همهٔ ردیف‌های **هسته** با `[x]` — انجام شده (۲۰۲۶-11-09).

بستن محصول روی prod = پیوست A + B (+ C برای AI کامل).

---

*آخرین به‌روزرسانی: 2026-11-09 — STU-04، PAR-04، PAR-02 شفاف‌سازی؛ تفکیک هسته/پیوست*
