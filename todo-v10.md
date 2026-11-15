# TODO v10 — فلو آزمون، PDF، UX، تقویم

ادامه [`todo-v9.md`](todo-v9.md)

**منابع:** [`updates/04/04/1.txt`](updates/04/04/1.txt) · [`updates/04/03/REPORT.md`](updates/04/03/REPORT.md)

**هدف:** بسته → آزمون **بدون آپلود تکراری PDF** · دانش‌آموز PDF می‌بیند · UI با label/placeholder · تقویم شکیل‌تر

**معماری:** `ManagedExam.questionPdfName` از **merge خودکار** بسته‌ها (یا override دستی ادمین)

| فاز | عنوان | اولویت |
|-----|--------|--------|
| v10-0 | خط مبنا + 04/04 | P0 |
| v10-1 | packs label/placeholder | P0 |
| v10-2 | PDF merge از بسته | P0 |
| v10-3 | مرکز آزمون UX | P0 |
| v10-4 | دانش‌آموز + خطا | P0 |
| v10-5 | تقویم گرافیکی | P1 |
| v10-6 | placeholder سراسری | P1 |
| v10-7 | build / verify | P1 |
| v10-14 | اپراتور (شما) | P0 |

---

## ماتریس DoD

| # | مورد | قبل v10 | هدف |
|---|------|---------|-----|
| 1 | آپلود PDF دوباره در آزمون | گیج‌کننده | اختیاری؛ merge |
| 2 | PDF دانش‌آموز | 404 / JSON | inline |
| 3 | چند دفترچه | — | یک PDF merge |
| 4 | پاسخنامه پس از پایان | فقط exam PDF | merge بسته |
| 5 | عدد ۱ زیر فرم packs | مبهم | label + hint |
| 6 | ذخیره آزمون | فقط سایدبار | پایین فرم |
| 7 | تقویم | ساده | تم branded |

---

## v10-0 — خط مبنا

- [x] `todo-v10.md`
- [x] لینک از `todo-v9.md`
- [x] `updates/04/04/` اسکلت
- [x] تصمیم: PDF آزمون = merge بسته مگر override

---

## v10-1 — packs UX

فایل: [`app/admin/packs/page.tsx`](app/admin/packs/page.tsx)

- [x] label روی packages / booklets / coefficient
- [x] placeholder همه فیلدها
- [x] hint دفترچه/ضریب
- [x] placeholder آپلود PDF

---

## v10-2 — PDF merge

- [x] وابستگی `pdf-lib`
- [x] [`lib/managedExam/buildExamPdfsFromPacks.ts`](lib/managedExam/buildExamPdfsFromPacks.ts)
- [x] [`app/api/admin/exams/route.ts`](app/api/admin/exams/route.ts) — merge پس از ذخیره
- [x] اولویت override دستی `questionPdfName` / `answerPdfName`

**قانون placeholder فیلد:** هر input متنی جدید → `label` + `placeholder` فارسی

---

## v10-3 — مرکز آزمون

فایل: [`app/admin/exams/page.tsx`](app/admin/exams/page.tsx)

- [x] کارت «PDF از بسته‌ها»
- [x] آپلود exam اختیاری
- [x] دکمه ذخیره پایین + sticky موبایل
- [x] placeholder عنوان و زمان‌بندی

---

## v10-4 — دانش‌آموز

- [x] [`components/pdf/ExamPdfViewer.tsx`](components/pdf/ExamPdfViewer.tsx) — خطای فارسی
- [x] [`app/student/exams/page.tsx`](app/student/exams/page.tsx) — hint پاسخنامه
- [x] `AnswerKeyGrid` prop `mode`

---

## v10-5 — تقویم

- [x] [`components/forms/IranDateTimeField.tsx`](components/forms/IranDateTimeField.tsx)
- [x] [`components/forms/JalaliQuickTimeChips.tsx`](components/forms/JalaliQuickTimeChips.tsx)
- [x] [`app/globals.css`](app/globals.css) — تم rmdp
- [x] [`components/forms/ExamScheduleBlock.tsx`](components/forms/ExamScheduleBlock.tsx)

---

## v10-6 — placeholders

- [x] exams + planning
- [x] `Input` + `hint` در [`components/UIComponents.tsx`](components/UIComponents.tsx)

---

## v10-7 — رگرسیون

- [x] `scripts/verify-exam-pdf-merge.mjs`
- [x] `npm run build`

---

## v10-14 — اپراتور

- [ ] deploy
- [ ] smoke تک‌بسته + چندبسته روی prod
- [ ] [`updates/04/04/REPORT.md`](updates/04/04/REPORT.md) + اسکرین
- [ ] امتیاز هدف ≥ 85/100

---

## Done v10

merge PDF · دانش‌آموز سوال می‌بیند · پاسخنامه بعد از پایان · فرم‌ها label+placeholder · ذخیره پایین · تقویم branded

**بک‌لاگ:** حسابداری combobox، teacher، retake، WS مانیتور روی `server.ts`

**ادامه:** [`todo-v11.md`](todo-v11.md) — online-audit 2026-11-15 (LIVE-01…14)
