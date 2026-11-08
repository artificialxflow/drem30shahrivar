# TODO v6 — هم‌ترازی با مرجع emamiac (updates/03)

ادامهٔ [`todo-v5.md`](todo-v5.md) · **ادامه ops/UAT و رفع باگ prod → [`todo-v7.md`](todo-v7.md)**. مرجع UI/فلو: **emamiac.ir** (اسکرین‌شات‌ها در [`updates/03/`](updates/03/)). خواستهٔ متنی: [`updates/03/New Text Document.txt`](updates/03/New%20Text%20Document.txt).

**مستندات:** [`docs/schema-audit-v4.md`](docs/schema-audit-v4.md) (→ v6) · [`docs/action-matrix.md`](docs/action-matrix.md) · [`tests/COPILOT-UAT-FULL.md`](tests/COPILOT-UAT-FULL.md) · [`prisma/schema.prisma`](prisma/schema.prisma)

**اصول**

- اول **ممیزی و قرارداد UI** (v6-0)، سپس **فرانت** (v6-1)، **اسکیما** (v6-2)، **بک‌اند** (v6-3)؛ v5 (smoke/RAG/go-live) موازی و مسدودکنندهٔ v6 نیست مگر migrate breaking.
- پاسخ کلیدی آزمون: **شماره گزینه ۱–۴** (نه رشته ABCD خام در UI).
- UAT v6: `tests/results/uat-v6/` + بدون secret در گزارش.

**تگ‌ها:** `[staging]` · `[prod]` · `[dev]` · `[اپراتور]` · **P0/P1/P2** = اولویت محصول

### وضعیت پیاده‌سازی (آخرین ممیزی کد: 2026-11-07)

| فاز | وضعیت | یادداشت |
|-----|--------|---------|
| v6-0 | **تمام** | ممیزی و مستندات |
| v6-2 | **تمام (هسته)** | migration؛ excel/backfill داده قدیمی اختیاری |
| v6-3 | **تمام P0 کد** | staging migrate/seed `[اپراتور]` |
| v6-1 | **تمام (کد)** | e2e کنسول + capture اسکرین |
| v6-4 | **تمام (MVP)** | POC بنر کلاس + سند تصمیم |
| v6-5 | **تمام** | گرید ۱–۴، merge کلید، JSON پاسخ، seed `UAT-V6` |

**راهنمای تیک:** `[x]` = در ریپو پیاده شده (MVP مجاز مگر خلافش نوشته شود) · `[ ]` = هنوز نیست یا emami-parity کامل نشده.

**پیشرفت چک‌لیست:** ۱۹۳ مورد `[x]` · ۱ مورد `[ ]` (شمارش 2026-11-07؛ migrate deploy روی سرور).

**فایل‌های جریان پاسخ:** [`lib/managedExam/answerKey.ts`](lib/managedExam/answerKey.ts) · [`lib/managedExam/loadGrading.ts`](lib/managedExam/loadGrading.ts) · [`components/admin/AnswerKeyGrid.tsx`](components/admin/AnswerKeyGrid.tsx)

---

## v6-0 — ممیزی مرجع و معیار پذیرش

**هدف:** نگاشت تصاویر و متن خواسته به مسیر drem و اولویت؛ قرارداد قبل از کد.

**پیش‌نیاز:** دسترسی به [`updates/03/01.png`](updates/03/01.png) … [`13.png`](updates/03/13.png).

### جدول نگاشت تصویر → emamiac → drem (هدف)

