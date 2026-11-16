# TODO v12 — پس از UX Audit 2026-11-16

ادامه [`todo-v11.md`](todo-v11.md) · بعدی: [`todo-v13.md`](todo-v13.md) (UX Follow-up 2026-11-16) · منبع: [`updates/ux-audit-2026-11-16/UX-AUDIT-REPORT.md`](updates/ux-audit-2026-11-16/UX-AUDIT-REPORT.md)

**تصمیم محصول:** تقویم **copy_first**؛ تقویم شمسی در v12-4.

| فاز | عنوان | اولویت | وضعیت |
|-----|--------|--------|--------|
| v12-0 … v12-3b | پایه UX | P0–P2 | ✅ |
| **v12-2.5b** | ویزارد/پیش‌نویس | P1 | ✅ |
| **v12-2.7b** | منو + attention | P1 | ✅ |
| **v12-4** | تقویم، جستجو، موبایل | P2 | ✅ |
| **v12-5** | ممیزی live | P2 | ✅ (چک‌لیست + E2E؛ مقایسه دستی prod) |
| **v12-3** | تأیید حساس + submit lock | P2 | ✅ |

---

## معیار پذیرش (DoD)

| # | معیار | انجام |
|---|--------|--------|
| D1–D7 | داشبورد عملیاتی، داده واقعی، ویزارد | [x] |
| D8 | موبایل ۳۹۰px بدون overflow | [x] E2E `v12-mobile.spec.ts` |
| D9 | منوی آکاردئون | [x] |
| D10 | dismiss attention | [x] |

---

## v12-4 — تکمیل‌شده

- [x] تقویم شمسی MVP: `ScheduleEventCalendar` + انتخاب روز روی `schedule/page`
- [x] تاریخ شمسی در افزودن رویداد: `IranDateTimeField`
- [x] جستجوی سراسری: `AdminGlobalSearch` + `GET /api/admin/search`
- [x] جدول progress موبایل: کارت‌های `md:hidden`
- [x] E2E viewport 390px: `tests/e2e/v12-mobile.spec.ts`
- [x] حذف `AdminTopNav.tsx`

---

## v12-5 — ممیزی live

- [x] چک‌لیست: [`updates/ux-audit-2026-11-16/UAT-CHECKLIST-v12.md`](updates/ux-audit-2026-11-16/UAT-CHECKLIST-v12.md)
- [x] جدول مقایسه اسکرین‌شات (در چک‌لیست)
- [x] smoke: `tests/e2e/v12-roles-smoke.spec.ts` (+ تست‌های v7 نقش‌ها)
- [x] `meta.latencyMs` روی stats + E2E

**باقی دستی:** کنار هم گذاشتن PNGهای گزارش با prod واقعی.

---

## v12-3 — جریان‌های حساس

- [x] تأیید بدهکار حسابداری
- [x] تأیید ثبت پرداخت قسط (modal)
- [x] تأیید ورود/خروج/مراجع حضور و غیاب + `useSubmitLock`
- [x] double-submit: قفل در attendance، accounting payment، schedule save/delete، exams (قبلی)

---

## v12-2.5b — تست

- [x] E2E API draft → PATCH scheduled (`v12-api.spec.ts`)
- [ ] E2E UI کامل publish با بسته → [`todo-v13.md`](todo-v13.md) v13-3 (پیش‌نویس در `v13-exam-publish.spec.ts`)

---

## فایل‌های کلیدی v12-4+

| موضوع | مسیر |
|--------|------|
| جستجو | `components/admin/AdminGlobalSearch.tsx`, `app/api/admin/search/route.ts` |
| تقویم رویداد | `components/admin/ScheduleEventCalendar.tsx`, `app/admin/schedule/page.tsx` |
| submit lock | `lib/hooks/useSubmitLock.ts` |
| UAT | `updates/ux-audit-2026-11-16/UAT-CHECKLIST-v12.md` |