# TODO v3 — تکمیل بک‌اند و یکپارچگی drem.ir

هدف: پلتفرم **قابل استفاده در پروداکشن** با منوهای ادمین/دانش‌آموز/والد هم‌سو با API واقعی؛ mockها حذف یا صریحاً «فاز بعد» شوند.

راهنمای استقرار و امنیت (عمومی): [`docs/BACKEND-OPERATOR-GUIDE.md`](docs/BACKEND-OPERATOR-GUIDE.md)  
کارهای زیرساخت قبلی انجام‌شده: [`todo-back.md`](todo-back.md)

---

## فاز ۰ — هم‌ترازی مستندات و وضعیت واقعی

- [x] به‌روزرسانی [`docs/action-matrix.md`](docs/action-matrix.md) (curriculum/schedule/exams بخشی wired شده‌اند)
- [x] در `env.example` بخش «پروداکشن» برای `BYPASS_*` / `ENABLE_DEV_BYPASS` با هشدار امنیتی
- [x] لینک `docs/backend-runbook.md` → `BACKEND-OPERATOR-GUIDE.md`

---

## فاز ۱ — پروداکشن و امنیت (blocking go-live عمومی)

### اپراتور / Secrets (بدون کد — روی Coolify/سرور)

- [ ] `UPLOAD_BASE_DIR=/app/uploads` + volume ۴GB روی سرویس drem
- [ ] volume Postgres روی dremdb؛ `DATABASE_URL` فقط سرویس داخلی
- [ ] حذف یا خالی کردن `DATABASE_URL_REMOTE` از env پروداکشن
- [ ] `JWT_SECRET` قوی؛ rotate اگر در git بوده
- [ ] `ENABLE_DEV_BYPASS=false` در پروداکشن
- [ ] سیاست bypass: خالی کردن `BYPASS_PHONE(S)` و `MASTER_OTP_CODE` **یا** محدود به یک ادمین + کد قوی
- [ ] `TABANSMS_*` تست با شماره واقعی
- [ ] `NEXT_PUBLIC_SITE_URL` / `API_URL` / `SIGNALING_URL` با https/wss
- [ ] Build: `prisma migrate deploy` + Start: `ensure-dirs` + سرور
- [ ] چک‌لیست بخش ۷ در `BACKEND-OPERATOR-GUIDE.md`

### مهندسی

- [x] مستند کردن متغیرهای اجباری پروداکشن در `env.example` (بدون secret واقعی)
- [x] guard لاگ startup: `lib/env/productionWarnings.ts` + `server.ts`
- [x] smoke endpoint موجود: `GET /api/health/ready` (`npm run test:apis` با سرور بالا)

---

## فاز ۲ — هستهٔ آموزشی (تثبیت — عمدتاً انجام شده)

- [x] Auth OTP + JWT
- [x] Admin users / roles
- [x] Classes CRUD، enrollments، recordings (chunk/finalize/download)
- [x] Session photo upload با auth
- [x] Parent children + stats
- [x] Student progress API (`TopicProgress`, `ExamResult`, enrollments)
- [x] Instagram export (ffmpeg)
- [ ] تست دستی کوتاه: ضبط → دانلود webm → خروجی اینستا MP4 (`todo-v2` فاز ۵–۶)
- [ ] `npm run test:apis` روی staging با سرور بالا؛ ثبت نتیجه در `tests/results/`

---

## فاز ۳ — مدیریت دروس (curriculum)

- [x] API `PATCH/DELETE` — `app/api/admin/curriculum/[id]/route.ts`
- [x] API `GET` با ساختار درختی (`tree` + `lib/curriculum/buildTree.ts`)
- [x] UI: رندر از API؛ حذف mock `grades`
- [x] افزودن درس/فصل با `parentId` درست از UI
- [ ] تست ادمین دستی: پایه → درس → فصل → refresh → داده باقی بماند (UAT)

---

## فاز ۴ — برنامه‌ریزی (schedule)

- [x] UI لیست رویدادها از `GET /api/admin/schedule/events`
- [x] `PUT/DELETE` events + دکمه‌های ویرایش/حذف
- [x] roadmap / planningRows — برچسب «فاز بعد» در UI
- [x] `student/schedule` — `GET /api/student/schedule/events`

