# Action Matrix

آخرین به‌روزرسانی: هم‌تراز با `todo-v3.md`.  
**Target:** همهٔ ردیف‌های «ناقص» در فازهای ۳–۷ todo-v3 بسته شوند.

## Admin

| Page | Action | Current State | Target State |
|---|---|---|---|
| `app/admin/curriculum/page.tsx` | `پایه جدید` / درس / فصل | POST API؛ UI درخت mock | درخت از API + DELETE/PATCH |
| `app/admin/schedule/page.tsx` | `افزودن رویداد` | POST + GET events | Wired |
| `app/admin/schedule/page.tsx` | `برنامه جدید` / roadmap / DnD | Mock UI | API یا «فاز بعد» در UI |
| `app/admin/schedule/page.tsx` | `کپی/ویرایش/حذف` رویداد | Partial | PATCH/DELETE API + UI |
| `app/admin/exams/page.tsx` | `انتخاب فایل` | Metadata only | Upload PDF به disk |
| `app/admin/exams/page.tsx` | `ذخیره و زمان‌بندی` | POST `ManagedExam` | + فایل + audience واقعی |
| `app/admin/progress/page.tsx` | نمایش پیشرفت | `progressStore` mock | `/api/student/progress` یا admin list API |
| `app/admin/packs/page.tsx` | همه | Mock data | Prisma + CRUD |
| `app/admin/messages/page.tsx` | افزودن/حذف | Local state | API persistence |
| `app/admin/attendance/page.tsx` | `ورود` | Disabled (phase later) | Attendance API |
| `app/admin/leaderboard/page.tsx` | `خروجی/به‌روزرسانی` | No-op | Aggregate API یا disabled label |
| `app/admin/monitoring/page.tsx` | `شروع/توقف/به‌روزرسانی` | No-op | Metrics یا disabled label |
| `app/admin/classes/*` | CRUD / recordings | Wired | Monitor regressions |
| `app/admin/users/page.tsx` | CRUD / roles | Wired | Monitor |

## Student

| Page | Action | Current State | Target State |
|---|---|---|---|
| `app/student/progress/page.tsx` | تب‌ها / نمودار | API progress | Keep; seed data via DB |
| `app/student/exams/page.tsx` | `شروع آزمون` | No-op | Exam take API |
| `app/student/exams/page.tsx` | `مشاهده کارنامه` | No-op | ExamResult API |
| `app/student/schedule/page.tsx` | Self-evaluation | No-op | Schedule API یا phase later |

## Parent

| Page | Action | Current State | Target State |
|---|---|---|---|
| `app/parent/dashboard/page.tsx` | Add child / AI analysis | Wired | Keep and monitor failures |
