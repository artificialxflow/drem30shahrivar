# Action Matrix

آخرین به‌روزرسانی: **todo-v7** — fixهای UAT + smoke/health عمومی (2026-11-08).

## v7 — اضافه نسبت به v6

| ناحیه | تغییر | فایل / API |
|-------|--------|------------|
| Smoke | `GET /api/health/ready`, `GET /api/ai/health` بدون auth | `middleware.ts`, `scripts/smoke-health.mjs` |
| Packs | فیلتر major در جدول + PDF پاسخنامه | `app/admin/packs/page.tsx` |
| Exams | confirm قبل از ذخیره | `app/admin/exams/page.tsx` |
| Schedules | لینک planning با `studentId` | `app/admin/schedules/page.tsx` |
| Accounting | لینک per-user از charges | `app/admin/accounting/page.tsx` |
| IA منو | برچسب یکسان + quick nav فقط داشبورد | `AdminLayout`, `lib/admin/adminQuickNav.ts` |

---

آخرین به‌روزرسانی قبلی: **todo-v6** — هم‌ترازی emamiac؛ ستون **هدف v6**.

**هدف v6 (خلاصه):** چند دفترچه + junction بسته؛ بسته با رشته؛ schedules per-student؛ حضور ورود/خروج؛ حسابداری MVP.

## Admin

| Page | Action | Current State | Target State | هدف v6 |
|---|---|---|---|---|
| `app/admin/curriculum/page.tsx` | درخت پایه/درس/فصل | GET/POST API + UI | UAT دستی | فیلد major اختیاری |
| `app/admin/schedule/page.tsx` | رویدادها | POST/GET/PATCH/DELETE | UAT دستی | لینک به schedules فردی |
| `app/admin/schedules/*` | برنامه دانش‌آموز | — | CRUD plan | **v6 P0** |
| `app/admin/books/page.tsx` | کتاب و آیتم | — | CRUD + bulk | **v6 P1** |
| `app/admin/exams/page.tsx` | ذخیره آزمون | POST + students | + packs + flags | **v6 P0** |
| `app/admin/exams/[id]` | جزئیات | — | detail + results | **v6 P0** |
| `app/admin/packs/page.tsx` | CRUD | جدول تخت | گروه رشته/درس | **v6 P0** |
| `app/admin/attendance/page.tsx` | حضور | ورود فقط | ورود/خروج + guard | **v6 P0** |
| `app/admin/accounting/page.tsx` | حسابداری | — | MVP | **v6 P1** |
| `app/admin/monitoring/page.tsx` | مانیتورینگ | progress % | دفترچه X/Y | **v6 P0** |
| `app/admin/leaderboard/page.tsx` | لیدربورد | ساده | فیلتر تاریخ/رشته | **v6 P1** |
| `app/admin/ai/page.tsx` | copilot | ۲ textarea | چت تک‌فیلد | **v6 P1** |
| سایر admin v5 | — | wired | regressions | بدون شکست |

## Student

| Page | Action | Current State | Target State | هدف v6 |
|---|---|---|---|---|
| `app/student/exams/page.tsx` | پاسخ | ABCD/text | گزینه ۱–۴ لیست | **v6 P0** |
| `app/student/schedule/page.tsx` | رویدادها | GET API | + plan topics | v6 |

## Parent

| Page | Action | Current State | Target State | هدف v6 |
|---|---|---|---|---|
| `app/parent/dashboard/page.tsx` | تحلیل | RAG OK | — | — |

## v6 P0 — دکمه → API → model (2026-11-07)

| UI | دکمه/اقدام | API | مدل/یادداشت |
|----|-------------|-----|-------------|
| `books` | ذخیره کتاب | `PATCH /api/admin/books/[id]` | `StudyBook` |
| `books` | ورود گروهی آیتم | `POST .../items/bulk` | `StudyBookItem` |
| `schedules/planning` | ذخیره برنامه | `POST /api/admin/schedules` | `StudentStudyPlan`, `StudentPlanTopic`, `StudentAssignment` |
| `packs` | افزودن بسته | `POST /api/admin/packs` | `QuestionPack` + RAG ingest |
| `exams` | ذخیره آزمون | `POST /api/admin/exams` | `ManagedExam`, `ManagedExamPack` |
| `exams/[id]` | حذف آزمون | `DELETE /api/admin/exams/[id]` | cascade + `AdminAuditLog` |
| `attendance` | ثبت ورود/خروج | `POST /api/admin/attendance` | `AttendanceRecord` |
| `attendance` | CSV گزارش | `GET /api/admin/attendance/report` | export |
| `accounting` | ثبت بدهکار | `POST .../charges` | `PersonLedgerEntry` + audit |
| `accounting` | طرح اقساط | `POST .../installments` | `InstallmentPlan` + audit |
| `accounting` | ثبت پرداخت | `POST .../payments` | `InstallmentPayment` + audit |
| `leaderboard` | فیلتر تاریخ | `GET /api/admin/leaderboard?from&to` | `ManagedExamResult` + attendance |
| `monitoring` | زنده | `GET /api/admin/monitoring/live` | `ManagedExamResult` progress |
| `student/exams` | ارسال پاسخ | `POST .../submit` | `ManagedExamResult.answers` JSON |
| parent/student dashboard | تحلیل AI | `POST /api/ai/analyze` / `advise` | `ragCitations` بدون تغییر قرارداد v5 |
