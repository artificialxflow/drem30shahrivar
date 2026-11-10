# TODO v9 — پس از UAT دور سوم (04/02)

ادامه [`todo-v8.md`](todo-v8.md)

**منابع:** [`updates/04/02/REPORT.md`](updates/04/02/REPORT.md) (۴۸/۱۰۰) · [`updates/04/01/REPORT.md`](updates/04/01/REPORT.md) · [`updates/04/03/1.txt`](updates/04/03/1.txt)

**هدف:** مسیر ادمین → آزمون → دانش‌آموز → داشبورد **قابل اتکا** + مانیتور زنده آزمون

| فاز | عنوان | اولویت | prod 04/02 |
|-----|--------|--------|------------|
| v9-0 | خط مبنا + 04/03 | P0 | — |
| v9-1 | زمان تهران TZ-agnostic | P0 | FAIL |
| v9-2 | packs پیام خالی واحد | P0 | FAIL |
| v9-3 | ذخیره آزمون E2E | P0 | ناقص |
| v9-4 | guard ادمین SEC | P0 | FAIL |
| v9-5 | دانش‌آموز E2E | P1 | PARTIAL |
| v9-6 | مانیتور poll MVP | P1 | placeholder |
| v9-7 | رویداد تخلف + WS | P2 | فاز بعد |
| v9-8 | planning مشاور | P1 | PARTIAL |
| v9-9 | والد + فرزند | P2 | OPS |
| v9-10 | رگرسیون | P1 | — |
| v9-14 | اپراتور بستن v9 | P0 | — |

---

## ماتریس DoD (04/02 → هدف 04/03)

| # | مورد | 04/02 | هدف |
|---|------|-------|-----|
| 1 | UAT-01 packs | FAIL | PASS |
| 2 | UAT-02 hydration | PASS | PASS |
| 3 | UAT-06 POST 201 | FAIL | PASS |
| 4 | UAT-07 زمان | FAIL | PASS |
| 5 | E2E دانش‌آموز | PARTIAL | PASS |
| 6 | dashboard/progress | PASS | PASS |
| 7 | شمار پیش‌رو | N/A | PASS |
| 8 | UAT-04 AI | PASS | PASS |
| 9 | والد | PARTIAL | PARTIAL+ |
| 10 | guard نقش | FAIL | PASS |
| 11 | planning | PARTIAL | PASS |
| 12 | smoke API | PASS | PASS |

---

## v9-0 — خط مبنا

- [x] `todo-v9.md` ایجاد شد
- [x] لینک از `todo-v8.md`
- [x] `updates/04/03/` چک‌لیست اپراتور
- [ ] deploy + migrate تأیید DevOps

---

## v9-1 — زمان تهران (P0 · FE)

- [x] `isoTehranToDateObject` بدون drift مرورگر (wall clock از ISO)
- [x] `defaultIsoTehranNow` از `Asia/Tehran`
- [x] Picker غیرقابل تایپ دستی (`editable={false}`)
- [x] مقایسه start/end با `parseStoredDatetime`
- [ ] OPS: Chicago + Tehran هر دو PASS در 04/03

---

## v9-2 — packs (P0 · FE)

- [x] یک پیام خالی (حذف تکرار جدول/گروه)

---

## v9-3 — ذخیره آزمون (P0)

- [x] کد Modal + POST (v8-7)
- [ ] OPS: POST 201 پس از v9-1 در prod

---

## v9-4 — guard (P0 · SEC)

- [x] `app/admin/layout.tsx` بررسی نقش سرور
- [x] بنر `access=admin_denied` در layout دانش‌آموز
- [ ] UAT: فقط حساب `student` خالص

---

## v9-5 — دانش‌آموز (P1)

- [x] نمایش `audience` زیر عنوان
- [ ] start → PATCH → submit → KPI (OPS 04/03)

---

## v9-6 — مانیتور MVP (P1)

- [x] `LiveExamMonitor` + poll در تب ongoing
- [x] auto-refresh در `/admin/monitoring`

---

## v9-7 — تخلفات + WebSocket (P2)

- [x] مدل `ManagedExamSessionEvent` + migration
- [x] POST رویداد از دانش‌آموز + نمایش در مانیتور
- [x] `join-exam-monitor` در signaling + emit
- [ ] deploy با `server.ts` برای WS زنده

---

## v9-8 — planning (P1)

- [x] اعتبارسنجی `advisorUserId` = admin در API

---

## v9-9 — والد (P2 · OPS)

- [x] [`updates/04/03/UAT-PARENT.md`](updates/04/03/UAT-PARENT.md)
- [ ] نمودار با فرزند لینک‌شده

---

## v9-10 — رگرسیون

- [x] `scripts/verify-tehran-iso.mjs`
- [ ] `npm run build` پس از هر deploy

---

## v9-14 — اپراتور

- [ ] deploy
- [ ] `prisma migrate deploy` (شامل session events)
- [ ] smoke 3 API
- [ ] [`updates/04/03/1.txt`](updates/04/03/1.txt) کامل
- [ ] `updates/04/03/REPORT.md` + اسکرین
- [ ] امتیاز هدف ≥ 85/100

---

## Done v9

همه DoD سبز · مانیتور poll فعال · guard student PASS · UAT-06/07 PASS

**بک‌لاگ:** حسابداری combobox، teacher، retake policy

**ادامه:** [`todo-v10.md`](todo-v10.md) — فلو PDF، UX، تقویم
