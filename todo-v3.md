# TODO v3 — تکمیل بک‌اند و یکپارچگی drem.ir

هدف: پلتفرم **قابل استفاده در پروداکشن** با منوهای ادمین/دانش‌آموز/والد هم‌سو با API واقعی؛ mockها حذف یا صریحاً «فاز بعد» شوند.

راهنمای استقرار: [`docs/BACKEND-OPERATOR-GUIDE.md`](docs/BACKEND-OPERATOR-GUIDE.md)  
مهاجرت DB (P3009/P3015/P3018): [`docs/prisma-migration-recovery.md`](docs/prisma-migration-recovery.md)  
هوش مصنوعی: [`docs/ai-rag-gapgpt.md`](docs/ai-rag-gapgpt.md)  
کارهای زیرساخت قبلی: [`todo-back.md`](todo-back.md)

### وضعیت سریع صفحات ادمین (آخرین بازبینی)

| صفحه | API/DB | UI — mock یا ناقص |
|------|--------|-------------------|
| مدیریت دروس | واقعی | واقعی (UAT دستی مانده) |
| بسته‌های سوال | واقعی + اکسل | dropdown curriculum + import — **انجام شد** |
| مرکز آزمون | summary/results/file API + DB | UI از DB — تخلفات زنده و انتساب دانش‌آموز **فاز بعد** |
| پیشرفت / لیدربورد | واقعی | progress + **تحلیل هوشمند** ادمین |
| مانیتورینگ | `GET /api/admin/monitoring/live` | از DB (ongoing + نتایج) — پیشرفت زنده **فاز بعد** |
| هوش مصنوعی ادمین | `analyze` | دکمه در `/admin/progress` — سایدبار/chat **فاز بعد** |

---

## فاز ۰ — هم‌ترازی مستندات و وضعیت واقعی

- [x] به‌روزرسانی [`docs/action-matrix.md`](docs/action-matrix.md)
- [x] `env.example` + هشدار امنیت پروداکشن
- [x] لینک runbook → `BACKEND-OPERATOR-GUIDE.md`
- [x] به‌روزرسانی `docs/action-matrix.md` پس از فاز ۵ب و ۱۰ب (مرکز آزمون + AI ادمین)

---

## فاز ۱ — پروداکشن و امنیت (blocking go-live عمومی)

### اپراتور / Secrets

- [ ] `UPLOAD_BASE_DIR=/app/uploads` + volume پایدار روی سرویس اپ
- [ ] volume Postgres؛ `DATABASE_URL` فقط سرویس داخلی
- [ ] حذف `DATABASE_URL_REMOTE` از env پروداکشن
- [ ] `JWT_SECRET` قوی؛ rotate در نشت
- [ ] `ENABLE_DEV_BYPASS=false`؛ `BYPASS_*` خالی یا محدود
- [ ] `TABANSMS_*` تست OTP واقعی
- [ ] `NEXT_PUBLIC_*` با https / wss
- [ ] هر deploy: `npx prisma migrate deploy` (شامل `20260421160000`, `20260421170000`, `20260421180000_add_managed_exam_flags`)
- [ ] چک‌لیست بخش ۷ در `BACKEND-OPERATOR-GUIDE.md`

### مهاجرت DB (Runflare / DB از قبل پر یا failed)

- [x] حذف پوشه orphan `20250205000000_*` — `prisma-preflight-migrate.js` در build + `npm run prisma:recover`
- [ ] اجرای یک‌بار recovery روی سرور Runflare (اپراتور)
- [ ] DB موجود با جداول از قبل: `scripts/prisma-baseline-existing-db.sh` + `resolve --applied` برای migrationهای «already exists»
- [ ] `npx prisma migrate status` — همه Applied

### مهندسی

- [x] `productionWarnings.ts` + smoke `GET /api/health/ready`
- [x] اسکریپت‌های `scripts/prisma-recover-p3009.sh`, `scripts/prisma-baseline-existing-db.sh`, `scripts/prisma-preflight-migrate.js` (در build قبل از migrate)