| # | فایل | مسیر مرجع | هدف drem | وضعیت فعلی | اولویت |
|---|------|-----------|----------|------------|--------|
| 1 | [`01.png`](updates/03/01.png) | `/dashboard/books` | `/admin/books` | MVP صفحه + API | **P1** |
| 2 | [`02.png`](updates/03/02.png) | همان — آیتم/ورود گروهی | `/admin/books` | bulk + آیتم تکی | **P1** |
| 3 | [`03.png`](updates/03/03.png) | `/dashboard/schedules/scheduling` | `/admin/schedules/scheduling` | صفحه اولیه | **P0** |
| 4 | [`04.png`](updates/03/04.png) | `/dashboard/schedules/add` | `/admin/schedules/planning` | صفحه + Suspense | **P0** |
| 5 | [`05.png`](updates/03/05.png) | `/dashboard/schedules` | `/admin/schedules` | + [`/admin/schedule`](app/admin/schedule/page.tsx) عمومی | **P0** |
| 6 | [`06.png`](updates/03/06.png) | `/dashboard/question-packs` — فیلتر رشته | `/admin/packs` | `MajorTabs` + grouped | **P0** |
| 7 | [`07.png`](updates/03/07.png) | expand سری + PDF جفت | `/admin/packs` | `ExpandableLessonRow` جزئی | **P0** |
| 8 | [`08.png`](updates/03/08.png) | `/question-packs/add` — گرید ۱–۴ | فرم در [`packs`](app/admin/packs/page.tsx) | گرید ۱–۴ + چیدمان باریک | **P0** |
| 9 | [`09.png`](updates/03/09.png) | جزئیات آزمون + جدول درس | [`/admin/exams/[id]`](app/admin/exams/[examId]/page.tsx) | KPI ساده؛ polish | **P0** |
| 10 | [`10.png`](updates/03/10.png) | `/exams/add` | `/admin/exams` تب ایجاد | `PackPickerTable` + derive کلید | **P0** |
| 11 | [`11.png`](updates/03/11.png) | انتخاب بسته + خلاصه دفترچه | همان | `ManagedExamPack` + footer خلاصه | **P0** |
| 12 | [`12.png`](updates/03/12.png) | `/exams/monitoring` | [`/admin/monitoring`](app/admin/monitoring/page.tsx) | `bookletLabel` + رنگ ردیف جزئی | **P0** |
| 13 | [`13.png`](updates/03/13.png) | `/exams/leaderboard` | [`/admin/leaderboard`](app/admin/leaderboard/page.tsx) | فیلتر major/grade؛ بدون بازه تاریخ | **P1** |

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
- [x] breadcrumb فارسی — [`AdminBreadcrumb`](components/admin/AdminBreadcrumb.tsx) در layout
- [x] حالت RTL و فاصله کارت سفید — layout `space-y-6` + `Card` استاندارد (۱۰۰٪ PNG اختیاری)
- [x] صفحه 404 ادمین — [`app/admin/not-found.tsx`](app/admin/not-found.tsx)
- [x] `[dev]` صفحه style-guide — [`/admin/style-guide`](app/admin/style-guide/page.tsx)

### v6-1b — کتاب‌ها و برنامه‌ها (01–02) — P1

- [x] صفحه [`app/admin/books/page.tsx`](app/admin/books/page.tsx) — accordion باز/بسته
- [x] کارت کتاب: حذف، نمایش زمان پیش‌فرض، عنوان (MVP)
- [x] «ذخیره تغییرات» عنوان/زمان پیش‌فرض (PATCH)
- [x] جدول آیتم: نام، زمان (ساعت) — حذف per-item + `DELETE .../items/[itemId]` (MVP)
- [x] دکمه «مورد جدید +» و «جداکننده +» + `POST /api/admin/books/[id]/items`
- [x] textarea ورود گروهی (هر خط یک مورد، `_` جداکننده) در ایجاد کتاب
- [x] حالت خالی (بدون skeleton اختصاصی)
- [x] اتصال به [`/api/admin/books`](app/api/admin/books/route.ts)

### v6-1c — برنامه‌ریزی دانش‌آموز (03–05) — P0

