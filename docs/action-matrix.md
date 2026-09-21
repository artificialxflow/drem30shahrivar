# Action Matrix

## Admin

| Page | Action | Current State | Target State |
|---|---|---|---|
| `app/admin/curriculum/page.tsx` | `پایه جدید` | No-op | Persist grade via API |
| `app/admin/curriculum/page.tsx` | `افزودن درس` | No-op | Persist subject via API |
| `app/admin/curriculum/page.tsx` | `فصل جدید` | No-op | Persist chapter via API |
| `app/admin/schedule/page.tsx` | `افزودن رویداد` | No-op | Persist schedule event via API |
| `app/admin/schedule/page.tsx` | `برنامه جدید` | No-op | Persist plan via API |
| `app/admin/schedule/page.tsx` | `کپی/ویرایش/حذف` | No-op | Wire to update/delete APIs |
| `app/admin/exams/page.tsx` | `انتخاب فایل` | No-op | Select and attach file metadata |
| `app/admin/exams/page.tsx` | `ذخیره و زمان‌بندی` | No-op | Persist exam via API |
| `app/admin/attendance/page.tsx` | `ورود` | No-op | Disabled with explicit reason (phase later) |
| `app/admin/leaderboard/page.tsx` | `خروجی/به‌روزرسانی` | No-op | Disabled with explicit reason (phase later) |
| `app/admin/monitoring/page.tsx` | `شروع/توقف/به‌روزرسانی` | No-op | Disabled with explicit reason (phase later) |

## Student

| Page | Action | Current State | Target State |
|---|---|---|---|
| `app/student/exams/page.tsx` | `شروع آزمون` | No-op | Future wiring (phase later) |
| `app/student/exams/page.tsx` | `مشاهده کارنامه` | No-op | Future wiring (phase later) |
| `app/student/schedule/page.tsx` | Self-evaluation buttons | No-op | Future wiring (phase later) |

## Parent

| Page | Action | Current State | Target State |
|---|---|---|---|
| `app/parent/dashboard/page.tsx` | Add child / AI analysis | Wired | Keep and monitor failures |

