# TODO v13 — پس از UX Follow-up 2026-11-16

ادامه [`todo-v12.md`](todo-v12.md) · منبع اصلی: [`updates/ux-audit-v12-followup-2026-11-16/UX-AUDIT-FOLLOWUP.md`](updates/ux-audit-v12-followup-2026-11-16/UX-AUDIT-FOLLOWUP.md)

**هدف:** بستن شکاف CRUD/چرخه عمر/داده، تکمیل تست E2E آزمون، hardening عملیاتی پس از v12؛ بدون اتکا به ممیزی live به‌تنهایی روی کد قدیمی.

**تصمیم محصول (از follow-up):**
- حذف فیزیکی برای دادهٔ دارای وابستگی **ممنوع**؛ ترجیح cancel/archive/adjustment + audit
- dismiss «نیازمند توجه» فقط UI است؛ رفع نقص واقعی با اصلاح رکورد
- موج تحویل اول: **v13-0 … v13-3**؛ سپس بقیه فازها؛ **v13-14 OPS** موازی

**وضعیت (به‌روز — پس از دیپلوی Runflare / `server.ts`):**
- **کد / تست:** v13-0 … v13-8، **v13-15 … v13-19** — **✅** (E2E در `test:e2e:v12-v13`؛ PNG/UAT دستی باز)
- **Prod استارت:** `npm start` → Signaling `/api/webrtc/socket` ✅ (لاگ پاد) — پیش‌نیاز مانیتور زنده v13-19
- **مهاجرت پس از این دیپلوی:** در pod اجرا کنید: `npx prisma migrate deploy` (شامل `20261117120000_question_pack_archived` اگر قبلاً نبوده)
- **موج آزمون + مانیتور:** کد ✅ · **UAT prod باز:** volume `UPLOAD_BASE_DIR`، PDF آزمون، یک آزمون ongoing + `/admin/monitoring`
- **OPS / production (v13-14):** — **⏳** (هشدار env امنیتی در استارت؛ چک‌لیست زیر)

| فاز | عنوان | اولویت | تخمین | وضعیت |
|-----|--------|--------|--------|--------|
| **v13-0** | Baseline و همگام‌سازی | P0 | ۰٫۵–۱٫۵ روز | ✅ (commit/deploy دستی) |
| **v13-1** | داشبورد، KPI، نمودار، attention | P1 | ۱–۲ روز | ✅ |
| **v13-2** | کلاس + رویداد (CRUD امن) | P1 | ۲–۴ روز | ✅ |
| **v13-3** | آزمون seed + E2E publish | P1 | ۲–۴ روز | ✅ |
| v13-4 | کاربران و نقش‌ها | P1 | ۱٫۵–۳ روز | ✅ |
| v13-5 | گزارش پیشرفت (UX) | P2 | ۱–۱٫۵ روز | ✅ |
| v13-6 | حضور و غیاب + حسابداری | P2 | ۲–۴ روز | ✅ |
| v13-7 | محتوا، تنظیمات، a11y | P2 | ۱٫۵–۳ روز | ✅ |
| v13-8 | Regression چند viewport | P1 | ۲–۳ روز | ✅ E2E 390/768/1440 · PNG دستی باز |
| **v13-14** | اپراتور production | P0 OPS | ۱–۳ روز | ⏳ (deploy+signaling ✓؛ migrate بسته archived + hardening env) |
| **v13-15** | PDF save + اعتبار دیسک | P0 | ۰٫۵–۱ روز | ✅ |
| **v13-16** | ExamPdfViewer + دانلود | P1 | ۱–۲ روز | ✅ |
| **v13-17** | ویزارد چندبسته + پیش‌نمایش | P1 UX | ۰٫۵–۱ روز | ✅ |
| **v13-18** | کارنامه سؤال‌به‌سؤال | P2 | ۱–۲ روز | ✅ |
| **v13-19** | مانیتورینگ زنده آزمون | P1 | ۱–۲ روز | ✅ |

**گیت:** قبل از v13-1، v13-0 باید تکمیل شود (commit، E2E v12 سبز، baseline ثبت).

---

## معیار پذیرش (DoD)