---

## فاز ۵ — مرکز آزمون (admin + student)

- [x] تصمیم schema: `ManagedExam` + `ManagedExamResult` (جدا از `Exam` کلاس‌محور)
- [x] آپلود PDF — `POST /api/admin/exams/upload` + UI فایل
- [x] API دانش‌آموز: `GET /api/student/exams`, `GET /api/student/exams/[id]`
- [x] API ثبت: `POST /api/student/exams/[id]/submit` + نمره از `answerKey`
- [x] UI admin exams: آپلود واقعی + id دیتابیس
- [x] UI student exams: لیست، شروع، ارسال
- [ ] smoke: یک آزمون با بازه زمانی «ongoing» + کلید پاسخ در staging

---

## فاز ۶ — پیشرفت ادمین

- [x] API `GET /api/admin/progress`
- [x] اتصال `app/admin/progress/page.tsx` به API + جزئیات از `/api/student/progress`
- [x] `progressStore` — `@deprecated` برای ادمین

---

## فاز ۷ — منوهای بدون بک‌اند

- [x] `/admin/packs` — `QuestionPack` + API + UI
- [x] `/admin/messages` — `QuickMessage` + API + UI
- [x] `/admin/attendance` — `AttendanceRecord` + API + دکمه ورود
- [x] `/admin/leaderboard` — aggregate API + UI
- [x] `/admin/monitoring` — بنر «به‌زودی» + دکمه‌ها disabled (mock نمایشی)
- [x] `student/schedule` — رویدادهای API؛ خودارزیابی → فاز بعد

**پس از deploy:** `npx prisma migrate deploy` برای migration `20260421160000_add_v3_domain_models`.  
**P3009:** ترتیب migration اصلاح شد (`20260103195900` به‌جای `202502...`) — [`docs/prisma-migration-recovery.md`](docs/prisma-migration-recovery.md).

## UX (بدون `window.prompt`)

- [x] curriculum / schedule / packs / messages — فرم inline
- [x] آپلود PDF بسته: `POST /api/admin/packs/upload`
- [x] نمودار کوچک مانیتورینگ: `ProgressDonutChart` سایز `xs`

---

## فاز ۸ — تست و کیفیت

- [x] تست واحد/یکپارچگی سبک: `npm run test:integration` (`tests/integration/curriculum-tree.mjs`)
- [ ] Integration tests با DB: enrollment، exams، progress (نیاز به test DB)
- [ ] E2E: parent dashboard + exam data
- [ ] به‌روزرسانی `tests/CHECKLIST.md` پس از UAT
- [ ] `npm run test:all` روی CI/staging؛ رفع blockerهای build (`tests/ISSUES.md`)
- [ ] (اختیاری) Redis rate limit OTP (`todo-back` فاز ۵)

---

## فاز ۹ — سخت‌سازی عملیاتی

- [x] نمونه cron پشتیبان: `scripts/backup-cron.example.sh` + مستند در `docs/backend-runbook.md`
- [ ] cron واقعی روی سرور (`pg_dump` + tar uploads)
- [ ] cron `node scripts/cleanup-uploads.js` با `UPLOAD_RETENTION_DAYS`
- [ ] مانیتورینگ فضای دیسک آپلود (۴GB) در پنل هاست

---

## اولویت پیشنهادی برای «حداقل محصول قابل ارائه»

1. **فاز ۱** اپراتور (env روی سرور) + `migrate deploy`
2. **فاز ۲** smoke رکورد/اینستا (دستی)
3. UAT فاز ۳ و ۵

---

## ارجاع سریع فایل‌ها

| فایل | نقش |
|------|-----|
| `docs/BACKEND-OPERATOR-GUIDE.md` | استقرار، امنیت، تست اپراتور |
| `COOLIFY_DEPLOY.md` | Coolify / nixpacks / ffmpeg |
| `docs/backend-runbook.md` | deploy / rollback / backup |
| `tests/CHECKLIST.md` | UAT دستی UI |