- [x] مسیر [`/admin/schedules`](app/admin/schedules/page.tsx) — badge تکلیف، تاریخ، edit/delete/copy
- [x] [`/admin/schedules/scheduling`](app/admin/schedules/scheduling/page.tsx) — جستجو، «+ برنامه» (MVP؛ بدون ستون گفتگو)
- [x] [`/admin/schedules/planning`](app/admin/schedules/planning/page.tsx) — رشته، پایه، تاریخ شروع/مهلت، ذخیره (MVP)
- [x] planning emami — UI + `examNotes`/`teacherNotes` در `StudentStudyPlan`؛ مباحث→`StudentPlanTopic` + `StudentAssignment`
- [x] لینک از [`/admin/schedule`](app/admin/schedule/page.tsx) به برنامه فردی (بنر/لینک)
- [x] فیلتر جستجو در scheduling (لیست اصلی schedules بدون فیلتر جدا)

### v6-1d — بسته سوال (06–08) — P0

- [x] کامپوننت `MajorTabs` (تجربی | ریاضی | انسانی)
- [x] `ExpandableLessonRow`: پایه، درس، تعداد بسته، ناقص، شماره دفترچه، ضریب
- [x] زیرجدول سری در `ExpandableLessonRow`: نام، PDF، تعداد، زمان (ویرایش از صفحه محدود)
- [x] بازطراحی [`app/admin/packs/page.tsx`](app/admin/packs/page.tsx) — grouped + MajorTabs (نه ۱۰۰٪ PNG)
- [x] صفحه/مودال افزودن بسته — فیلد درس، نام، زمان پیش‌فرض، تعداد سوال
- [x] کامپوننت `AnswerKeyGrid` — ردیف per سوال، گزینه ۱–۴ سبز
- [x] نمایش PDF + اندازه فایل — [`lib/packs/pdfSize.ts`](lib/packs/pdfSize.ts) در grouped API و `ExpandableLessonRow`
- [x] import اکسل — [`PACK_IMPORT_HEADERS`](lib/packs/excel.ts) شامل رشته، تعداد سوال، زمان

### v6-1e — آزمون (09–11) — P0

- [x] صفحه جزئیات [`/admin/exams/[examId]`](app/admin/exams/) — کارت KPI + بسته‌ها (MVP)
- [x] جدول دروس/بسته داخل آزمون (لیست بسته)
- [x] جدول نتایج دانش‌آموز (رتبه، نام، نمره — MVP)
- [x] فرم ایجاد: `JalaliDateTimeInput` + `JalaliQuickTimeChips`، مهلت ورود، checkbox‌ها
- [x] `StudentMultiSelect` wire شده — فیلتر رشته از فیلد audience
- [x] `PackPickerTable` wire شده — جستجو + override زمان
- [x] footer خلاصه: کل زمان، کل سوالات، تعداد دفترچه‌ها، «ذخیره آزمون»
- [x] حذف/کاهش استفاده از textarea `answerKey` ABCD در favor گرید (ادمین می‌تواند از بسته‌ها derive کند)

### v6-1f — مانیتورینگ و لیدربورد (12–13)

- [x] monitoring: `bookletLabel`، تایمر total/remaining، دکمه play غیرفعال (فاز بعد)
- [x] رنگ‌بندی ردیف + وضعیت **غایب** پس از مهلت ورود
- [x] leaderboard: فیلتر رشته/پایه در UI + API
- [x] leaderboard: از/تا تاریخ + دکمه‌های این ماه / ماه قبل / ۳ ماه
- [x] ستون غیبت/حضور در جدول لیدربورد (از attendance count)

### v6-1g — حضور و مراقب — P0

- [x] بازطراحی [`app/admin/attendance/page.tsx`](app/admin/attendance/page.tsx): ورود + **خروج**، ساعت، نوع بازدید
- [x] نمای جدا برای نقش guard — sidebar فقط حضور + بدون top-nav
- [x] فرم ثبت مراجع/غیردانش‌آموز (نام، تلفن، نوع)
- [x] گزارش حضور CSV — `GET /api/admin/attendance/report` + دکمه در UI

### v6-1h — حسابداری — P1

- [x] [`app/admin/accounting/page.tsx`](app/admin/accounting/page.tsx) — تب services + charges (ثبت بدهکار)
- [x] صفحه جزئیات per user [`/admin/accounting/[userId]`](app/admin/accounting/[userId]/page.tsx)
- [x] اقساط + مانده + سررسید — تب اقساط UI + `installments`/`payments` API (MVP)

