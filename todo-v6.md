# TODO v6 — هم‌ترازی با مرجع emamiac (updates/03)

ادامهٔ [`todo-v5.md`](todo-v5.md). مرجع UI/فلو: **emamiac.ir** (اسکرین‌شات‌ها در [`updates/03/`](updates/03/)). خواستهٔ متنی: [`updates/03/New Text Document.txt`](updates/03/New%20Text%20Document.txt).

**مستندات:** [`docs/schema-audit-v4.md`](docs/schema-audit-v4.md) (→ v6) · [`docs/action-matrix.md`](docs/action-matrix.md) · [`tests/COPILOT-UAT-FULL.md`](tests/COPILOT-UAT-FULL.md) · [`prisma/schema.prisma`](prisma/schema.prisma)

**اصول**

- اول **ممیزی و قرارداد UI** (v6-0)، سپس **فرانت** (v6-1)، **اسکیما** (v6-2)، **بک‌اند** (v6-3)؛ v5 (smoke/RAG/go-live) موازی و مسدودکنندهٔ v6 نیست مگر migrate breaking.
- پاسخ کلیدی آزمون: **شماره گزینه ۱–۴** (نه رشته ABCD خام در UI).
- UAT v6: `tests/results/uat-v6/` + بدون secret در گزارش.

**تگ‌ها:** `[staging]` · `[prod]` · `[dev]` · `[اپراتور]` · **P0/P1/P2** = اولویت محصول

### وضعیت پیاده‌سازی (2026-11-07، به‌روز Agent)

| فاز | وضعیت | یادداشت |
|-----|--------|---------|
| v6-0 | **انجام شد** | gap-matrix، مستندات، action-matrix |
| v6-2 | **انجام شد** | `20261107000000_v6_emami_parity` — `[اپراتور]` `migrate deploy` |
| v6-3 | **هسته P0 + نمره** | packs/exams/schedules/books/attendance؛ merge `answerKeyJson` + submit |
| v6-1 | **هسته P0، polish باقی** | مسیرها + کامپوننت‌ها؛ breadcrumb/UAT/جزئیات emami |
| v6-5 | **تقریباً تمام** | E2E کد آماده؛ UAT/seed و ذخیره JSON پاسخ باقی |
| v6-4 | **اسپایک** | [`docs/tablet-capture-options.md`](docs/tablet-capture-options.md) |

**فایل‌های جریان پاسخ:** [`lib/managedExam/answerKey.ts`](lib/managedExam/answerKey.ts) · [`lib/managedExam/loadGrading.ts`](lib/managedExam/loadGrading.ts) · [`components/admin/AnswerKeyGrid.tsx`](components/admin/AnswerKeyGrid.tsx)

---

## v6-0 — ممیزی مرجع و معیار پذیرش

**هدف:** نگاشت تصاویر و متن خواسته به مسیر drem و اولویت؛ قرارداد قبل از کد.

**پیش‌نیاز:** دسترسی به [`updates/03/01.png`](updates/03/01.png) … [`13.png`](updates/03/13.png).

### جدول نگاشت تصویر → emamiac → drem (هدف)

