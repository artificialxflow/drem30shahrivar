# TODO v12 — پس از UX Audit 2026-11-16

ادامه [`todo-v11.md`](todo-v11.md)

**منبع:** [`updates/ux-audit-2026-11-16/UX-AUDIT-REPORT.md`](updates/ux-audit-2026-11-16/UX-AUDIT-REPORT.md)

**هدف:** داشبورد پاسخ‌محور، اعتماد به KPI، ناوبری منسجم، ویزارد آزمون، کلاس و گزارش پیشرفت

**تصمیم محصول v12:**
- تقویم: **copy_first** — «رویدادهای مدرسه»؛ تقویم شمسی در **v12-4**

| فاز | عنوان | اولویت | وضعیت |
|-----|--------|--------|--------|
| v12-0 | خط مبنا + DoD | — | ✅ |
| v12-1 | معنا و اعتماد | P0 | ✅ |
| v12-2 | داشبورد پاسخ‌محور | P1 | ✅ |
| v12-2.5 | آزمون + کلاس | P1 | ✅ |
| v12-2.7 | IA ناوبری | P1 | ✅ |
| v12-3 | جریان‌ها + حساس | P2 | ✅ |
| v12-4 | a11y + تقویم | P2 | بک‌لاگ |

---

## معیار پذیرش (DoD v12)

| # | معیار | فاز | انجام |
|---|--------|-----|--------|
| D1 | مدیر از داشبورد بفهمد امروز چه کاری لازم است | v12-2 | [x] |
| D2 | هیچ trend ثابت در KPI نیست | v12-1 | [x] |
| D3 | عنوان بخش با داده واقعی یکی است | v12-1 | [x] |
| D4 | KPI/هشدار به مقصد فیلترشده می‌رود | v12-2 | [x] |
| D5 | loading / empty / error / retry جدا هستند | v12-1 | [x] |
| D6 | فیلتر نمودار داده را تغییر می‌دهد | v12-1 | [x] |
| D7 | ویزارد آزمون + readiness بدون بن‌بست | v12-2.5 | [x] |
| D8 | موبایل ۳۹۰px بدون overflow غیرضروری | v12-4 | [ ] UAT |

---

## v12-0 — خط مبنا

- [x] `todo-v12.md`
- [x] لینک از `todo-v11.md`
- [x] ماتریس DoD

---

## v12-1 — معنا و اعتماد (P0)

### Backend

- [x] `lib/admin/dashboardStats.ts`
- [x] `lib/admin/dashboardAttention.ts`
- [x] بازنویسی `app/api/admin/stats/route.ts`
- [x] `GET /api/admin/exams/readiness`

### Frontend

- [x] `components/admin/AdminDataState.tsx`
- [x] `app/admin/dashboard/page.tsx`
- [x] حذف roadmap از `app/admin/schedule/page.tsx`

### Test

- [x] `tests/e2e/v12-dashboard.spec.ts`

---

## v12-2 — داشبورد پاسخ‌محور (P1)

- [x] `today` + `attention` در stats API
- [x] چیدمان داشبورد + CTA + KPI کلیک‌پذیر
- [x] E2E مسیر KPI

---

## v12-2.5 — آزمون + کلاس (P1)

- [x] comment وضعیت `draft` در schema
- [x] POST draft + PATCH در exams API
- [x] `ExamReadinessBanner` + `ExamCreateWizard`
- [x] sort کلاس در API + UI حذف ایمن
- [x] `tests/e2e/v12-api.spec.ts`, `v12-exam-wizard.spec.ts`

---

## v12-2.7 — IA ناوبری (P1)

- [x] `lib/admin/adminNavGroups.ts`
- [x] `AdminLayout` گروه‌بندی؛ حذف `AdminTopNav` از layout
- [x] `AdminBreadcrumb` فارسی
- [x] «رویدادهای مدرسه»
- [x] smoke در `admin.spec.ts`

---

## v12-3 — جریان‌ها + حساس (P2)

- [x] فیلتر `app/api/admin/progress/route.ts` + UI
- [x] تأیید ثبت بدهکار + `DELETE` charges با audit
- [x] `isSubmitting` حسابداری

---

## v12-4 — بک‌لاگ

- [ ] تقویم شمسی MVP
- [ ] جستجوی سراسری ادمین
- [ ] E2E موبایل کامل 390px

---

## فایل‌های کلیدی

| موضوع | مسیر |
|--------|------|
| Stats | `app/api/admin/stats/route.ts`, `lib/admin/dashboardStats.ts` |
| Dashboard | `app/admin/dashboard/page.tsx` |
| Nav | `components/layouts/AdminLayout.tsx` |
| Exams | `components/admin/ExamCreateWizard.tsx` |
| E2E | `tests/e2e/v12-*.spec.ts` |