| # | معیار | فاز | انجام |
|---|--------|-----|--------|
| D1 | کد تحت بررسی = commit استقراج یا staging رسمی | v13-0 | [ ] |
| D2 | هر CRUD: نقش، ورودی نامعتبر، خطا، idempotency | همه | [x] جزئی |
| D3 | وابستگی‌ها: archive/cancel نه DELETE کور | v13-2,3,4,6,7 | [x] کلاس/آزمون/pack/FAQ/user |
| D4 | attention → همان رکورد؛ اصلاح → رفع هشدار | v13-1 | [x] |
| D5 | dismiss قابل بازگشت / نمایش موارد پنهان | v13-1 | [x] |
| D6 | KPI با پایه مقایسه و تغییر مطلق روشن | v13-1 | [x] |
| D7 | نمودار بدون خطای console پس از cold load + resize | v13-1,8 | [x] chartReady |
| D8 | موبایل ۳۹۰px بدون overflow در مسیرهای P1 | v13-8 | [x] E2E |
| D9 | E2E UI publish آزمون با seed | v13-3 | [x] |
| D10 | audit log عملیات حساس admin | v13-3,4,6 | [x] کلاس/آزمون/نقش/حضور/مالی |
| D11 | کلاس: وضعیت‌ها و تاریخ گذشته سازگار | v13-2 | [x] |
| D12 | رویداد: context تقویم↔لیست + حذف تأییدشده | v13-2 | [x] |
| D13 | تغییر نقش: تأیید اثر + آخرین admin محافظت‌شده | v13-4 | [x] |
| D14 | مالی: ابطال/تعدیل نه حذف خام | v13-6 | [x] charge void |
| D15 | sign-off ممیزی follow-up یا UAT v13 پس از deploy | v13-14 | [ ] |

---

## ارث از v12 (باید در v13 بسته شود)

- [x] E2E UI/API publish با بسته — `v13-exam-publish` + `v12-api` schedule
- [ ] مقایسه دستی PNG با prod — **v13-8 / OPS**
- [x] حذف فیزیکی `AdminTopNav.tsx`

---

## v13-0 — Baseline و همگام‌سازی (P0)

- [ ] stage/commit تغییرات v13 (اپراتور)
- [ ] تطبیق revision با استقراج production
- [x] حذف `components/admin/AdminTopNav.tsx` + بدون import
- [x] Playwright: `v12-` / `v13-` در پروژه admin
- [ ] مقایسه بصری دستی با screenshots follow-up
- [x] [`BASELINE-v13.md`](updates/ux-audit-v12-followup-2026-11-16/BASELINE-v13.md) به‌روز شد

---

## v13-1 — داشبورد، KPI، نمودار، attention (P1)

**کد کلیدی:** [`app/admin/dashboard/page.tsx`](app/admin/dashboard/page.tsx), [`app/api/admin/stats/route.ts`](app/api/admin/stats/route.ts), [`lib/admin/dashboardStats.ts`](lib/admin/dashboardStats.ts), [`lib/admin/dashboardAttention.ts`](lib/admin/dashboardAttention.ts), [`lib/admin/attentionDismiss.ts`](lib/admin/attentionDismiss.ts)

- [x] KPI: دوره مقایسه، مقدار قبلی/جاری، تغییر مطلق
- [x] helper روی StatCard
- [x] نمودار: legend، واحد/بازه، empty، `chartReady`
- [x] attention href دقیق (`highlight`, `tab=ongoing`)
- [x] dismiss + copy «پنهان‌کردن فقط از نمای شما»
- [x] E2E v12-nav-attention / v12-dashboard

---

## v13-2 — چرخه عمر و CRUD کلاس + رویداد (P1)

**کد کلیدی:** [`app/admin/classes/page.tsx`](app/admin/classes/page.tsx), [`app/admin/classes/[classId]/page.tsx`](app/admin/classes/[classId]/page.tsx), [`app/api/admin/classes/[id]/route.ts`](app/api/admin/classes/[id]/route.ts), [`app/admin/schedule/page.tsx`](app/admin/schedule/page.tsx), [`components/admin/ScheduleEventCalendar.tsx`](components/admin/ScheduleEventCalendar.tsx)