---

## فاز ۲ — هستهٔ آموزشی

- [x] Auth، کلاس، ضبط، والد، progress API، اینستا export
- [ ] smoke دستی: ضبط → webm → MP4 اینستا
- [ ] `npm run test:apis` روی staging + `tests/results/`

---

## فاز ۳ — مدیریت دروس (curriculum)

- [x] API tree + UI از DB
- [ ] UAT: پایه → درس → فصل → refresh
- [ ] (فاز بعد) import اکسل curriculum (پایه | درس | فصل) + قالب دانلود — مشابه packs

---

## فاز ۴ — برنامه‌ریزی (schedule)

- [x] admin + student events API/UI
- [ ] UAT دستی رویدادها

---

## فاز ۵ — مرکز آزمون — بک‌اند و دانش‌آموز

- [x] `ManagedExam` + `ManagedExamResult`
- [x] `POST/GET /api/admin/exams` + آپلود PDF
- [x] دانش‌آموز: لیست، شروع، submit + نمره از `answerKey`
- [ ] smoke staging: آزمون ongoing + submit
- [x] `GET /api/admin/exams/file` — سرو PDF ادمین (پیش‌نمایش)
- [x] سرو PDF برای دانش‌آموز (`GET /api/student/exams/file` — سوال در ongoing، پاسخ پس از پایان + `showAnswerAfterEnd`)

---

## فاز ۵ب — مرکز آزمون — UI ادمین (حذف mock)

**فایل:** `app/admin/exams/page.tsx` + `app/api/admin/exams/{summary,results,file}`

### داده واقعی

- [x] کارت‌های آمار از `GET /api/admin/exams/summary`
- [x] دانش‌آموزان از `GET /api/admin/users?role=student` + جستجو + checkbox (state)
- [x] بسته‌ها از `GET /api/admin/packs`
- [ ] ذخیره `studentIds` / `packIds` در DB (schema `ManagedExamEnrollment` / لینک بسته) — UI انتخاب فعلاً یادداشت

### فرم و PDF

- [x] پیش‌نمایش `ExamPdfViewer` + `/api/admin/exams/file`
- [x] نام فارسی فایل در آپلود (`originalFileName` در پاسخ upload)
- [x] زمان شروع/پایان شمسی (`JalaliDateTimeInput` + `lib/datetime/jalali.ts`)
- [x] پیش‌نمایش PDF (fetch با cookie + blob محلی پس از انتخاب فایل)
- [x] فیلدهای مهلت/رشته — disabled «فاز بعد»
- [x] چک‌باکس‌های نمایش پاسخ‌نامه / جلوگیری از تکرار / میانگین → `ManagedExam` + API + `preventRetake` در submit

### تب‌ها

- [x] در حال برگزاری: آزمون `ongoing` واقعی + بنر تخلفات فاز بعد
- [x] آرشیو: فیلتر `finished` از لیست exams
- [x] تحلیل: `GET /api/admin/exams/results` + Table

### QA

- [x] بدون نام‌های mock ثابت (آرمان/علی محمدی/…)
- [x] `npm run build` سبز

---

## فاز ۶ — پیشرفت ادمین

- [x] API + UI + `id` برای `Table`
- [x] دکمه «تحلیل هوشمند» در جزئیات دانش‌آموز (`/admin/progress`)

---

## فاز ۷ — منوهای کمکی ادمین

- [x] packs, messages, attendance, leaderboard
- [x] **مانیتورینگ:** `GET /api/admin/monitoring/live` + UI بدون mock ثابت
- [x] **بسته‌ها:** dropdown پایه/درس از curriculum
- [x] **بسته‌ها:** `originalFileName` + migration `20260421170000`
- [x] **بسته‌ها:** `GET import-template` + `POST import` اکسل
- [ ] UAT packs: اکسل + PDF فارسی + اعتبارسنجی پایه/درس
- [ ] messages / attendance UAT کوتاه

---

## فاز ۸ — تست و کیفیت