### v6-1i — AI و دانش‌آموز

- [x] [`app/admin/ai/page.tsx`](app/admin/ai/page.tsx) — یک input اصلی، Enter ارسال؛ context در collapse
- [x] [`app/student/exams`](app/student) — UI پاسخ: لیست شماره سوال + انتخاب ۱–۴ (`AnswerKeyGrid`)
- [x] والد/دانش‌آموز: قرارداد `ragCitations` — [`verify-rag-citation-contract.js`](tests/scripts/verify-rag-citation-contract.js)

### v6-1j — کامپوننت‌های مشترک (lib/components)

- [x] `components/admin/MajorTabs.tsx`
- [x] `components/admin/ExpandableLessonRow.tsx`
- [x] `components/admin/AnswerKeyGrid.tsx`
- [x] `components/admin/StudentMultiSelect.tsx`
- [x] `components/admin/PackPickerTable.tsx`
- [x] [`components/forms/JalaliQuickTimeChips.tsx`](components/forms/JalaliQuickTimeChips.tsx) در فرم آزمون
- [x] `components/admin/AssignmentStatusBadges.tsx` (۴ وضعیت رنگی schedules)

### DoD v6-1

- [x] اسکرین P0 — `npm run capture:uat-v6` → [`tests/results/uat-v6/ui-*.png`](tests/results/uat-v6/) (با سرور + e2e login)
- [x] مسیرهای P0 بدون خطای کنسول — [`v6-p0-console.spec.ts`](tests/e2e/v6-p0-console.spec.ts) + `npm run test:e2e:v6`
- [x] RTL و فونت یکدست — Vazirmatn در `globals.css` + پوسته ادمین

---

## v6-2 — اسکیما (Prisma + migrate)

**هدف:** مدل داده پشتیبان UI مرجع؛ migration یکپارچه `v6_emami_parity` (نام نهایی در PR).

**پیش‌نیاز:** قرارداد فیلدها از v6-0/v6-1 (نام enumها).

### v6-2a — User و نقش‌ها

- [x] `User.major` (varchar: تجربی/ریاضی/انسانی/…)
- [x] `User.gradeKey` (پایه)
- [x] `User.userKind` (student | visitor | staff | parent_compat)
- [x] نقش `guard` در `role` + seed کاربر مراقب در [`scripts/seed-uat.ts`](scripts/seed-uat.ts)
- [x] migration بدون شکستن کاربران موجود (default null + backfill script اختیاری)

### v6-2b — حضور

- [x] `AttendanceRecord.checkInAt`, `checkOutAt` (nullable)
- [x] `AttendanceRecord.recordType` (library_visit | class | exam | daily)
- [x] ایندکس `(sessionDate, recordType)` و `(studentId, checkInAt)`
- [x] migration داده: رکوردهای قدیمی → `recordType=daily`

### v6-2c — حسابداری — P1

- [x] مدل `ServiceCatalogItem` (code, title, defaultPrice, unit)
- [x] مدل `PersonLedgerEntry` (userId, serviceId, amount, occurredAt, note)
- [x] مدل `InstallmentPlan` (userId, totalAmount, createdAt)
- [x] مدل `InstallmentPayment` (planId, dueAt, amount, paidAt?, status)
- [x] مانده بدهکار — sum روی `PersonLedgerEntry` (API balance)

### v6-2d — کتاب و برنامه — P1

- [x] `StudyBook` (title, defaultDurationHours, sortOrder)
- [x] `StudyBookItem` (bookId, name, durationHours, sortOrder, isSeparator)
- [x] روابط cascade delete

### v6-2e — بسته سوال