- [x] وضعیت `cancelled` در API/UI
- [x] `reconcilePastScheduledClasses` در GET کلاس‌ها
- [x] DELETE با وابستگی → 409 + پیشنهاد cancel
- [x] فهرست: شناسه کوتاه، فیلتر finished/cancelled، مدرس
- [x] ویرایش کلاس از فهرست (modal: نام/درس/زمان/مدرس/ظرفیت/ضبط)
- [x] `aria-label` منوی کارت؛ modal حذف با تاریخ
- [x] رویداد: تقویم+روز (موجود)؛ modal حذف با تاریخ
- [x] متن مدت پیش‌فرض ۱ ساعت در schedule
- [x] `tests/e2e/v13-classes.spec.ts`

---

## v13-3 — آزمون: seed + جریان کامل (P1)

**کد کلیدی:** [`app/admin/exams/page.tsx`](app/admin/exams/page.tsx), [`app/api/admin/exams/route.ts`](app/api/admin/exams/route.ts), [`app/api/admin/exams/[id]/route.ts`](app/api/admin/exams/[id]/route.ts), [`scripts/seed-uat.ts`](scripts/seed-uat.ts)

- [x] seed: `UAT-V13 ویزارد بسته` در `seed-uat.ts`
- [x] E2E UI: modal «تأیید و ثبت» + API schedule با pack
- [x] پیش‌نیاز CTA ویزارد (`ExamReadinessBanner` → users/packs)
- [x] قفل PATCH پس از شروع (`exams/[id]/route.ts`)
- [x] `cancelled` + audit روی patch/delete
- [x] `tests/e2e/v13-exam-publish.spec.ts` + `v12-api` schedule با pack

---

## v13-4 — کاربران و نقش‌ها (P1)

**کد کلیدی:** [`app/admin/users/page.tsx`](app/admin/users/page.tsx), API کاربران admin

- [x] تأیید تغییر نقش با پیش‌نمایش اثر
- [x] آخرین admin — API موجود
- [x] غیرفعال‌سازی کاربر (`isActive` + API + UI؛ بدون حذف فیزیکی)
- [x] audit log نقش
- [x] smoke نقش‌ها (`v12-roles-smoke` + `/admin/users` در `test:e2e:v12-v13`)

---

## v13-5 — گزارش پیشرفت (P2)

**کد کلیدی:** [`app/admin/progress/page.tsx`](app/admin/progress/page.tsx)

- [x] توضیح پیشرفت vs میانگین در header
- [x] تعداد نتیجه + پاک کردن فیلترها
- [x] بازگشت به لیست با حفظ query
- [x] AI فقط تحلیل (بدون تغییر رکورد) — رفتار قبلی
- [x] بدون CRUD محاسباتی

---

## v13-6 — حضور و غیاب + حسابداری (P2)

**کد کلیدی:** [`app/admin/attendance/page.tsx`](app/admin/attendance/page.tsx), [`app/admin/accounting/page.tsx`](app/admin/accounting/page.tsx), [`lib/hooks/useSubmitLock.ts`](lib/hooks/useSubmitLock.ts)

- [x] حضور: audit ورود/خروج + `duplicate: true` برای idempotency
- [x] ورود گروهی با انتخاب + modal پیش‌نمایش (`/admin/attendance`)
- [x] حسابداری: charge DELETE → سند معکوس + audit
- [x] عدم حذف فیزیکی بدهی (void)
- [x] `useSubmitLock` روی ثبت بدهی و پرداخت قسط

---

## v13-7 — محتوا، تنظیمات، دسترس‌پذیری (P2)

- [x] packs DELETE با وابستگی آزمون → 409؛ **بایگانی بسته** (`archived` + UI)؛ FAQ حذف فقط پس از بایگانی
- [x] داشبورد attention: لغو آزمون، لینک جزئیات، راهنمای بانک/مرکز آزمون
- [x] تنظیمات AI: GET فقط mask (`getAiSettingsPublicView`) — بازبینی دوره‌ای
- [x] aria-label روی منوی کلاس، حذف بسته، FAQ، حذف آزمون

---

