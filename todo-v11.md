# TODO v11 — پس از online-audit-2026-11-15

ادامه [`todo-v10.md`](todo-v10.md)

**منابع:** [`updates/online-audit-2026-11-15/REPORT.md`](updates/online-audit-2026-11-15/REPORT.md) · [`updates/04/03/REPORT.md`](updates/04/03/REPORT.md)

**هدف:** بستن یافته‌های LIVE-01…14 (داده packs، آزمون سالم، پیشرفت شفاف، UX والد/زمان، برنامه دانش‌آموز)

**تصمیم محصول ثبت‌شده:**
- LIVE-08: **ترکیبی** — متریک جدا «پیشرفت کلاس» + «پیشرفت آزمون»
- LIVE-09: **copy** — بلوک آزمون در `/student/schedule` (بدون ادغام full-calendar)

| فاز | عنوان | LIVE | اولویت |
|-----|--------|------|--------|
| v11-0 | خط مبنا | — | P0 |
| v11-1 | رشته بسته‌ها | 01 | P0 |
| v11-2 | آزمون سالم | 02, 04 | P0 |
| v11-3 | پیشرفت ترکیبی | 08 | P0 |
| v11-4 | زمان / والد / شمار پیش‌رو | 10, 11, 14 | P1 |
| v11-5 | UX ادمین و AI | 03, 05, 06, 07, 12 | P1–P2 |
| v11-6 | برنامه + بلوک آزمون | 09 | P1 |
| v11-7 | رگرسیون + LIVE-13 | 13 | P1 |
| v11-8 | UAT / isTest | 04 | P2 |
| v11-14 | اپراتور prod | cleanup | P0 |

---

## ماتریس DoD (LIVE → هدف)

| LIVE | شرح کوتاه | فاز | هدف |
|------|-----------|-----|-----|
| 01 | تب ریاضی/تجربی packs | v11-1 | PASS |
| 02 | آزمون ناقص | v11-2 | PASS |
| 03 | بسته تکراری | v11-5 | PARTIAL+ |
| 04 | UAT در prod | v11-8 / OPS | PASS |
| 05 | AI provider مبهم | v11-5 | PASS |
| 06 | roster «جدید —» | v11-5 | PASS |
| 07 | picsum ORB | v11-5 | PASS |
| 08 | پیشرفت ۰٪ vs نمره | v11-3 | PASS |
| 09 | schedule خالی | v11-6 | PASS |
| 10 | Recharts والد | v11-4 | PASS |
| 11 | preset ساعت | v11-4 | PASS |
| 12 | نام فایل vs ۱۵ سؤال | v11-5 | PARTIAL |
| 13 | آزمون قبل از startAt | v11-7 | DOC |
| 14 | شمار پیش‌رو ۰/۱ | v11-4 | PASS |

---

## v11-0 — خط مبنا

- [x] `todo-v11.md` ایجاد شد
- [x] لینک از `todo-v10.md`
- [x] ماتریس DoD LIVE
- [x] تصمیم LIVE-08 / LIVE-09

---

## v11-1 — LIVE-01 فیلتر رشته بسته‌ها (P0)

### Schema / DB

- [x] فیلد `major` موجود — بدون migration اجباری
- [x] اسکریپت `scripts/backfill-pack-major-v11.ts` — OPS: `--dry-run` سپس apply
- [x] مستند اجرا در v11-14

### Backend

- [x] `lib/packs/major.ts` — نرمال‌سازی و اعتبارسنجی رشته
- [x] `POST` / `import` / `PATCH` packs
- [x] `groupQuestionPacks` — `group.major` نرمال

### Frontend

- [x] badge رشته در گروه/جدول packs
- [ ] هشدار ناسازگاری lesson/major (در صورت نیاز بعدی)

### Test

- [x] تقویت UAT-01 در `v7-uat-regression.spec.ts`

---

## v11-2 — LIVE-02 آزمون ناقص (P0)

### Schema / DB

- [x] `ManagedExam.isTest` + migration
- [x] اسکریپت `scripts/backfill-exam-is-test-v11.ts` — OPS backfill `UAT` → `isTest=true`

### Backend

- [x] `lib/managedExam/validateExamPacks.ts`
- [x] `POST /api/admin/exams` — دقیقه و سؤال
- [x] `PATCH` pack — قفل صفر کردن روی آزمون فعال
- [x] دانش‌آموز — 409 اگر ناقص
- [x] `GET /api/admin/exams?hideTest=1`

### Frontend

- [x] badge ناقص در لیست + disable ذخیره + CTA جزئیات

### Test

- [ ] E2E POST 400 (در صورت محیط auth)

---

## v11-3 — LIVE-08 پیشرفت ترکیبی (P0)

### Backend

- [x] `classProgressPercent`, `examProgressPercent`, `primaryMetric` در API
- [x] `overallProgress` = class اگر enrollment؛ وگرنه exam

### Frontend

- [x] داشبورد + progress — کارت‌های جدا + tooltip

### Test

- [x] E2E دانش‌آموز برچسب‌ها (دستی در مرحله deploy)

---

## v11-4 — LIVE-10, 11, 14 (P1)

- [x] `JalaliQuickTimeChips` — دقیقه ۰ روی preset
- [x] parent dashboard — ResponsiveContainer فقط با داده
- [x] student dashboard — `examsLoading` / `—`

---

## v11-5 — UX ادمین (P1–P2)

- [x] PackPickerTable — id کوتاه
- [x] `GET /api/admin/packs/duplicates`
- [x] AI settings — بنر provider
- [x] StudentMultiSelect — phone + major
- [x] آواتار محلی (initials)
- [x] badge ناسازگاری questionCount / answerKey

---

## v11-6 — LIVE-09 (P1)

- [x] بلوک آزمون در `student/schedule`
- [x] `GET /api/student/exams/summary` (اختیاری)

---

## v11-7 — رگرسیون (P1)

- [x] help LIVE-13 در admin exams
- [x] E2E / parent smoke (در حد امکان)
- [x] لینک `updates/04/03` به todo-v11

---

## v11-8 — LIVE-04 (P2)

- [x] فیلتر `hideTest` پیش‌فرض در UI ادمین
- [ ] OPS حذف UAT قدیمی

---

## v11-14 — اپراتور production (شما)

- [ ] `npx tsx scripts/backfill-pack-major-v11.ts --dry-run`
- [ ] تعیین تکلیف آزمون ناقص `cmw29…`
- [ ] رابطه والد–فرزند آزمایشی
- [ ] `prisma migrate deploy` + deploy
- [ ] بازممیزی → `updates/online-audit-v11/` یا `updates/04/05/`

---

## فایل‌های کلیدی

| موضوع | مسیر |
|--------|------|
| Major | `lib/packs/major.ts`, `groupPacks.ts` |
| Exam validate | `lib/managedExam/validateExamPacks.ts` |
| Progress | `app/api/student/progress/route.ts`, `types.ts` |
| زمان | `components/forms/JalaliQuickTimeChips.tsx` |
| والد | `app/parent/dashboard/page.tsx` |
| برنامه | `app/student/schedule/page.tsx` |