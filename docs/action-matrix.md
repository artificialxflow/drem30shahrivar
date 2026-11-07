# Action Matrix

آخرین به‌روزرسانی: **todo-v6** — هم‌ترازی emamiac؛ ستون **هدف v6**.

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
