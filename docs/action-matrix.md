# Action Matrix

آخرین به‌روزرسانی: **todo-v5** — provider/RAG citation در UI والد/ادمین/دانش‌آموز؛ UAT staging با `npm run seed:uat` + [`tests/COPILOT-UAT-FULL.md`](../tests/COPILOT-UAT-FULL.md).

## Admin

| Page | Action | Current State | Target State |
|---|---|---|---|
| `app/admin/curriculum/page.tsx` | درخت پایه/درس/فصل | GET/POST API + UI | UAT دستی |
| `app/admin/schedule/page.tsx` | رویدادها | POST/GET/PATCH/DELETE | UAT دستی |
| `app/admin/exams/page.tsx` | آپلود PDF + پیش‌نمایش | Upload + `ExamPdfViewer` (cookie fetch) | OK |
| `app/admin/exams/page.tsx` | زمان شروع/پایان | `JalaliDateTimeInput` (شمسی) | OK |
| `app/admin/exams/page.tsx` | `ذخیره و زمان‌بندی` | POST `ManagedExam` + flags | انتساب student/pack **فاز بعد** |
| `app/admin/exams/page.tsx` | تب‌ها / نتایج | summary, results, ongoing از DB | تخلفات زنده **فاز بعد** |
| `app/admin/progress/page.tsx` | پیشرفت + تحلیل هوشمند | API + `POST /api/ai/analyze` Modal | OK |
| `app/admin/settings/ai/page.tsx` | تنظیمات provider/کلید | `GET/PATCH /api/admin/settings/ai` | OK |
| `app/admin/ai/page.tsx` | copilot | `POST /api/ai/chat` | OK |
| `app/admin/faq/page.tsx` | FAQ RAG | `/api/admin/faq` | OK |
| `app/admin/packs/page.tsx` | CRUD + import اکسل | Prisma + curriculum dropdown | UAT |
| `app/admin/messages/page.tsx` | افزودن/حذف | API | UAT کوتاه |
| `app/admin/attendance/page.tsx` | ورود | API | UAT |
| `app/admin/leaderboard/page.tsx` | لیست | Aggregate API | OK |
| `app/admin/monitoring/page.tsx` | لیست شرکت‌کنندگان | `GET /api/admin/monitoring/live` | کنترل/پیشرفت زنده **فاز بعد** |
| `app/admin/classes/*` | CRUD / recordings | Wired | Monitor regressions |
| `app/admin/users/page.tsx` | CRUD / roles | Wired | Monitor |

## Student

| Page | Action | Current State | Target State |
|---|---|---|---|
| `app/student/progress/page.tsx` | تب‌ها / نمودار | API progress | OK |
| `app/student/exams/page.tsx` | شروع / submit / heartbeat | API + progress PATCH | OK |
| `app/student/schedule/page.tsx` | رویدادها | GET API | UAT |

## Parent

| Page | Action | Current State | Target State |
|---|---|---|---|
| `app/parent/dashboard/page.tsx` | فرزند / تحلیل هوشمند | API + `POST /api/ai/analyze` + RAG | OK |