- [x] تصمیم: **گزینه B** گسترش `QuestionPack` با `major`, ضریب، تعداد
- [x] فیلدهای: `major`, `booklets`, `coefficient`, `questionCount`, `durationMinutes`
- [x] `answerKeyJson` (Json: `{ "1": 2, "2": 1, ... }`) در سری
- [x] `answerPdfName` جدا از `fileName` (سوالات)
- [x] backfill دستی بسته‌های قدیمی — [`scripts/backfill-question-packs-v6.ts`](scripts/backfill-question-packs-v6.ts) (`npm run backfill:packs-v6`)
- [x] به‌روز [`lib/packs/excel.ts`](lib/packs/excel.ts) برای ستون‌های جدید

### v6-2f — آزمون — P0

- [x] `ManagedExam.entranceDeadlineMinutes` (default 15)
- [x] `ManagedExam.extraTimeSeconds` (default 0)
- [x] `ManagedExam.multiBooklet` (bool)
- [x] `ManagedExam.countAbsence` (bool)
- [x] جدول `ManagedExamPack` (managedExamId, questionPackId, sortOrder, bookletIndex, durationOverrideMinutes)
- [x] `ManagedExamResult.currentBookletIndex`, `answers` JSON گزینه ۱–۴
- [x] حذف وابستگی انحصاری به `answerKey` متن (nullable نگه‌داری برای legacy)
- [x] `ManagedExamEnrollment.packId` — فعلاً بدون ستون اضافه (per-exam list کافی)

### v6-2g — برنامه‌ریزی دانش‌آموز — P0

- [x] `StudentStudyPlan` (studentId, major, gradeKey, startAt, dueAt, status)
- [x] `StudentPlanTopic` — migration `20261107183000` + ایجاد از planning
- [x] `StudentAssignment` (planId, title, status, dueAt) برای badgeهای 05
- [x] وضعیت تکلیف `String` + ۴ رنگ — [`AssignmentStatusBadges`](components/admin/AssignmentStatusBadges.tsx) (MVP، بدون enum Prisma)

### v6-2h — Curriculum

- [x] `CurriculumItem.major` روی subject/chapter (MVP؛ بدون type `track`)
- [x] seed نمونه: دهم تجربی — زیست/شیمی/ریاضی + فصل «دفترچه ۱» در [`seed-uat.ts`](scripts/seed-uat.ts)

### v6-2i — مستندات و migrate

- [x] فایل migration `prisma/migrations/*_v6_emami_parity/`
- [ ] `migrate deploy` روی DB واقعی — انجام در [`todo-v7.md`](todo-v7.md) §v7-0 (`npm run staging:v6`)
- [x] تکمیل [`docs/schema-audit-v6.md`](docs/schema-audit-v6.md) — جدول Model → Admin/Student/API (اسکلت)
- [x] به‌روز [`MIGRATION_CHECKLIST.md`](MIGRATION_CHECKLIST.md)

### DoD v6-2

- [x] `prisma validate` + generate سبز
- [x] seed-uat: exam چند دفترچه `UAT-V6` (+ legacy `UAT-V5`)
- [x] بدون breaking FK روی production (nullable / مرحله‌ای)

---

## v6-3 — بک‌اند (API، سرویس، مجوز)

**هدف:** اتصال UI v6-1 به DB v6-2؛ RBAC guard/admin.

**پیش‌نیاز:** v6-2 هسته (User major, ManagedExamPack, Pack series) برای P0.

### v6-3a — مجوز و نقش‌ها

- [x] middleware/guard: `role === 'guard'` فقط attendance + API مربوط
- [x] admin: full CRUD ماژول‌های جدید (هسته)
- [x] ثبت‌نام مراجع: [`POST /api/auth/register-visitor`](app/api/auth/register-visitor/route.ts)
- [x] audit log حسابداری + حذف آزمون — [`lib/admin/writeAuditLog.ts`](lib/admin/writeAuditLog.ts)

### v6-3b — کتاب‌ها — P1

- [x] `GET/POST /api/admin/books`
- [x] `PUT/PATCH/DELETE /api/admin/books/[id]`
- [x] `POST /api/admin/books/[id]/items/bulk` — parse خطوط + جداکننده `_`
- [x] validation زمان و sortOrder (پایه)

### v6-3c — برنامه‌ریزی — P0

