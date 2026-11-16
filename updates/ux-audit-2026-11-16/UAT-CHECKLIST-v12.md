# UAT چک‌لیست v12 — نسبت به گزارش UX 2026-11-16

مرجع: [`UX-AUDIT-REPORT.md`](./UX-AUDIT-REPORT.md) · اسکرین‌شات‌ها: [`screenshots/`](./screenshots/)

| # | یافته گزارش | وضعیت v12 | شواهد |
|---|-------------|-----------|--------|
| 1 | KPI روند ثابت (+۱۲٪) | ✅ رفع | `dashboardStats` + E2E بدون +۱۲٪ |
| 2 | «کلاس‌های در حال اجرا» vs آزمون | ✅ رفع | داشبورد: «آزمون‌های در حال اجرا» + لینک `?tab=ongoing` |
| 3 | خطای stats بدون retry | ✅ رفع | `AdminDataState` + پیام خطا/تلاش مجدد |
| 4 | منو ۱۸ آیتم مسطح | ✅ رفع | آکاردئون `AdminLayout` |
| 5 | نوار بالایی تکراری | ✅ رفع | حذف `AdminTopNav.tsx` |
| 6 | breadcrumb فنی dashboard | ✅ رفع | `AdminBreadcrumb` خالی روی داشبورد |
| 7 | تقویم نام/محتوا | ✅ بهبود | عنوان «رویدادهای مدرسه» + تقویم شمسی MVP |
| 8 | یادداشت roadmap در UI تقویم | ✅ حذف | بدون متن فاز بعد در صفحه |
| 9 | ویزارد آزمون | ✅ رفع | `ExamCreateWizard` + readiness |
| 10 | پیش‌نویس/حذف آزمون ناقص | ✅ رفع | تب پیش‌نویس + DELETE با modal |
| 11 | لینک‌های داشبورد فیلتر واقعی | ✅ رفع | v12-3b querystring |
| 12 | نیازمند توجه dismiss | ✅ رفع | `attentionDismiss.ts` |
| 13 | جستجوی سراسری غیرفعال | ✅ رفع | `AdminGlobalSearch` + `/api/admin/search` |
| 14 | جدول پیشرفت در موبایل | ✅ بهبود | کارت‌های موبایل `progress/page` |
| 15 | تأیید مالی/حضور | ✅ رفع | modal حسابداری + حضور و غیاب |
| 16 | موبایل ۳۹۰px overflow | ⚠️ تست خودکار | `tests/e2e/v12-mobile.spec.ts` (D8) |
| 17 | smoke نقش guard/parent/student | ⚠️ جزئی | `v12-roles-smoke.spec.ts` + تست‌های v7 موجود |
| 18 | latency stats | ✅ متاداده | `meta.latencyMs` در `/api/admin/stats` |

## مقایسه بصری با prod

| اسکرین‌شات مرجع | صفحه | یادداشت |
|-----------------|------|---------|
| 01-admin-dashboard-desktop | `/admin/dashboard` | KPI واقعی، attention، بدون top nav تکراری |
| 02-admin-dashboard-mobile | ۳۹۰px | جستجو در هدر؛ KPI دو ستونه |
| 03-classes-desktop | `/admin/classes` | فیلتر URL + مرتب‌سازی API |
| 04-exams-desktop | `/admin/exams` | ویزارد کوتاه‌تر، تب‌ها |
| 05-schedule-desktop | `/admin/schedule` | تقویم ماه شمسی |
| 06-progress-desktop | `/admin/progress` | فیلتر URL + موبایل card |

**اقدام دستی پیشنهادی:** باز کردن همان مسیرها روی staging/prod و کنار هم گذاشتن با PNGهای پوشه `screenshots/`.