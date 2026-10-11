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

## فاز ۱۰ — هوش مصنوعی پایه (GapGPT اول)

سرویس یکپارچه: **گپ‌جی‌پی‌تی** — OpenAI-compatible (`base_url` = `https://api.gapgpt.app/v1`).  
مستند: [`docs/ai-rag-gapgpt.md`](docs/ai-rag-gapgpt.md)

### اپراتور / Secrets

- [ ] `GAPGPT_API_KEY` در Secrets Coolify (نه commit)
- [ ] `GAPGPT_BASE_URL=https://api.gapgpt.app/v1`
- [ ] `GAPGPT_CHAT_MODEL` — مثلاً `gpt-4o` یا `gemini-2.0-flash` (طبق پلن حساب)
- [ ] `AI_ENABLED` — پیش‌فرض فعال؛ برای خاموشی کامل: `false`
- [ ] (اختیاری fallback) `GOOGLE_GENAI_API_KEY` + `GOOGLE_GENAI_CHAT_MODEL=gemini-2.0-flash`
- [ ] redeploy؛ تست داشبورد والد → «تحلیل هوشمند»

### مهندسی

- [x] `lib/ai/config.ts`, `lib/ai/gapgpt.ts`, `lib/ai/chat.ts`
- [x] `POST /api/ai/analyze` — GapGPT اول، سپس Google، بدون کلید → متن mock
- [x] `env.example` + هشدار startup در `lib/env/productionWarnings.ts`
- [ ] rate limit / سقف روزانه برای `/api/ai/*` (جلوگیری از سوءمصرف کلید)
- [ ] لاگ مصرف (مدل، توکن تقریبی، userId) — بدون ذخیرهٔ prompt کامل در لاگ پروداکشن

---

## فاز ۱۱ — R0 زیرساخت RAG (pgvector + schema)

**وضعیت:** هنوز در DB/Prisma پیاده نشده — فقط طراحی در `docs/ai-rag-gapgpt.md`.

### اپراتور

- [ ] Postgres با **pgvector** (image یا `CREATE EXTENSION vector` روی dremdb)
- [ ] پس از migrate: `RAG_ENABLED=false` تا ingest آماده شود
- [ ] `GAPGPT_EMBEDDING_MODEL=text-embedding-3-small` (یا مدل embedding پشتیبانی‌شده در پنل)
- [ ] `RAG_TOP_K=6`, `RAG_MIN_SCORE=0.75` (تنظیم پس از UAT)

### مهندسی

- [ ] migration SQL: `CREATE EXTENSION IF NOT EXISTS vector`
- [ ] جدول `KnowledgeChunk` (یا raw SQL): `content`, `metadata` JSON, `embedding vector(n)`, `sourceType`, `sourceId`, `visibility` (public/parent/student/admin)
- [ ] `lib/ai/rag/embed.ts` — wrap `gapGptEmbed`
- [ ] `lib/ai/rag/search.ts` — `ORDER BY embedding <=> query` + فیلتر RBAC
- [ ] اسکریپت ingest خالی + health: `GET /api/ai/health` (provider + rag ready)
- [ ] تست یکپارچگی: insert ۳ chunk FAQ → search فارسی

---

## فاز ۱۲ — R1 مشاوره والد + FAQ (retrieval)

### اپراتور

- [ ] seed FAQ اولیه (متن ثابت در DB یا فایل `data/faq-fa.md` در deploy)
- [ ] `RAG_ENABLED=true` پس از UAT فاز ۱۱

### مهندسی

- [ ] گسترش `/api/ai/analyze`: اگر `RAG_ENABLED` → retrieve FAQ + «راهنمای مطالعه» عمومی → در prompt
- [ ] RBAC: والد فقط context مرتبط با `childId` انتخاب‌شده (آمار از API موجود؛ **بدون** PII دیگران در chunk)
- [ ] UI والد: نمایش «منابع» (عنوان chunk) در صورت وجود retrieval
- [ ] ادمین: CRUD ساده FAQ chunks (`/admin/ai-faq` یا بخش messages)

---

## فاز ۱۳ — R2 ingest محتوای آموزشی (PDF / curriculum)

### اپراتور

- [ ] سیاست: کدام PDFها index شوند (بسته‌ها، برنامه درسی — نه کلید پاسخ آزمون)
- [ ] cron یا دکمه ادمین «بازسازی index» پس از آپلود pack

### مهندسی

- [ ] استخراج متن PDF از مسیر `UPLOAD_BASE_DIR` (packs/exams جدا — exams فقط metadata عمومی)
- [ ] chunking (اندازه/overlap ثابت) + `sourceType=pack|curriculum`
- [ ] job پس از `POST /api/admin/packs/upload` (async یا queue ساده)
- [ ] جستجو در ادمین curriculum: «پرسش از محتوا» (read-only)

---

## فاز ۱۴ — R3/R4 پیشرفته (بعد از پایدار شدن R1–R2)

### R3 — ادمین copilot

- [ ] chat ادمین با RAG روی FAQ + مستندات اپراتور (بدون SQL خودکار در فاز اول)
- [ ] (اختیاری) query read-only با allowlist جداول + audit log

### R4 — transcript کلاس

- [ ] پس از transcription واقعی رکورد → chunk + embed
- [ ] والد/دانش‌آموز: خلاصه جلسه با retrieval محدود به کلاس ثبت‌نام

### اپراتور (هر دو)

- [ ] بودجه و سقف مصرف GapGPT در داشبورد vendor
- [ ] بازبینی دوره‌ای chunkهای حاوی PII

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
4. **فاز ۱۰** `GAPGPT_API_KEY` + تحلیل والد واقعی (بدون RAG)
5. **فاز ۱۱–۱۲** RAG FAQ پس از pgvector

---

## ارجاع سریع فایل‌ها

| فایل | نقش |
|------|-----|
| `docs/BACKEND-OPERATOR-GUIDE.md` | استقرار، امنیت، تست اپراتور |
| `COOLIFY_DEPLOY.md` | Coolify / nixpacks / ffmpeg |
| `docs/backend-runbook.md` | deploy / rollback / backup |
| `tests/CHECKLIST.md` | UAT دستی UI |
| `docs/ai-rag-gapgpt.md` | GapGPT، env، معماری RAG |
| `lib/ai/*` | کلاینت chat/embed و config |
