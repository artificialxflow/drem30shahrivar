# TODO v5 — UAT، go-live، RAG عملیاتی، polish

ادامهٔ [`todo-v4.md`](todo-v4.md) و [`todo-v3.md`](todo-v3.md)؛ جمع‌بندی UAT پروداکشن [`updates/02/01/report-drem-uat.md`](updates/02/01/report-drem-uat.md) و پرامپت QA [`updates/02/01/1.txt`](updates/02/01/1.txt).

**خواستهٔ محصول:** [`updates/01/New Text Document.txt`](updates/01/New%20Text%20Document.txt)

**مستندات:** [`docs/ai-rag-gapgpt.md`](docs/ai-rag-gapgpt.md) · [`docs/schema-audit-v4.md`](docs/schema-audit-v4.md) · [`tests/BROWSER-UAT-v4.md`](tests/BROWSER-UAT-v4.md) · [`tests/COPILOT-UAT-FULL.md`](tests/COPILOT-UAT-FULL.md) · [`docs/BACKEND-OPERATOR-GUIDE.md`](docs/BACKEND-OPERATOR-GUIDE.md) · [`docs/action-matrix.md`](docs/action-matrix.md)

**اصول**

- Provider پیش‌فرض **GapGPT**؛ مدل چت پیش‌فرض **`gpt-4o`** (`GAPGPT_CHAT_MODEL` / [`lib/ai/settings.ts`](lib/ai/settings.ts)).
- تنظیمات AI در DB اولویت بر env؛ کلید فقط masked در UI.
- UAT سنگین (آزمون، RAG، نقش‌ها) روی **staging/dev** با bypass OTP؛ **production** فقط smoke محدود + crawl بدون تغییر تنظیمات حساس.
- گزارش UAT: بدون secret، شمارهٔ واقعی، یا اسکرین کامل جدول کاربران/کلیدها.

**تگ‌ها:** `[staging]` · `[prod]` · `[dev]` · `[اپراتور]`

---

## v4 — فقط بازمانده (ارجاع؛ تکرار پیاده‌سازی `[x]` نیست)

| منبع | موضوع | منتقل به v5 |
|------|--------|-------------|
| v4-0 | rotate GapGPT اگر در git commit شده | v5-0 |
| v4-0 | تأیید extension `vector` در DB | v5-0 |
| v4-3 | index HNSW/IVFFlat پس از chunk کافی | v5-2 |
| v4-8 | `migrate deploy` Runflare؛ smoke health/AI | v5-6 |
| v3 فاز ۱ | Secrets، bypass، migrate، recovery Runflare | v5-0 |
| v3 فاز ۲–۴ | smoke ضبط، curriculum/schedule UAT دستی | v5-7 |

**تأیید prod (2026-11-01):** `GET /api/ai/health` → `activeProvider=gapgpt`, `pgvector=true`, `ragEnabled=false`, `configSource=env` — جزئیات در report UAT.

---

## v5-0 — Baseline اپراتور (staging + prod)

**هدف:** env، DB، smoke؛ پایهٔ هر دو محیط.

**پیش‌نیاز:** —

### Secrets و env

- [ ] `[اپراتور]` `GAPGPT_API_KEY`, `GAPGPT_BASE_URL`, `GAPGPT_CHAT_MODEL=gpt-4o` در Runflare Secrets (نه commit)
- [ ] `[اپراتور]` `AI_ENABLED`؛ `RAG_ENABLED=false` تا ingest/RAG در staging تأیید شود
- [x] `[dev]` مستند `AI_DEFAULT_PROVIDER` در [`env.example`](env.example) (پیش‌فرض: gapgpt؛ فقط `google` برای override)
- [ ] `[prod]` `ENABLE_DEV_BYPASS=false`؛ `BYPASS_*` خالی
- [ ] `[staging]` `ENABLE_DEV_BYPASS=true`, `MASTER_OTP_CODE=0000` (یا policy تیم)
- [ ] `[اپراتور]` rotate کلید GapGPT اگر قبلاً در git commit شده (باز v4-0)
- [ ] `[prod]` `JWT_SECRET` قوی؛ `UPLOAD_BASE_DIR=/app/uploads` + volume؛ `DATABASE_URL` داخلی؛ حذف `DATABASE_URL_REMOTE` از prod
- [ ] `[prod]` `TABANSMS_*` و OTP واقعی smoke
- [ ] `[prod]` `NEXT_PUBLIC_*` با https / wss

### DB و migrate