- [x] `npm run test:integration` (curriculum tree)
- [ ] integration با test DB: exams, progress, packs import
- [ ] E2E parent + student exam
- [ ] `tests/CHECKLIST.md` بعد از ۵ب و ۷
- [ ] CI/staging: `npm run test:all`

---

## فاز ۹ — عملیات

- [x] نمونه cron backup
- [ ] cron `pg_dump` + uploads روی سرور
- [ ] `cleanup-uploads.js` + هشدار فضای ۴GB

---

## فاز ۱۰ — هوش مصنوعی پایه (GapGPT)

### اپراتور

- [ ] `GAPGPT_API_KEY`, `GAPGPT_BASE_URL`, `GAPGPT_CHAT_MODEL` در Secrets
- [ ] redeploy؛ تست والد → «تحلیل هوشمند» (نه متن mock)

### مهندسی

- [x] `lib/ai/*` + `POST /api/ai/analyze` (GapGPT → Google → mock)
- [x] `env.example` + `productionWarnings`
- [ ] rate limit `/api/ai/*`
- [ ] لاگ مصرف (بدون prompt کامل)

---

## فاز ۱۰ب — هوش مصنوعی در پنل ادمین — **اولویت متوسط**

- [x] `/admin/progress`: دکمه «تحلیل هوشمند» + Modal (`POST /api/ai/analyze`)
- [ ] (اختیاری) `/admin/ai` یا سایدبار «مشاور هوشمند»
- [ ] نمایش وضعیت provider در UI (کلید / mock)
- [ ] یک پاراگراف در `BACKEND-OPERATOR-GUIDE` — تست AI از progress والد/ادمین

---

## فاز ۱۱ — R0 زیرساخت RAG (pgvector)

- [ ] extension `vector` + جدول chunk + embed/search
- [ ] `GET /api/ai/health`
- [ ] `RAG_ENABLED=false` تا ingest آماده

---

## فاز ۱۲ — R1 والد + FAQ (retrieval)

- [ ] `/api/ai/analyze` + RAG FAQ
- [ ] CRUD FAQ ادمین
- [ ] UI والد: منابع retrieval

---

## فاز ۱۳ — R2 ingest PDF (packs / curriculum)

- [ ] extract + chunk + embed پس از آپلود pack
- [ ] سیاست: بدون کلید آزمون زنده در index

---

## فاز ۱۴ — R3/R4 copilot ادمین + transcript کلاس

- [ ] chat ادمین + RAG مستندات
- [ ] transcript رکورد → خلاصه

---

## UX عمومی

- [x] بدون `window.prompt` در منوهای اصلی
- [x] `ProgressDonutChart` xs در مانیتورینگ
- [x] حذف لاگ‌های debug `[Debug][H*]` از server/webrtc/ensure-dirs

---

## اولویت پیشنهادی پیاده‌سازی (ترتیب کار بعدی)

1. **فاز ۱** — migrate + env + recovery DB روی Runflare  
2. **فاز ۷** — UAT بسته‌ها + اکسل  
3. **فاز ۱۰** اپراتور GapGPT + تست والد/ادمین progress  
4. **فاز ۵** smoke دانش‌آموز + انتساب آزمون (schema)  
5. **فاز ۸** تست خودکار + `CHECKLIST.md`  
6. **فاز ۱۱–۱۲** RAG

---

## ارجاع سریع

| فایل | نقش |
|------|-----|
| `app/admin/exams/page.tsx` | UI آزمون ادمین |
| `app/api/admin/exams/summary|results|file` | آمار و PDF |
| `app/admin/packs/page.tsx` | dropdown + اکسل |
| `components/pdf/ExamPdfViewer.tsx` | پیش‌نمایش PDF آزمون |
| `docs/prisma-migration-recovery.md` | P3009/P3015/P3018 |
| `scripts/prisma-baseline-existing-db.sh` | DB پر + migrate |
| `docs/ai-rag-gapgpt.md` | GapGPT + RAG |
| `lib/packs/*` | curriculum lookup + excel |
| `tests/CHECKLIST.md` | UAT |
