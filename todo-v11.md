# TODO v11 — پس از online-audit-2026-11-15

ادامه [`todo-v10.md`](todo-v10.md) · بعدی: [`todo-v12.md`](todo-v12.md) (UX Audit 2026-11-16)

**منابع:** [`updates/online-audit-2026-11-15/REPORT.md`](updates/online-audit-2026-11-15/REPORT.md) · [`updates/04/03/REPORT.md`](updates/04/03/REPORT.md) · بازممیزی [`updates/online-audit-v11/CHECKLIST.md`](updates/online-audit-v11/CHECKLIST.md)

**هدف:** بستن یافته‌های LIVE-01…14 (داده packs، آزمون سالم، پیشرفت شفاف، UX والد/زمان، برنامه دانش‌آموز)

**تصمیم محصول ثبت‌شده:**
- LIVE-08: **ترکیبی** — متریک جدا «پیشرفت کلاس» + «پیشرفت آزمون»
- LIVE-09: **copy** — بلوک آزمون در `/student/schedule` (بدون ادغام full-calendar)

**وضعیت (به‌روز):**
- **کد / تست:** v11-0 … v11-8 + بک‌لاگ کد — **انجام شده**
- **OPS / production (v11-14):** روی سرور شما — **باز** (migrate در این محیط به DB ریموت وصل نشد)
- **Prisma:** migration `20261115120000_managed_exam_is_test` آماده؛ `prisma generate` انجام شده

| فاز | عنوان | LIVE | اولویت | وضعیت |
|-----|--------|------|--------|--------|
| v11-0 | خط مبنا | — | P0 | ✅ |
| v11-1 | رشته بسته‌ها | 01 | P0 | ✅ کد؛ OPS backfill |
| v11-2 | آزمون سالم | 02, 04 | P0 | ✅ |
| v11-3 | پیشرفت ترکیبی | 08 | P0 | ✅ |
| v11-4 | زمان / والد / شمار | 10, 11, 14 | P1 | ✅ |
| v11-5 | UX ادمین و AI | 03, 05, 06, 07, 12 | P1–P2 | ✅ (PDF parse بعدی) |
| v11-6 | برنامه + بلوک آزمون | 09 | P1 | ✅ |
| v11-7 | رگرسیون + LIVE-13 | 13 | P1 | ✅ |
| v11-8 | UAT / isTest | 04 | P2 | ✅ کد؛ OPS |
| v11-14 | اپراتور prod | cleanup | P0 | ⏳ |

---

## ماتریس DoD (LIVE → هدف)

| LIVE | شرح کوتاه | فاز | کد | OPS/prod |
|------|-----------|-----|-----|----------|
| 01 | تب ریاضی/تجربی packs | v11-1 | ✅ | backfill major |
| 02 | آزمون ناقص | v11-2 | ✅ | رکورد `cmw29…` |
| 03 | بسته تکراری | v11-5 | ✅ UI/API | ادغام داده دستی |
| 04 | UAT در prod | v11-8 | ✅ فیلتر | حذف UAT |
| 05 | AI provider مبهم | v11-5 | ✅ | — |
| 06 | roster «جدید —» | v11-5 | ✅ | — |
| 07 | picsum ORB | v11-5 | ✅ | — |
| 08 | پیشرفت ۰٪ vs نمره | v11-3 | ✅ | بازآزمایی |
| 09 | schedule خالی | v11-6 | ✅ | — |
| 10 | Recharts والد | v11-4 | ✅ | — |
| 11 | preset ساعت | v11-4 | ✅ | — |
| 12 | نام فایل vs ۱۵ سؤال | v11-5 | ✅ کلید/sync | شمارش PDF |
| 13 | آزمون قبل از startAt | v11-7 | ✅ DOC | — |
| 14 | شمار پیش‌رو ۰/۱ | v11-4 | ✅ | — |

---

## v11-0 — خط مبنا

- [x] `todo-v11.md` ایجاد شد
- [x] لینک از `todo-v10.md`
- [x] ماتریس DoD LIVE
- [x] تصمیم LIVE-08 / LIVE-09
- [x] چک‌لیست بازممیزی [`updates/online-audit-v11/CHECKLIST.md`](updates/online-audit-v11/CHECKLIST.md)

---

## v11-1 — LIVE-01 فیلتر رشته بسته‌ها (P0)

### Schema / DB

- [x] فیلد `major` موجود
- [x] اسکریپت [`scripts/backfill-pack-major-v11.ts`](scripts/backfill-pack-major-v11.ts)

### Backend

- [x] [`lib/packs/major.ts`](lib/packs/major.ts)
- [x] `POST` / `import` / `PATCH` packs
- [x] [`lib/packs/groupPacks.ts`](lib/packs/groupPacks.ts)

### Frontend

- [x] badge رشته در گروه/جدول
- [x] هشدار ناسازگاری lesson/major در فرم بسته

### Test

- [x] UAT-01 در `v7-uat-regression.spec.ts`

### OPS