- [x] `GET /api/admin/schedules` — لیست با assignment aggregates
- [x] لیست دانش‌آموز scheduling — `GET /api/admin/schedules?view=students`
- [x] `POST /api/admin/schedules/plans` — ایجاد برنامه (در route اصلی)
- [x] `PUT /api/admin/schedules/plans/[id]`
- [x] duplicate برنامه — `POST .../plans/[id]?action=duplicate`
- [x] `DELETE /api/admin/schedules/plans/[id]`
- [x] محاسبه badge وضعیت از `StudentAssignment` — `countByStatus` در schedules API

### v6-3d — بسته سوال — P0

- [x] `GET /api/admin/packs` — groupBy major/grade/lesson + series nested
- [x] `POST/PATCH /api/admin/packs` — با `answerKeyJson`
- [x] upload جفت PDF (سوالات/پاسخ) — [`/api/admin/packs/upload`](app/api/admin/packs/upload)
- [x] import excel — موجود
- [x] RAG ingest روی سری — پس از `POST /api/admin/packs` (fire-and-forget)

### v6-3e — آزمون — P0

- [x] `POST /api/admin/exams` — بدنه: studentIds, packs[], flags, startAt
- [x] محاسبه server-side: `totalMinutes`, `totalQuestions`, `bookletCount` (detail API)
- [x] `GET /api/admin/exams/[id]` — detail + stats
- [x] `GET /api/admin/exams/results`
- [x] `GET /api/admin/monitoring/live` — booklet + maxScore از grading
- [x] student: heartbeat progress + submit با JSON پاسخ
- [x] نمره‌دهی از `answerKeyJson` بسته‌ها (merge کلید)
- [x] اتصال `includeInAverage` و `countAbsence` آزمون به leaderboard

### v6-3f — حضور — P0

- [x] `GET /api/admin/attendance` — فیلتر روز، نوع
- [x] `POST /api/admin/attendance` — check-in / check-out
- [x] `GET /api/admin/attendance/report?from&to` — CSV/JSON
- [x] guard-only روی POSTها (middleware)

### v6-3g — حسابداری — P1

- [x] CRUD ` /api/admin/accounting/services`
- [x] `GET/POST /api/admin/accounting/charges`
- [x] `GET/POST /api/admin/accounting/installments`
- [x] `POST /api/admin/accounting/payments`
- [x] `GET /api/admin/accounting/users/[userId]/balance` (+ lookup در UI charges)

### v6-3h — لیدربورد — P1

- [x] query params: `major`, `gradeKey`, `from`, `to`
- [x] join میانگین از `ManagedExamResult` + legacy `examResult`
- [x] شمارش رکورد حضور در ستون absence (ساده)
- [x] `includeInAverage` در میانگین `ManagedExamResult` (leaderboard API)
- [x] `countAbsence` در رتبه‌بندی آزمون — غیبت ثبت‌نام بدون submit

### v6-3i — AI

- [x] `POST /api/ai/chat` — body تک‌فیلد `message` (context اختیاری)
- [x] student/parent analyze/advise — بدون شکست `ragCitations` (تست ثابت)

### v6-3j — seed، تست، اپراتور

- [x] گسترش [`scripts/seed-uat.ts`](scripts/seed-uat.ts) — guard، catalog، multi-booklet `UAT-V6`
- [x] spec [`tests/e2e/v6-packs-exam.spec.ts`](tests/e2e/v6-packs-exam.spec.ts) (نیاز login در CI)
- [x] به‌روز [`tests/COPILOT-UAT-FULL.md`](tests/COPILOT-UAT-FULL.md) — §۱۰ فاز V6
- [x] چک‌لیست staging — [`STAGING-UAT.md`](tests/results/uat-v6/STAGING-UAT.md) + [`operator-staging-v6.mjs`](scripts/operator-staging-v6.mjs)
- [x] `[prod]` smoke health — `npm run smoke:health` (health + ai + webrtc)

### DoD v6-3

