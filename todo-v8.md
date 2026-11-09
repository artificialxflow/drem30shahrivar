# TODO v8 — UAT 09 + محصول یکپارچه

ادامهٔ [`todo-v7.md`](todo-v7.md) · منبع: [`updates/04/09/REPORT.md`](updates/04/09/REPORT.md)

**تصمیم زمان:** ذخیره UTC · نمایش/ورود **Asia/Tehran**

| فاز | عنوان | وضعیت |
|-----|--------|--------|
| v8-0 | قرارداد زمان + اعتبارسنجی آزمون | ✅ |
| v8-1 | فلو آزمون دانش‌آموز (PDF + PATCH) | ✅ |
| v8-2 | progress ↔ managedExam | ✅ |
| v8-3 | ادمین packs / exams / roster | ✅ |
| v8-4 | والد + نقش کاربر | ✅ |
| v8-5 | پولیش UI | ✅ |
| v8-6 | بستن UAT (منتظر deploy prod) | ✅ کد |

---

## v8-0 — قرارداد داده و زمان

- [x] `lib/datetime/tehran.ts` + برچسب در `JalaliDateTimeInput`
- [x] `POST /api/admin/exams`: `startAt < endAt`
- [x] سند: managed exam در KPIهای progress

---

## v8-1 — آزمون دانش‌آموز

- [x] `hasSubmitted` = `submittedAt` در `GET exam/[id]`
- [x] PATCH progress hardening
- [x] PDF embed + خطای شروع در UI
- [x] ریسپانسیو موبایل

---

## v8-2 — داشبورد / پیشرفت

- [x] `GET /api/student/progress` + `managedExamResult`
- [x] `examCounts` فقط پیش‌رو واقعی
- [x] داشبورد: میانگین از progress API (قبلاً متصل بود)

---

## v8-3 — ادمین

- [x] UAT-01 packs فیلتر major
- [x] UAT-02 hydration exams
- [x] UAT-07 پیش‌نمایش بازه تهران
- [x] StudentMultiSelect فقط student + empty راهنما

---

## v8-4 — والد / نقش

- [x] API تغییر نقش (حداقل یک admin)
- [x] parent dashboard ریسپانسیو

---

## v8-5 — پولیش

- [x] settings/ai `type=password`
- [x] spacing ریسپانسیو صفحات UAT

---

## v8.1 — تقویم تهران + دراپ‌داون لیست‌ها

- [x] `react-multi-date-picker` + `IranDateTimeField` + `lib/datetime/iran.ts`
- [x] برنامه‌ریزی: پایه، معلم (admin)، آزمون‌ها، مباحث curriculum
- [x] آزمون: `MajorAudienceSelect`؛ کلاس: درس از curriculum
- [x] رویداد / لیدربورد: پایه از curriculum
- [x] migration `advisorUserId` روی `StudentStudyPlan`

---

## v8-6 — پیوست اپراتور

- [x] به‌روز `updates/04/09/REPORT.md`
- [ ] retest prod: [`tests/BROWSER-UAT-v7-ROLES.md`](tests/BROWSER-UAT-v7-ROLES.md)

---

## تعریف Done v8

- UAT-01,02,06,07 PASS روی prod
- آزمون: PDF + submit + dashboard/progress هم‌خوان
- بدون hydration `#418` پایدار در `/admin/exams`