| # | فایل | مسیر مرجع | هدف drem | وضعیت فعلی | اولویت |
|---|------|-----------|----------|------------|--------|
| 1 | [`01.png`](updates/03/01.png) | `/dashboard/books` | `/admin/books` | MVP صفحه + API | **P1** |
| 2 | [`02.png`](updates/03/02.png) | همان — آیتم/ورود گروهی | `/admin/books` (accordion + bulk) | bulk API باقی | **P1** |
| 3 | [`03.png`](updates/03/03.png) | `/dashboard/schedules/scheduling` | `/admin/schedules/scheduling` | صفحه اولیه | **P0** |
| 4 | [`04.png`](updates/03/04.png) | `/dashboard/schedules/add` | `/admin/schedules/planning` | صفحه + Suspense | **P0** |
| 5 | [`05.png`](updates/03/05.png) | `/dashboard/schedules` | `/admin/schedules` | + [`/admin/schedule`](app/admin/schedule/page.tsx) عمومی | **P0** |
| 6 | [`06.png`](updates/03/06.png) | `/dashboard/question-packs` — فیلتر رشته | `/admin/packs` | `MajorTabs` + grouped | **P0** |
| 7 | [`07.png`](updates/03/07.png) | expand سری + PDF جفت | `/admin/packs` | `ExpandableLessonRow` جزئی | **P0** |
| 8 | [`08.png`](updates/03/08.png) | `/question-packs/add` — گرید ۱–۴ | فرم در [`packs`](app/admin/packs/page.tsx) | گرید ۱–۴ + چیدمان باریک | **P0** |
| 9 | [`09.png`](updates/03/09.png) | جزئیات آزمون + جدول درس | [`/admin/exams/[id]`](app/admin/exams/[examId]/page.tsx) | KPI ساده؛ polish | **P0** |
| 10 | [`10.png`](updates/03/10.png) | `/exams/add` | `/admin/exams` تب ایجاد | `PackPickerTable` + derive کلید | **P0** |
| 11 | [`11.png`](updates/03/11.png) | انتخاب بسته + خلاصه دفترچه | همان | `ManagedExamPack` + footer خلاصه | **P0** |
| 12 | [`12.png`](updates/03/12.png) | `/exams/monitoring` | [`/admin/monitoring`](app/admin/monitoring/page.tsx) | بدون دفترچه | **P0** |
| 13 | [`13.png`](updates/03/13.png) | `/exams/leaderboard` | [`/admin/leaderboard`](app/admin/leaderboard/page.tsx) | فیلتر ضعیف | **P1** |

### نگاشت متن خواسته ([`New Text Document.txt`](updates/03/New%20Text%20Document.txt))

| موضوع | هدف drem | اولویت |
|--------|----------|--------|
| ثبت‌نام غیردانش‌آموز / مراجع | `userKind` + فرم ثبت‌نام | **P0** |
| نقش مراقب + ورود/خروج | `role=guard` + UI حضور | **P0** |
| گزارش حضور | API گزارش روز/ماه | **P0** |
| حسابداری خدمات/قسط/بدهکار | `/admin/accounting` | **P1** |
| آزمون چند دفترچه (تجربی/ریاضی/انسانی) | `ManagedExamPack` + UI | **P0** |
| لیست پاسخ شماره‌دار | `AnswerKeyGrid` + student UI | **P0** |
| AI تک‌فیلد + Enter | [`app/admin/ai/page.tsx`](app/admin/ai/page.tsx) | **P1** |
| تبلت + whiteboard + ضبط | v6-4 اسپایک | **P2** |

### چک‌لیست v6-0