## v13-8 — Regression چند viewport (P1)

- [x] `v12-mobile` + `/admin/exams`
- [x] viewport 768/1440 — `tests/e2e/v13-viewport.spec.ts`
- [ ] مقایسه دستی PNG با prod (اپراتور)
- [x] smoke یک‌پارچه نقش‌ها در اسکریپت `test:e2e:v12-v13`

---

## v13-14 — اپراتور production (شما)

ادامه [`todo-v11.md`](todo-v11.md) § v11-14 + deploy v13 · راهنما: [`docs/RUNFLARE_POD_OPS.md`](docs/RUNFLARE_POD_OPS.md)

### استقراج اخیر (Runflare log)

- [x] `npm start` = `tsx server.ts` (نه فقط `next start`) — **WebSocket signaling** بالا
- [x] فیکس کرش `AsyncLocalStorage`: `verifyJWT` در signaling از `lib/auth/jwtCore` (بدون `next/headers`)
- [ ] Runflare: `NIXPACKS_NODE_VERSION=22` (در `nixpacks.toml`) — دور از Node 24
- [x] `ensure-dirs` + prisma-preflight (حذف migration یتیم `202502...`)
- [ ] **فوراً در pod:** `npx prisma migrate deploy` پس از هر دیپلوی با اسکیمای جدید (`user_is_active` · `question_pack.archived`)
- [ ] `npm run smoke:exam-pdfs` داخل pod (نیاز volume آپلود)

### امنیت env (از لاگ `[Security] Production environment warnings`)

- [ ] `ENABLE_DEV_BYPASS=false` روی production
- [ ] حذف/خالی کردن `DATABASE_URL_REMOTE` مگر ضرورت عملیاتی
- [ ] بازبینی `BYPASS_PHONE` / `MASTER_OTP_CODE` — فقط شماره‌های کنترل‌شده

### باقی‌مانده OPS

- [x] deploy اپ + [`docs/RUNFLARE_DEPLOY.md`](docs/RUNFLARE_DEPLOY.md)
- [x] smoke pod: `127.0.0.1:3000` ✓
- [x] smoke از لوکال: `BASE_URL=https://drem.ir npm run smoke:health` (ready + ai + **webrtc/signaling** OK)
- [ ] Volume پایدار روی `UPLOAD_BASE_DIR` (پیش‌نیاز v13-15 PDF)
- [ ] backfill major / isTest (`scripts/backfill-*-v11.ts`) در صورت نیاز
- [ ] cleanup آزمون UAT / ناقص prod (لغو یا حذف از داشبورد/مرکز آزمون)
- [ ] بازممیزی follow-up (فقط خواندنی روی prod مگر سیاست seed)
- [ ] UAT sign-off: [`UAT-CHECKLIST-v13.md`](updates/ux-audit-2026-11-16/UAT-CHECKLIST-v13.md)
- [ ] UAT دستی: `/admin/monitoring` در بازه ongoing؛ بایگانی بسته در `/admin/packs`

---

## سیاست CRUD (خلاصه — جزئیات در follow-up)

| نوع داده | حذف/آرشیو |
|---|---|
| کلاس/رویداد آینده | لغو/بایگانی؛ حذف فقط بدون وابستگی |
| آزمون پیش‌نویس | حذف امن بدون پاسخ/شرکت‌کننده |
| آزمون زمان‌بندی‌شده | لغو با سابقه |
| آزمون جاری/نتیجه | حذف ممنوع یا استثنایی |
| کاربر | غیرفعال/ناشناس‌سازی |
| حضور/پرداخت | ابطال/تعدیل؛ بدون حذف فیزیکی |

---

## برآورد (توسعه + تست)

| محدوده | روز کاری |
|--------|-----------|
| v13-0 … v13-3 (موج اول) | ۵٫۵–۱۱٫۵ |
| v13-4 … v13-8 | ۷–۱۴ |
| **جمع کد** | **~۱۲٫۵–۲۵٫۵** |
| v13-14 OPS | ۱–۳ |
| بافر migration/audit ناقص | +۲–۵ per ماژول |

---

## موج آزمون و مانیتور (v13-15 … v13-19)