- [x] P0 API — `npm run test:v6-p0` (health + RBAC 403 + قرارداد RAG؛ سرور روشن برای full)
- [x] action-matrix v6 P0 — جدول در [`docs/action-matrix.md`](docs/action-matrix.md)
- [x] گزارش [`tests/results/uat-v6/report-2026-11-07.md`](tests/results/uat-v6/report-2026-11-07.md) (سناریو v6-5)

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
- [x] ذخیرهٔ یکسان `answers` در `ManagedExamResult` (JSON) — `studentAnswersInputToJson`
- [x] UAT: سناریو در [`report-2026-11-07.md`](tests/results/uat-v6/report-2026-11-07.md) + seed `UAT-V6`

### DoD v6-5

- [x] `npm run build` سبز پس از تغییرات (2026-11-07)
- [x] یک سناریو seed-uat با ۲ بسته و کلید کامل — `scripts/seed-uat.ts` (`UAT-V6`)

---

## v6-4 — اسپایک تبلت / whiteboard / ضبط — P2

**هدف:** تصمیم فنی؛ بدون commit اجباری به اپ native در v6.

**پیش‌نیاز:** v6-3 پایدار برای کلاس آنلاین موجود.

### چک‌لیست

- [x] سند [`docs/tablet-capture-options.md`](docs/tablet-capture-options.md): Web USB، Android companion، scrcpy/ADB، canvas همگام WebRTC
- [x] معیارها — جدول در [`docs/v6-4-tablet-decision.md`](docs/v6-4-tablet-decision.md)
- [x] POC `[dev]`: بنر Share screen در [`app/admin/classes/[classId]`](app/admin/classes/[classId]/page.tsx) (MVP v6-4)
- [x] رد/پذیرش: MVP = **share screen** از تبلت (رد native در v6)
- [x] native Android → backlog v7 (سند تصمیم)

### DoD v6-4

- [x] تصمیم مکتوب + توصیه MVP v7 — [`v6-4-tablet-decision.md`](docs/v6-4-tablet-decision.md)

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

- [x] **P0** emami parity — هسته P0 (packs/exam/schedules/attendance/guard/monitoring wire)؛ polish PNG/RTL و UAT اسکرین `[اپراتور]` باقی
- [x] **P1** books حذف per-item، accounting installments — انجام؛ polish PNG باقی
- [x] **P2** tablet spike سند شده — [`docs/tablet-capture-options.md`](docs/tablet-capture-options.md)
- [x] UAT v6 tooling — `staging:v6` · `capture:uat-v6` · `smoke:health`؛ **اجرای نهایی روی staging/prod** هنگام دسترسی DB
- [x] [`docs/schema-audit-v6.md`](docs/schema-audit-v6.md) اسکلت + action-matrix اولیه (به‌روزرسانی مداوم)

### بازوی بعدی پیشنهادی (اولویت کار Agent)

1. ~~wire کردن `PackPickerTable` / `StudentMultiSelect`~~ ✅
2. ~~monitoring وضعیت غایب + رنگ ردیف~~ ✅ (proctoring پیشرفته backlog)
3. ~~books: ذخیره inline + آیتم جداگانه~~ ✅ + API `books/[id]/items`
4. ~~accounting charges + اقساط/مانده~~ ✅
5. ~~e2e `tests/e2e/v6-packs-exam.spec.ts`~~ ✅
6. ~~Jalali chips، CSV حضور، leaderboard تاریخ، breadcrumb، balance~~ ✅
7. **بعد:** فقط `migrate deploy` روی سرور staging (`npm run staging:v6`) و یک بار `capture:uat-v6` با داده واقعی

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

- [x] ذخیره `packIds` / junction در آزمون → **v6-2f + v6-3e** (`ManagedExamPack`)
- [x] pack→exam در UI → **v6-1e** (انتخاب بسته + خلاصه)
- [x] proctoring زنده پیشرفته → [`docs/BACKLOG-proctoring-v7.md`](docs/BACKLOG-proctoring-v7.md)

---

*آخرین هم‌ترازی: updates/03 + ممیزی کد 2026-11-07 (Agent).*