- [x] مرور هر ۱۳ PNG و ثبت یادداشت ۱ خطی در [`updates/03/gap-matrix.md`](updates/03/gap-matrix.md) (اختیاری ولی توصیه‌شده)
- [x] تعیین قرارداد دفترچه کنکور (تجربی/ریاضی/انسانی): seed مرجع یا [`docs/exam-booklet-structure.md`](docs/exam-booklet-structure.md) — **بدون حدس در UI**
- [x] تصمیم IA: top-nav شبیه emamiac **+** sidebar فعلی یا جایگزینی — ثبت در gap-matrix
- [x] لیست مسیرهای نهایی admin (books, schedules/*, packs, exams/*, attendance, accounting)
- [x] به‌روز [`docs/action-matrix.md`](docs/action-matrix.md) — ستون «هدف v6»
- [x] فایل [`docs/schema-audit-v6.md`](docs/schema-audit-v6.md) از روی v4 (جدول model→UI) — اسکلت اولیه
- [x] پوشه UAT: `tests/results/uat-v6/README.md`
- [x] DoD v6-0: جدول بالا + تصمیم IA + مسیرها تأیید شده توسط تیم

---

## v6-1 — فرانت‌اند و IA (ظاهر و فلو)

**هدف:** UI/UX مطابق مرجع؛ می‌توان با mock API شروع کرد تا v6-3 آماده شود.

**پیش‌نیاز:** v6-0 (مسیرها و اولویت).

### v6-1a — پوسته و ناوبری

- [x] طراحی **top-nav** ثانویه (کاربران، کتاب‌ها و برنامه‌ها، دروس و سوالات، آزمون‌ها، تنظیمات، حضور غیاب) در [`AdminLayout`](components/layouts/AdminLayout.tsx) یا layout جدا
- [x] گروه‌بندی آیتم‌های sidebar فعلی با منوی مرجع (بدون حذف ناگهانی مسیرهای v5)
- [ ] breadcrumb فارسی برای زیرمسیرها (`schedules`, `exams/add`)
- [ ] حالت RTL و فاصله‌گذاری کارت سفید روی `bg-slate-50` مطابق PNG
- [ ] صفحه 404 ادمین برای مسیرهای آینده
- [ ] `[dev]` Storybook یا صفحه style-guide داخلی (اختیاری)

### v6-1b — کتاب‌ها و برنامه‌ها (01–02) — P1

- [ ] صفحه [`app/admin/books/page.tsx`](app/admin/books/page.tsx) — لیست کتاب accordion
- [ ] کارت کتاب: حذف، «ذخیره تغییرات»، زمان پیش‌فرض، عنوان
- [ ] جدول آیتم: نام، زمان (ساعت)، برنامه‌ها، عملیات
- [ ] دکمه «مورد جدید +» و «جداکننده +»
- [ ] textarea ورود گروهی (هر خط یک مورد، `_` جداکننده) + «افزودن موارد»
- [ ] حالت خالی و loading/skeleton
- [ ] اتصال به API پس از v6-3 (تا آن زمان mock)

### v6-1c — برنامه‌ریزی دانش‌آموز (03–05) — P0

- [ ] مسیر [`/admin/schedules`](app/admin/schedules/page.tsx) — جدول دانش‌آموز، وضعیت تکلیف (۴ badge رنگی)، تاریخ شروع/مهلت، edit/delete/copy
- [ ] [`/admin/schedules/scheduling`](app/admin/schedules/scheduling/page.tsx) — جستجو، «+ برنامه»، ستون گفتگو (placeholder یا لینک messages)
- [ ] [`/admin/schedules/planning`](app/admin/schedules/planning/page.tsx) یا `add` — پایه، رشته، آزمون‌ها، معلم‌ها، تاریخ شروع/تحویل، هفته قبل/بعد، مباحث انتخاب‌شده، «ذخیره برنامه»
- [ ] deprecate تدریجی یا ادغام [`/admin/schedule`](app/admin/schedule/page.tsx) — بنر «رویداد عمومی» vs «برنامه فردی»
- [ ] فیلتر جستجوی دانش‌آموز در جداول

### v6-1d — بسته سوال (06–08) — P0

- [ ] کامپوننت `MajorTabs` (تجربی | ریاضی | انسانی)
- [ ] `ExpandableLessonRow`: پایه، درس، تعداد بسته، ناقص، شماره دفترچه، ضریب
- [ ] زیرجدول سری: نام، PDF سوال/پاسخ، تعداد، زمان، ویرایش
- [ ] بازطراحی [`app/admin/packs/page.tsx`](app/admin/packs/page.tsx) با الگوی بالا (نه فقط Table تخت)
- [ ] صفحه/مودال افزودن بسته — فیلد درس، نام، زمان پیش‌فرض، تعداد سوال
- [x] کامپوننت `AnswerKeyGrid` — ردیف per سوال، گزینه ۱–۴ سبز
- [ ] نمایش PDF لینک با اندازه فایل (mock تا API)
- [ ] import اکسل — نگه‌داشتن دکمه فعلی + هم‌تراز ستون دفترچه/ضریب

### v6-1e — آزمون (09–11) — P0

- [ ] صفحه جزئیات [`/admin/exams/[examId]`](app/admin/exams/) — کارت‌های زمان، سوال، دفترچه، تأخیر، میانگین، غیبت، شرکت‌کننده
- [ ] جدول دروس/بسته داخل آزمون + دکمه سوالات/پاسخ‌ها
- [ ] جدول نتایج دانش‌آموز (رتبه، نام، میانگین، نمره درس، زمان شروع)
- [ ] فرم ایجاد: ستون چپ (تاریخ شمسی + chips ساعت ۰۹–۲۳)، مهلت ورود، وقت اضافه، checkbox‌ها (میانگین، غیبت، چند دفترچه‌ای، جلوگیری تکرار)
- [ ] فرم ایجاد: رشته تحصیلی، `StudentMultiSelect` با جستجو
- [ ] `PackPickerTable` با جستجو، انتخاب، ویرایش زمان هر بسته
- [ ] footer خلاصه: کل زمان، کل سوالات، تعداد دفترچه‌ها، تگ بسته‌های انتخاب‌شده، «ذخیره آزمون»
- [x] حذف/کاهش استفاده از textarea `answerKey` ABCD در favor گرید (ادمین می‌تواند از بسته‌ها derive کند)

### v6-1f — مانیتورینگ و لیدربورد (12–13)

- [ ] [`app/admin/monitoring/page.tsx`](app/admin/monitoring/page.tsx) — ستون «دفترچه X از Y»، تایمر booklet/total، منوی سه‌نقطه، دکمه play
- [ ] رنگ‌بندی ردیف (در حال آزمون / تمام / غایب)
- [ ] [`app/admin/leaderboard/page.tsx`](app/admin/leaderboard/page.tsx) — از/تا تاریخ، بازه سریع (ماه‌ها)، رشته، پایه
- [ ] ستون تعداد غیبت در جدول لیدربورد

### v6-1g — حضور و مراقب — P0

- [ ] بازطراحی [`app/admin/attendance/page.tsx`](app/admin/attendance/page.tsx): ورود + **خروج**، ساعت، نوع بازدید
- [ ] نمای جدا برای نقش guard (محدودیت منو در layout)
- [ ] فرم ثبت مراجع/غیردانش‌آموز (نام، تلفن، نوع)
- [ ] گزارش روز — جدول/خروجی CSV (دکمه تا API)

### v6-1h — حسابداری — P1

- [ ] [`app/admin/accounting/page.tsx`](app/admin/accounting/page.tsx) — تب کاتالوگ خدمات، ثبت مصرف، اقساط، مانده
- [ ] صفحه جزئیات per user (`/admin/accounting/[userId]`)
- [ ] فیلدهای قیمت، توضیح، تاریخ سررسید قسط

### v6-1i — AI و دانش‌آموز

- [ ] [`app/admin/ai/page.tsx`](app/admin/ai/page.tsx) — یک input اصلی، Enter ارسال؛ context در collapse
- [x] [`app/student/exams`](app/student) — UI پاسخ: لیست شماره سوال + انتخاب ۱–۴ (`AnswerKeyGrid`)
- [ ] والد/دانش‌آموز: بدون تغییر شکست‌دهنده RAG citations

### v6-1j — کامپوننت‌های مشترک (lib/components)

- [x] `components/admin/MajorTabs.tsx`
- [x] `components/admin/ExpandableLessonRow.tsx`
- [x] `components/admin/AnswerKeyGrid.tsx`
- [x] `components/admin/StudentMultiSelect.tsx`
- [x] `components/admin/PackPickerTable.tsx`
- [ ] `components/forms/JalaliQuickTimeChips.tsx` (یا گسترش [`JalaliDateTimeInput`](components/forms/JalaliDateTimeInput.tsx))
- [ ] `components/admin/AssignmentStatusBadges.tsx` (۴ وضعیت رنگی schedules)

### DoD v6-1

- [ ] `[staging]` اسکرین‌شات P0 مسیرها در `tests/results/uat-v6/ui-*.png` (mock data مجاز)
- [ ] مسیرهای P0 بدون خطای کنسول React/Recharts
- [ ] RTL و فونت یکدست با بقیه ادمین

---

## v6-2 — اسکیما (Prisma + migrate)

**هدف:** مدل داده پشتیبان UI مرجع؛ migration یکپارچه `v6_emami_parity` (نام نهایی در PR).

**پیش‌نیاز:** قرارداد فیلدها از v6-0/v6-1 (نام enumها).

### v6-2a — User و نقش‌ها

- [ ] `User.major` (varchar: تجربی/ریاضی/انسانی/…)
- [ ] `User.gradeKey` (پایه)
- [ ] `User.userKind` (student | visitor | staff | parent_compat)
- [ ] نقش `guard` در `role` + seed کاربر مراقب در [`scripts/seed-uat.ts`](scripts/seed-uat.ts)
- [ ] migration بدون شکستن کاربران موجود (default null + backfill script اختیاری)

### v6-2b — حضور

- [ ] `AttendanceRecord.checkInAt`, `checkOutAt` (nullable)
- [ ] `AttendanceRecord.recordType` (library_visit | class | exam | daily)
- [ ] ایندکس `(sessionDate, recordType)` و `(studentId, checkInAt)`
- [ ] migration داده: رکوردهای قدیمی → `recordType=daily`

### v6-2c — حسابداری — P1

- [ ] مدل `ServiceCatalogItem` (code, title, defaultPrice, unit)
- [ ] مدل `PersonLedgerEntry` (userId, serviceId, amount, occurredAt, note)
- [ ] مدل `InstallmentPlan` (userId, totalAmount, createdAt)
- [ ] مدل `InstallmentPayment` (planId, dueAt, amount, paidAt?, status)
- [ ] view/محاسبه مانده بدهکار (query یا فیلد cache — تصمیم در PR)

### v6-2d — کتاب و برنامه — P1

- [ ] `StudyBook` (title, defaultDurationHours, sortOrder)
- [ ] `StudyBookItem` (bookId, name, durationHours, sortOrder, isSeparator)
- [ ] روابط cascade delete

### v6-2e — بسته سوال

- [ ] تصمیم: **گزینه A** `QuestionPackGroup` + `QuestionPackSeries` یا **گزینه B** گسترش `QuestionPack` با `groupId`, `major`, `seriesTitle`
- [ ] فیلدهای: `major`, `bookletNumber`, `coefficient`, `questionCount`, `durationMinutes`
- [ ] `answerKeyJson` (Json: `{ "1": 2, "2": 1, ... }`) در سری
- [ ] `answerPdfName` جدا از `fileName` (سوالات)
- [ ] migration از `question_packs` موجود → گروه‌بندی خودکار یا manual script
- [ ] به‌روز [`lib/packs/excel.ts`](lib/packs/excel.ts) برای ستون‌های جدید

### v6-2f — آزمون — P0

- [ ] `ManagedExam.entranceDeadlineMinutes` (default 15)
- [ ] `ManagedExam.extraTimeSeconds` (default 0)
- [ ] `ManagedExam.multiBooklet` (bool)
- [ ] `ManagedExam.countAbsence` (bool)
- [ ] جدول `ManagedExamPack` (managedExamId, packSeriesId, sortOrder, bookletIndex, durationOverrideMinutes)
- [ ] `ManagedExamResult.currentBookletIndex`, `answers` schema document
- [ ] حذف وابستگی انحصاری به `answerKey` متن (nullable نگه‌داری برای legacy)
- [ ] `ManagedExamEnrollment.packId` — ارزیابی نیاز؛ حذف اگر redundant

### v6-2g — برنامه‌ریزی دانش‌آموز — P0

- [ ] `StudentStudyPlan` (studentId, major, gradeKey, startAt, dueAt, status)
- [ ] `StudentPlanTopic` (planId, title, sortOrder) یا لینک به `CurriculumItem`
- [ ] `StudentAssignment` (planId, title, status, dueAt) برای badgeهای 05
- [ ] enum وضعیت تکلیف (pending | in_progress | done | overdue) — ۴ رنگ UI

### v6-2h — Curriculum

- [ ] `CurriculumItem.major` یا type جدید `track` زیر grade
- [ ] seed نمونه: دهم تجربی — زیست/شیمی/ریاضی با شماره دفترچه

### v6-2i — مستندات و migrate

- [ ] فایل migration `prisma/migrations/*_v6_emami_parity/`
- [ ] `npx prisma migrate dev` روی `[dev]`؛ `migrate deploy` روی `[staging]`
- [ ] تکمیل [`docs/schema-audit-v6.md`](docs/schema-audit-v6.md) — جدول Model → Admin/Student/API
- [ ] به‌روز [`MIGRATION_CHECKLIST.md`](MIGRATION_CHECKLIST.md)

### DoD v6-2

- [ ] `prisma validate` + generate سبز
- [ ] seed-uat داده نمونه برای pack group، exam چند دفترچه، یک plan دانش‌آموز
- [ ] بدون breaking FK روی production (nullable / مرحله‌ای)

---

## v6-3 — بک‌اند (API، سرویس، مجوز)

**هدف:** اتصال UI v6-1 به DB v6-2؛ RBAC guard/admin.

**پیش‌نیاز:** v6-2 هسته (User major, ManagedExamPack, Pack series) برای P0.

### v6-3a — مجوز و نقش‌ها

- [ ] middleware/guard: `role === 'guard'` فقط attendance + (اختیاری) جستجوی کاربر
- [ ] admin: full CRUD ماژول‌های جدید
- [ ] ثبت‌نام مراجع: `POST /api/auth/register-visitor` یا admin-only create user
- [ ] audit log برای حسابداری و حذف آزمون — [`AdminAuditLog`](prisma/schema.prisma)

### v6-3b — کتاب‌ها — P1

- [ ] `GET/POST /api/admin/books`
- [ ] `PUT/PATCH/DELETE /api/admin/books/[id]`
- [ ] `POST /api/admin/books/[id]/items/bulk` — parse خطوط + جداکننده
- [ ] validation زمان و sortOrder

### v6-3c — برنامه‌ریزی — P0

- [ ] `GET /api/admin/schedules` — لیست با assignment aggregates
- [ ] `GET /api/admin/schedules/students` — برای scheduling
- [ ] `POST /api/admin/schedules/plans` — ایجاد برنامه
- [ ] `PUT /api/admin/schedules/plans/[id]`
- [ ] `POST /api/admin/schedules/plans/[id]/duplicate`
- [ ] `DELETE /api/admin/schedules/plans/[id]`
- [ ] محاسبه badge وضعیت از `StudentAssignment`

### v6-3d — بسته سوال — P0

- [ ] `GET /api/admin/packs` — groupBy major/grade/lesson + series nested
- [ ] `POST /api/admin/packs/series` — با `answerKeyJson`
- [ ] `PATCH /api/admin/packs/series/[id]` — PDFها، زمان، تعداد
- [ ] upload جفت PDF (سوالات/پاسخ) — گسترش [`/api/admin/packs/upload`](app/api/admin/packs/upload)
- [ ] import excel — سازگار با گروه
- [ ] RAG ingest روی سری — [`lib/ai/rag/packIngest.ts`](lib/ai/rag/packIngest.ts)

### v6-3e — آزمون — P0

- [ ] `POST /api/admin/exams` — بدنه: studentIds, packs[], flags, startAt
- [ ] محاسبه server-side: `totalMinutes`, `totalQuestions`, `bookletCount`
- [ ] `GET /api/admin/exams/[id]` — detail مطابق 09.png
- [ ] `GET /api/admin/exams/[id]/results`
- [ ] `GET /api/admin/monitoring/live` — booklet index + timers
- [ ] student: heartbeat + `currentBookletIndex` — گسترش progress API موجود
- [x] نمره‌دهی از `answerKeyJson` بسته‌ها (merge کلید)
- [ ] `includeInAverage` / `countAbsence` در leaderboard logic

### v6-3f — حضور — P0

- [ ] `GET /api/admin/attendance` — فیلتر روز، نوع
- [ ] `POST /api/admin/attendance/check-in`
- [ ] `POST /api/admin/attendance/check-out`
- [ ] `GET /api/admin/attendance/report?from&to` — CSV/JSON
- [ ] guard-only روی POSTها

### v6-3g — حسابداری — P1

- [ ] CRUD ` /api/admin/accounting/services`
- [ ] `POST /api/admin/accounting/charges`
- [ ] `POST /api/admin/accounting/installments`
- [ ] `POST /api/admin/accounting/payments`
- [ ] `GET /api/admin/accounting/users/[userId]/balance`

### v6-3h — لیدربورد — P1

- [ ] گسترش [`app/api/admin/leaderboard/route.ts`](app/api/admin/leaderboard/route.ts) — query params: from, to, major, gradeKey
- [ ] join نمره میانگین از `ManagedExamResult`
- [ ] شمارش غیبت از attendance + exam flags

### v6-3i — AI

- [ ] `POST /api/ai/chat` — بدون breaking؛ پشتیبانی body تک‌فیلد `message` (context اختیاری)
- [ ] student/parent analyze بدون تغییر قرارداد v5

### v6-3j — seed، تست، اپراتور

- [ ] گسترش [`scripts/seed-uat.ts`](scripts/seed-uat.ts) — books, plan, multi-booklet exam, guard user
- [ ] `npm run test:e2e` — specهای جدید `tests/e2e/v6-*.spec.ts` (حداقل packs + exam create smoke)
- [ ] به‌روز [`tests/COPILOT-UAT-FULL.md`](tests/COPILOT-UAT-FULL.md) — فاز V6
- [ ] `[staging]` migrate + seed + اسکرین P0
- [ ] `[prod]` فقط smoke `GET` مسیرهای health؛ deploy با checklist v5+v6

### DoD v6-3

- [ ] P0 APIها با تست دستی یا e2e سبز روی `[dev]`
- [ ] action-matrix: هر دکمه UI → API → model
- [ ] گزارش `tests/results/uat-v6/report-YYYY-MM-DD.md`

---

## v6-5 — جریان پاسخ (گرید ۱–۴، merge بسته‌ها) — P0

**هدف:** یک قرارداد داده برای کلید و پاسخ دانش‌آموز؛ نمره از `answerKeyJson` بسته‌ها، نه فقط رشته ABCD دستی.

**مرجع:** [`08.png`](updates/03/08.png) (افزودن بسته) · پاسخ دانش‌آموز مثل گرید ادمین.

### قرارداد

- بسته: `answerKeyJson` → `{ "1": 2, "2": 4, ... }` (گزینه ۱–۴)
- آزمون چندبسته: merge ترتیب `ManagedExamPack.sortOrder` → کلید سراسری + `questionCount`
- legacy: `ManagedExam.answerKey` از merge (ABCD) برای سازگاری قدیمی؛ manual فقط بدون بسته

### چک‌لیست v6-5

- [x] [`lib/managedExam/answerKey.ts`](lib/managedExam/answerKey.ts) — parse/merge، `scoreStudentAnswers`، ABCD legacy
- [x] [`lib/managedExam/loadGrading.ts`](lib/managedExam/loadGrading.ts) — `getManagedExamGrading(examId)`
- [x] [`AnswerKeyGrid`](components/admin/AnswerKeyGrid.tsx) — ترتیب دکمه ۴→۳→۲→۱؛ prop `readOnly`
- [x] `POST /api/admin/exams` — پس از انتخاب packها، `answerKey` از merge
- [x] student `GET/PATCH` + `submit` — `questionCount` و نمره از merged JSON
- [x] [`app/admin/exams/page.tsx`](app/admin/exams/page.tsx) — پیش‌نمایش کلید مشتق؛ بدون اجبار textarea وقتی بسته انتخاب شده
- [x] [`app/admin/packs/page.tsx`](app/admin/packs/page.tsx) — فرم add: نام، زمان، تعداد، سپس گرید (کارت باریک)
- [x] [`app/student/exams/page.tsx`](app/student/exams/page.tsx) — `AnswerKeyGrid` به‌جای رادیوی جدا
- [x] monitoring live — `maxScore` از `questionCount` grading
- [x] `GET /api/admin/exams/summary` — تخمین سوال از `questionCount` بسته‌ها
- [x] `GET /api/admin/exams/results` — `questionCount` از بسته‌ها (نه فقط طول `answerKey`)
- [ ] ذخیرهٔ یکسان `answers` در `ManagedExamResult` (JSON) — اختیاری برای آنالیز
- [ ] UAT: ایجاد بسته با گرید → آزمون ۲ بسته → دانش‌آموز submit → نمره در monitoring/detail

### DoD v6-5

- [x] `npm run build` سبز پس از تغییرات (2026-11-07)
- [ ] یک سناریو seed-uat با ۲ بسته و کلید ناقص‌نبود در staging

---

## v6-4 — اسپایک تبلت / whiteboard / ضبط — P2

**هدف:** تصمیم فنی؛ بدون commit اجباری به اپ native در v6.

**پیش‌نیاز:** v6-3 پایدار برای کلاس آنلاین موجود.

### چک‌لیست

- [ ] سند [`docs/tablet-capture-options.md`](docs/tablet-capture-options.md): Web USB، Android companion، scrcpy/ADB، canvas همگام WebRTC
- [ ] معیارها: latency، کیفیت ضبط، نصب برای معلم، امنیت
- [ ] POC `[dev]`: نمایش stream ثانویه در [`app/admin/classes/[classId]`](app/admin/classes) (اگر feasible)
- [ ] رد/پذیرش: آیا MVP فقط «share screen از تبلت» کافی است؟
- [ ] اگر native لازم شد: backlog جدا (repo Android) — لینک در todo-v7 پیشنهادی

### DoD v6-4

- [ ] تصمیم مکتوب + توصیه MVP برای v7

---

## ترتیب پیشنهادی اجرا

1. **v6-0** (کامل)
2. **v6-2a–f + v6-2i** (هسته داده) موازی **v6-1a + v6-1d–e** (mock)
3. **v6-3d–e** (packs + exams API)
4. **v6-1** بقیه ماژول‌ها + wiring واقعی
5. **v6-2b,c,g + v6-3f,c,g** (حضور، schedules، حسابداری)
6. **v6-1h + v6-3g** (حسابداری)
7. **v6-3h + v6-1f** (leaderboard)
8. **v6-4** (موازی پایانی)

```mermaid
flowchart TD
  v60[v6-0_Audit]
  v62core[v6-2_core_schema]
  v63exam[v6-3_packs_exams]
  v61ui[v6-1_UI_wire]
  v62rest[v6-2_attendance_acct]
  v63rest[v6-3_rest_API]
  v64[v6-4_tablet]
  v60 --> v62core
  v60 --> v61ui
  v62core --> v63exam
  v63exam --> v61ui
  v61ui --> v62rest --> v63rest --> v64
```

---

## تعریف Done برای v6 (کل پروژه)

- [ ] **P0** emami parity: packs UI+API، exam multi-booklet create/detail/monitoring، schedules per-student، حضور ورود/خروج + guard
- [ ] **P1** books، accounting MVP، leaderboard filters، AI single-input UX
- [ ] **P2** tablet spike سند شده
- [ ] UAT v6 در staging با seed؛ prod بدون migration breaking + smoke
- [ ] [`docs/schema-audit-v6.md`](docs/schema-audit-v6.md) و action-matrix به‌روز

---

## ارجاع سریع فایل‌های موجود

| مسیر | نقش v6 |
|------|--------|
| [`app/admin/packs/page.tsx`](app/admin/packs/page.tsx) | بازطراحی v6-1d |
| [`app/admin/exams/page.tsx`](app/admin/exams/page.tsx) | تفکیک list/create/detail v6-1e |
| [`app/admin/monitoring/page.tsx`](app/admin/monitoring/page.tsx) | دفترچه v6-1f |
| [`app/admin/attendance/page.tsx`](app/admin/attendance/page.tsx) | ورود/خروج v6-1g |
| [`app/admin/schedule/page.tsx`](app/admin/schedule/page.tsx) | ادغام/جایگزین schedules v6-1c |
| [`prisma/schema.prisma`](prisma/schema.prisma) | v6-2 |
| [`todo-v5.md`](todo-v5.md) | ops/RAG/UAT موازی |

---

## منتقل‌شده از v5-8 → v6

- [ ] ذخیره `packIds` / junction در آزمون → **v6-2f + v6-3e** (بسته به `ManagedExamPack`)
- [ ] pack→exam در UI → **v6-1e**
- [ ] proctoring زنده پیشرفته → backlog پس از monitoring دفترچه (v6-1f)

---

*آخرین هم‌ترازی با طرح: updates/03 + plan todo-v6 reference parity.*