| فاز | DoD کوتاه | وضعیت |
|-----|-----------|--------|
| v13-15 | save آزمون → `validateExamPdfsOnDisk` + 422؛ smoke `npm run smoke:exam-pdfs`؛ docs volume | [x] |
| v13-16 | Viewer تمام صفحات/zoom/فول‌اسکرین/دانلود؛ `?download=1`؛ pack file API | [x] |
| v13-17 | ویزارد: متن جایگزین ادغام، کارت چندبسته، مودال هشدار PDF، پیش‌نمایش بسته | [x] |
| v13-18 | compare API + کارنامه admin/student؛ E2E touch | [x] |

## v13-19 — مانیتورینگ زنده

| فاز | DoD کوتاه | وضعیت |
|-----|-----------|--------|
| v13-19 | درصد از `answersDraft`؛ `?examId=`؛ summary KPI؛ سوکت `exam-progress-tick` + ادمین hook؛ `/admin/monitoring` و جزئیات آزمون | [x] |

| موضوع | مسیر |
|--------|------|
| منطق | `lib/managedExam/monitorProgress.ts`, `lib/managedExam/buildLiveMonitorPayload.ts` |
| API | `app/api/admin/monitoring/live/route.ts`, `app/api/admin/exams/[id]/monitor/route.ts` |
| UI | `components/admin/LiveExamMonitor.tsx`, `lib/hooks/useExamMonitorSocket.ts` |
| E2E | `tests/e2e/v13-exam-monitor.spec.ts` |

**فایل‌های کلیدی موج:**

| موضوع | مسیر |
|--------|------|
| اعتبار PDF | `lib/managedExam/examPdfOnDisk.ts`, `app/api/admin/exams/route.ts`, `app/api/admin/exams/[id]/route.ts` |
| سرو فایل | `app/api/student/exams/file/route.ts`, `app/api/admin/exams/file/route.ts`, `app/api/admin/packs/file/route.ts` |
| Viewer | `components/pdf/ExamPdfViewer.tsx` |
| کارنامه | `lib/managedExam/compareAnswers.ts`, `components/admin/AnswerCompareTable.tsx` |
| smoke | `scripts/smoke-exam-pdfs.mjs`, `docs/RUNFLARE_POD_OPS.md` |

---

## بک‌لاگ اختیاری (پس از v13)

- [ ] شمارش واقعی سؤال PDF (parse محتوا) — از v11
- [ ] ممیزی امنیتی جداگانه (خارج از scope UX follow-up)

---

## فایل‌های کلیدی v13

| موضوع | مسیر |
|--------|------|
| داشبورد | `app/admin/dashboard/page.tsx`, `lib/admin/dashboardStats.ts`, `lib/admin/dashboardAttention.ts` |
| attention dismiss | `lib/admin/attentionDismiss.ts` |
| کلاس API | `app/api/admin/classes/[id]/route.ts` |
| آزمون API + audit | `app/api/admin/exams/[id]/route.ts`, `lib/admin/writeAuditLog.ts` |
| رویداد | `components/admin/ScheduleEventCalendar.tsx`, `app/admin/schedule/page.tsx` |
| seed UAT | `scripts/seed-uat.ts`, `npm run seed:uat` |
| E2E v12/v13 | `npm run test:e2e:v12-v13` (`v13-exam-pdf`, `v13-exam-monitor`, `v13-viewport`, …) |
| مانیتور زنده | `app/admin/monitoring/page.tsx`, `lib/managedExam/buildLiveMonitorPayload.ts` |
| OPS pod | `docs/RUNFLARE_POD_OPS.md` |
| baseline | `updates/ux-audit-v12-followup-2026-11-16/BASELINE-v13.md` |
| ممیزی | `updates/ux-audit-v12-followup-2026-11-16/UX-AUDIT-FOLLOWUP.md` |

---

## ترتیب پیشنهادی Agent

1. v13-0 → v13-1 → v13-2 → v13-3 (موج اول)
2. v13-8 رگرسیون پس از v13-3
3. v13-4 … v13-7 موازی یا متوالی بر اساس اولویت محصول
4. v13-14 همزمان با آماده بودن commit برای deploy