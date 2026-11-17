# Baseline v13 — ثبت خط مبنا (v13-0)

**مرجع TODO:** [`../../todo-v13.md`](../../todo-v13.md) · **ممیزی:** [`UX-AUDIT-FOLLOWUP.md`](./UX-AUDIT-FOLLOWUP.md)

پس از تکمیل v13-0 این فایل را پر کنید. هدف: هر تغییر بعدی به یک commit و نتیجه تست مشخص اشاره کند.

---

## Git

| فیلد | مقدار |
|------|--------|
| تاریخ ثبت | 2026-11-16 |
| `git rev-parse HEAD` | `4e3bbb4c046a94a328724ba9f5bf7aa1395ce9cc` (پیش از commit v13) |
| branch | main |
| revision استقراج production (در صورت شناخته) | N/A |
| با prod هم‌خوان؟ | [x] deploy v13 انجام شد / migrate pod بدون pending |
| OPS pod | [`docs/RUNFLARE_POD_OPS.md`](../../docs/RUNFLARE_POD_OPS.md) |

---

## محیط تست

| فیلد | مقدار |
|------|--------|
| `DATABASE_URL` | local |
| `npm run seed:uat` | [ ] اجرا دستی قبل از E2E |
| Playwright | `v12-` و `v13-` در `testMatch` پروژه admin |

---

## E2E v12

دستور پیشنهادی: `npx playwright test tests/e2e/v12-*.spec.ts tests/e2e/v13-*.spec.ts --project=admin`

| فایل spec | نتیجه | یادداشت |
|-----------|--------|---------|
| `v12-api.spec.ts` | [ ] pass / [ ] fail | |
| `v12-dashboard.spec.ts` | [ ] pass / [ ] fail | KPI helper |
| `v12-exam-wizard.spec.ts` | [ ] pass / [ ] fail | |
| `v12-mobile.spec.ts` | [ ] pass / [ ] fail | + exams |
| `v12-nav-attention.spec.ts` | [ ] pass / [ ] fail | dismiss copy |
| `v12-roles-smoke.spec.ts` | [ ] pass / [ ] fail | |
| `v13-classes.spec.ts` | [ ] pass / [ ] fail | |
| `v13-exam-publish.spec.ts` | [ ] pass / [ ] fail | نیاز seed |
| `v13-viewport.spec.ts` | [ ] pass / [ ] fail | 768/1440 overflow |

---

## مقایسه بصری (دستی)

مسیرهای زیر را با PNGهای [`screenshots/`](./screenshots/) کنار هم بگذارید.

| مسیر | دسکتاپ OK؟ | موبایل 390 OK؟ | یادداشت |
|------|------------|----------------|---------|
| `/admin/dashboard` | [ ] | [ ] | |
| `/admin/classes` | [ ] | [ ] | |
| `/admin/exams` | [ ] | [ ] | |
| `/admin/schedule` | [ ] | [ ] | |
| `/admin/progress` | [ ] | [ ] | |

---

## پاکسازی v12 DoD

- [x] `components/admin/AdminTopNav.tsx` حذف شده؛ grep بدون ارجاع کد
- [ ] کار v13 commit شده

---

## امضا / مسئول

| نقش | نام | تاریخ |
|-----|-----|--------|
| ثبت baseline | Agent v13-0 | 2026-11-16 |