- [ ] اجرای backfill روی prod (`--dry-run` → `--apply`)

---

## v11-2 — LIVE-02 آزمون ناقص (P0)

### Schema / DB

- [x] `ManagedExam.isTest` + migration
- [x] اسکریپت [`scripts/backfill-exam-is-test-v11.ts`](scripts/backfill-exam-is-test-v11.ts)

### Backend

- [x] [`lib/managedExam/validateExamPacks.ts`](lib/managedExam/validateExamPacks.ts)
- [x] smoke [`scripts/verify-validate-exam-packs.mjs`](scripts/verify-validate-exam-packs.mjs)
- [x] `POST /api/admin/exams` — دقیقه و سؤال
- [x] `PATCH` pack — قفل صفر روی آزمون فعال
- [x] دانش‌آموز 409 اگر ناقص
- [x] `GET /api/admin/exams?hideTest=1` + `incomplete` در لیست

### Frontend

- [x] badge ناقص + اعتبارسنجی ذخیره + CTA packs

### Test

- [x] `tests/e2e/v11-api.spec.ts` — POST بدون بسته → 400

### OPS

- [ ] تعیین تکلیف آزمون `cmw29os9h000uw9xbtyr36vs6`

---

## v11-3 — LIVE-08 پیشرفت ترکیبی (P0)

### Backend

- [x] `classProgressPercent`, `examProgressPercent`, `primaryMetric`
- [x] `overallProgress` ترکیبی

### Frontend

- [x] داشبورد + progress

### Test

- [x] `tests/e2e/student.spec.ts` — برچسب‌های پیشرفت کلاس/آزمون

---

## v11-4 — LIVE-10, 11, 14 (P1)

- [x] `JalaliQuickTimeChips` — دقیقه ۰
- [x] parent `ResponsiveContainer`
- [x] student `examsLoading`
- [x] UAT-07 + parent Recharts در E2E

---

## v11-5 — UX ادمین (P1–P2)

- [x] `PackPickerTable` — id کوتاه
- [x] `GET /api/admin/packs/duplicates` + دکمه «بسته‌های تکراری»
- [x] AI — بنر + **غیرفعال کردن radio** وقتی `configSource=env`
- [x] `StudentMultiSelect`
- [x] `ProfileAvatar`
- [x] badge + sync `questionCount` از answer key ([`lib/packs/questionCountFromKey.ts`](lib/packs/questionCountFromKey.ts))
- [x] import اکسل — `warnings` تکراری
- [ ] استخراج تعداد سؤال از متن PDF (بک‌لاگ عمیق LIVE-12)

---

## v11-6 — LIVE-09 (P1)

- [x] بلوک آزمون در `student/schedule`
- [x] `GET /api/student/exams/summary`

---

## v11-7 — رگرسیون (P1)

- [x] help LIVE-13 در admin exams
- [x] `v7-uat-regression` + `v11-api` + student
- [x] لینک `updates/04/03` به todo-v11

---

## v11-8 — LIVE-04 (P2)

- [x] `hideTest=1` در UI
- [x] `isTest` خودکار در POST
- [ ] OPS: `backfill-exam-is-test-v11.ts --apply`
- [ ] OPS: حذف/آرشیو آزمون UAT قدیمی

---

## v11-14 — اپراتور production (شما)

- [ ] `npx prisma migrate deploy` *(در dev محلی: DB `dremdb-qfi-service` در دسترس نبود)*
- [ ] deploy اپ + smoke health
- [ ] backfill major / isTest
- [ ] آزمون ناقص `cmw29…`
- [ ] رابطه والد–فرزند آزمایشی
- [ ] بازممیزی طبق [`updates/online-audit-v11/CHECKLIST.md`](updates/online-audit-v11/CHECKLIST.md)
- [ ] پر کردن [`updates/04/03/REPORT.md`](updates/04/03/REPORT.md)

---

## بک‌لاگ پس از v11 (اختیاری)

- [x] E2E POST آزمون نامعتبر → 400
- [x] E2E student برچسب‌های پیشرفت
- [x] هشدار lesson/major در فرم packs
- [x] import اکسل: duplicate warning
- [ ] شمارش واقعی سؤال‌های PDF (parse محتوا)

---

## فایل‌های کلیدی

| موضوع | مسیر |
|--------|------|
| Major | `lib/packs/major.ts`, `groupPacks.ts` |
| Exam validate | `lib/managedExam/validateExamPacks.ts` |
| Progress | `app/api/student/progress/route.ts`, `types.ts` |
| زمان | `components/forms/JalaliQuickTimeChips.tsx` |
| والد | `app/parent/dashboard/page.tsx` |
| برنامه | `app/student/schedule/page.tsx`, `app/api/student/exams/summary/route.ts` |
| E2E v11 | `tests/e2e/v11-api.spec.ts`, `student.spec.ts` |
| OPS | `scripts/backfill-pack-major-v11.ts`, `scripts/backfill-exam-is-test-v11.ts` |