- [ ] `[staging]` `[prod]` هر deploy: `npx prisma migrate deploy` (شامل `20260421190000_v4_ai_rag_exams`)
- [ ] `[اپراتور]` تأیید `CREATE EXTENSION IF NOT EXISTS vector` (باز v4-0)
- [ ] `[اپراتور]` یک‌بار recovery روی Runflare در صورت نیاز — [`docs/prisma-migration-recovery.md`](docs/prisma-migration-recovery.md)
- [ ] `[اپراتور]` DB موجود: `scripts/prisma-baseline-existing-db.sh` + `migrate status` همه Applied
- [ ] `[اپراتور]` چک‌لیست بخش ۷ در `BACKEND-OPERATOR-GUIDE.md`

### Smoke مشترک (ثبت JSON/تاریخ در operator guide یا `updates/0x/xx/`)

- [ ] `[staging]` `[prod]` `GET /api/health/ready` → 200، `database=ok`
- [ ] `[staging]` `[prod]` `GET /api/ai/health` → `success`, `activeProvider`, `pgvector`, `ragChunkCount`
- [ ] `[staging]` `[prod]` `GET /api/webrtc/health` → 200
- [x] `[dev]` اسکریپت: `npm run smoke:health` — [`scripts/smoke-health.mjs`](scripts/smoke-health.mjs)

**DoD:** برای staging و prod هر کدام یک ردیف smoke ثبت‌شده؛ prod بدون dev bypass.

---

## v5-1 — رفع باگ و UX (اولویت بالا)

**هدف:** شکاف‌های [`updates/02/01/report-drem-uat.md`](updates/02/01/report-drem-uat.md).

**پیش‌نیاز:** v5-0 (اختیاری برای chart)

### مهندسی

- [x] Recharts `width(-1)` / `height(-1)` در [`app/admin/dashboard/page.tsx`](app/admin/dashboard/page.tsx) — `ResponsiveContainer` با `height={300}`
- [x] دکمه «دریافت گزارش» داشبورد → [`/admin/progress`](app/admin/progress/page.tsx)؛ سایر placeholder — [`tests/CHECKLIST.md`](tests/CHECKLIST.md)
- [x] CTA والد وقتی فرزند لینک نشده — بنر + باز کردن modal افزودن فرزند
- [x] راهنمای فیلد `answerKey` (فرمت `ABCD`) در [`app/admin/exams/page.tsx`](app/admin/exams/page.tsx)

### تأیید

- [ ] `[prod]` باز کردن `/admin/dashboard` — بدون warning کنسول Recharts
- [x] به‌روز [`tests/CHECKLIST.md`](tests/CHECKLIST.md) — دکمه گزارش داشبورد

**DoD:** prod داشبورد بدون warning نمودار؛ UX آزمون/والد واضح‌تر.

---

## v5-2 — AI / RAG: تأیید end-to-end

**هدف:** GapGPT پیش‌فرض + RAG در staging؛ prod فقط smoke تنظیمات.

**پیش‌نیاز:** v5-0؛ pgvector

### تنظیمات provider

- [ ] `[staging]` `/admin/settings/ai`: پیش‌فرض GapGPT؛ ذخیره؛ mask کلید؛ **تست اتصال** (بدون اسکرین secret)
- [ ] `[prod]` همان صفحه فقط مشاهده + تست اتصال در صورت policy — **بدون** تغییر کلید/FAQ در گزارش عمومی
- [ ] `[staging]` `[prod]` health: `activeProvider=gapgpt`؛ `configSource` مطابق env/db
- [ ] `[staging]` analyze/advise/chat — پاسخ واقعی (نه mock) با کلید فعال

### RAG (عمدتاً staging)

- [ ] `[staging]` `RAG_ENABLED=true` (env یا پنل) + یک FAQ در [`app/admin/faq/page.tsx`](app/admin/faq/page.tsx)
- [ ] `[staging]` `GET /api/ai/health` → `ragChunkCount >= 1`
- [ ] `[staging]` `POST /api/ai/analyze` (ادمین/والد) — متن با context/citation FAQ
- [ ] `[staging]` ingest یک pack PDF — chunk در health
- [ ] `[اپراتور]` index HNSW/IVFFlat پس از داده کافی (باز v4-3)
- [ ] `[prod]` RAG فقط پس از تأیید staging؛ تا آن زمان `ragEnabled=false` قابل قبول

### چک‌لیست Copilot A1–A5 ([`updates/02/01/1.txt`](updates/02/01/1.txt))

- [ ] A1 تنظیمات + تست اتصال
- [ ] A2 FAQ + embed
- [ ] A3 health `ragChunkCount`
- [ ] A4 `/admin/progress` analyze با RAG
- [ ] A5 `/admin/ai` chat

**DoD staging:** A1–A5 pass؛ prod smoke AI بدون leak secret.

---

## v5-3 — زیرساخت UAT و مستندات

**هدف:** تکرارپذیری Copilot / Playwright ~۹۰ دقیقه.

**پیش‌نیاز:** v5-0

- [x] رسمی‌سازی پرامپت → [`tests/COPILOT-UAT-FULL.md`](tests/COPILOT-UAT-FULL.md)؛ لینک از [`tests/BROWSER-UAT-v4.md`](tests/BROWSER-UAT-v4.md)
- [x] [`scripts/seed-uat.ts`](scripts/seed-uat.ts) + `npm run seed:uat` — **فقط** `[dev]` / `[staging]`
- [x] env: `TEST_*_PHONE` — [`tests/e2e/auth.setup.ts`](tests/e2e/auth.setup.ts) (موجود)
- [x] پوشه گزارش: [`tests/results/uat-v5/README.md`](tests/results/uat-v5/README.md)
- [x] سیاست redaction در README uat-v5

**DoD:** یک session UAT کامل روی `localhost:3000` با bypass قابل تکرار — **اجرای دستی/Copilot باقی مانده** (ابزار آماده است).

---

## v5-4 — UAT آزمون (قلب محصول)

**هدف:** E1–E13 از `1.txt`؛ enrollment، heartbeat، monitoring، نمره.

**پیش‌نیاز:** v5-3 (seed)؛ v5-1 (answerKey UI اختیاری)

### `[staging]` / `[dev]` — اجباری

**Seed (فاز ۱):**

- [ ] S1 login admin → `/admin/dashboard`
- [ ] S2 کاربر student + parent در `/admin/users`
- [ ] S3 curriculum: پایه → درس → فصل
- [ ] S4 pack (اختیاری PDF)
- [ ] S5 رویداد schedule → در `/student/schedule`

**فلو آزمون:**

- [ ] E1–E4: آزمون UAT، audience، start/end، answerKey `ABCD`, enrollment student
- [ ] E5 تب ongoing؛ E6 `/admin/monitoring` پس از شروع student
- [ ] E8–E11: login student → شروع → پاسخ ABCD → submit؛ heartbeat `PATCH .../progress` ~۱۵s
- [ ] E7 نتایج / نمره ~۱۰۰٪
- [ ] enrollment محدود: فقط student انتخاب‌شده آزمون را ببیند

**Teardown:**

- [ ] حذف/آرشیو آزمون و دادهٔ UAT با شناسه یکتا (الگو: `FAUX-DREM-UAT-*` در report schedule)

### `[prod]` — محدود

- [ ] crawl `/admin/exams`, `/admin/monitoring` — 200، بدون crash (مثل report 02/01)
- [ ] **بدون** ساخت کاربر با شمارهٔ تصادفی یا OTP به شمارهٔ واقعی
- [ ] E2E آزمون prod فقط اگر policy OTP/test account تأیید شده — وگرنه «Known limitation» در گزارش

**DoD staging:** E1–E11 + monitoring pass؛ prod crawl ثبت‌شده.

---

## v5-5 — UAT والد، دانش‌آموز، AI نقش‌محور

**هدف:** P1–P4، advise، RBAC.

**پیش‌نیاز:** v5-4 (student با نتیجه آزمون کمک می‌کند)

### `[staging]` / `[dev]`

- [ ] P1 login parent → `/parent/dashboard`
- [ ] P2 افزودن فرزند (شماره student)
- [ ] P3 تحلیل هوشمند — متن AI یا mock روشن
- [ ] P4 فیلتر month/quarter/year
- [ ] E12 student dashboard — مشاور (`POST /api/ai/advise`)
- [ ] E13 `/student/progress`
- [ ] امنیت: student → `POST /api/ai/analyze` → **403**؛ parent → advise مجاز طبق API

### `[prod]`

- [ ] ورود student/parent **فقط** با TabanSMS/test policy مشخص
- [ ] در غیر این صورت: گزارش با Blocker «فاز نقش کامل نشد» (مثل [`report-drem-uat.md`](updates/02/01/report-drem-uat.md))

### خودکار

- [ ] `[dev]` `npm run test:e2e` سبز (specs موجود v4-7)

**DoD:** staging P1–P4 + E12؛ e2e سبز dev؛ prod limitation مستند.

---

## v5-6 — Runflare، CI، شواهد go-live

**هدف:** بستن v4-8 + آرشیو گزارش.

**پیش‌نیاز:** v5-4..v5-5 برای staging کامل؛ v5-0 برای prod smoke

### `[staging]`

- [ ] `npm run build` + `npm run test:e2e` قبل deploy
- [ ] deploy Runflare staging؛ migrate؛ smoke v5-0
- [ ] `npm run test:apis` + خروجی در `tests/results/`

### `[prod]`

- [ ] `[اپراتور]` `migrate deploy` روی Runflare (باز v4-8)
- [ ] smoke: `/api/health/ready`, `/api/ai/health`, `/api/webrtc/health` — ثبت تاریخ
- [ ] crawl smoke URL §4 [`1.txt`](updates/02/01/1.txt) — 200، **بدون** تغییر FAQ/AI settings
- [ ] گزارش Markdown + PNG redacted در `updates/02/02/` یا `updates/03/`
- [x] قالب smoke: [`updates/02/02/README.md`](updates/02/02/README.md)
- [ ] BROWSER-UAT خلاصه (جدول Pass/Total + Blockers)

**DoD:** staging deploy + e2e؛ prod smoke و گزارش آرشیو‌شده.

---

## v5-7 — اسکیما و هم‌ترازی فرانت

**هدف:** action-matrix و UAT دستی صفحات باز v3.

**پیش‌نیاز:** پس از اولین دور UAT staging

- [ ] در صورت شکست UAT: به‌روز [`docs/schema-audit-v4.md`](docs/schema-audit-v4.md) / [`docs/action-matrix.md`](docs/action-matrix.md)
- [ ] UAT دستی curriculum (پایه → درس → فصل → refresh)
- [ ] UAT دستی schedule (ساخت/حذف رویداد — الگوی prod UAT)
- [ ] smoke دستی: ضبط → webm → MP4 اینستا (v3 فاز ۲)
- [x] UI: provider (live/mock) + RAG citations — والد، دانش‌آموز، `/admin/progress`، `/admin/ai` header
- [x] `/admin/progress`: `activeProvider` از health + پیشوند mock/degraded در modal analyze
- [x] `/parent/dashboard` + `/student/dashboard`: provider از health + RAG citations در UI
- [x] [`components/ai/AiAnalysisExtras.tsx`](components/ai/AiAnalysisExtras.tsx) — `RagCitationList`, `AiStatusHint`
- [x] `npm run smoke:health` + قالب ثبت در [`updates/02/02/README.md`](updates/02/02/README.md)

**DoD:** action-matrix وضعیت UAT v5 را منعکس کند.

---

## v5-8 — بک‌لاگ (اولویت پایین)

- [ ] rate limit و لاگ مصرف AI بدون prompt کامل (v3 فاز ۱۰)
- [ ] proctoring زنده؛ pack→exam در UI
- [ ] CI دائمی: build + e2e روی staging قبل `runflare deploy`
- [ ] import اکسل curriculum
- [ ] ذخیره `packIds` در آزمون (v3 فاز ۵ب)
- [x] citation RAG در UI والد (v3 فاز ۱۲) — `ragCitations` در analyze/advise

---

## ترتیب پیشنهادی

1. **v5-0** (staging + prod smoke موازی)
2. **v5-1** (chart — سریع برای prod)
3. **v5-3** سپس **v5-2** روی staging
4. **v5-4** → **v5-5** (staging)
5. **v5-6** (staging deploy + prod گزارش)
6. **v5-7** بازبینی مستندات
7. **v5-8** در صورت زمان

**Session Copilot (~۹۰ دقیقه):** Phase 0 health → seed S1–S6 → E1–E13 → P1–P4 → A1–A5 → crawl §4 `1.txt`.

---

## تعریف Done برای v5

- [ ] staging: آزمون E2E + RAG A1–A5 + `test:e2e` سبز
- [ ] prod: smoke API + crawl ادمین + گزارش redacted + chart بدون warning
- [ ] GapGPT پیش‌فرض در health/settings تأیید شده
- [ ] Blockers prod (OTP/نقش) در گزارش صریح یا با test policy بسته شده

---

## ارجاع سریع

| مسیر | نقش |
|------|-----|
| [`app/admin/settings/ai/page.tsx`](app/admin/settings/ai/page.tsx) | GapGPT / Google / RAG toggle |
| [`app/admin/faq/page.tsx`](app/admin/faq/page.tsx) | FAQ → RAG |
| [`app/admin/ai/page.tsx`](app/admin/ai/page.tsx) | copilot ادمین |
| [`app/admin/exams/page.tsx`](app/admin/exams/page.tsx) | آزمون + enrollment |
| [`app/admin/monitoring`](app/admin/monitoring) | live progress |
| [`lib/ai/settings.ts`](lib/ai/settings.ts) | defaultProvider، merge DB/env |
| [`lib/ai/rag/*`](lib/ai/rag/) | embed / search |
| [`updates/02/01/report-drem-uat.md`](updates/02/01/report-drem-uat.md) | baseline prod UAT |
| [`updates/02/01/1.txt`](updates/02/01/1.txt) | پرامپت QA کامل |
