# TODO v4 — AI، RAG، اسکیما، UAT (Runflare)

ادامهٔ [`todo-v3.md`](todo-v3.md) و خواستهٔ [`updates/01/New Text Document.txt`](updates/01/New Text Document.txt). **مرحلهٔ بعد (UAT/go-live):** [`todo-v5.md`](todo-v5.md).

**مستندات:** [`docs/ai-rag-gapgpt.md`](docs/ai-rag-gapgpt.md) · [`docs/schema-audit-v4.md`](docs/schema-audit-v4.md) · [`tests/BROWSER-UAT-v4.md`](tests/BROWSER-UAT-v4.md) · [`docs/BACKEND-OPERATOR-GUIDE.md`](docs/BACKEND-OPERATOR-GUIDE.md)

**اصول:** GapGPT پیش‌فرض، Google GenAI جایگزین؛ تنظیمات در DB (اولویت بر env)؛ pgvector روی `dremdbpsl_db`؛ Runflare Secrets.

---

## v4-0 — Baseline و مستندات

**هدف:** امنیت repo + هم‌ترازی Runflare.

**پیش‌نیاز:** —

- [x] `env.example` بدون کلید واقعی (placeholder)
- [x] بخش Runflare در `BACKEND-OPERATOR-GUIDE.md`
- [ ] rotate کلید GapGPT اگر قبلاً در git commit شده
- [ ] تأیید extension `vector` در DB (`CREATE EXTENSION IF NOT EXISTS vector`)

**DoD:** clone تازه با env.example امن؛ اپراتور Runflare env را می‌شناسد.

---

## v4-1 — بازبینی اسکیما

**هدف:** مدل‌های v4 + ماتریس UI/API.

**پیش‌نیاز:** v4-0

- [x] [`docs/schema-audit-v4.md`](docs/schema-audit-v4.md)
- [x] Migration `20260421190000_v4_ai_rag_exams`
  - `app_settings` (encrypted blob)
  - `managed_exam_enrollments`
  - `faq_entries`
  - `rag_chunks` + vector(1536)
  - فیلدهای session روی `managed_exam_results`
- [x] به‌روز `docs/action-matrix.md` (موارد v4)

**DoD:** `npx prisma migrate deploy`؛ `migrate status` همه Applied.

---

## v4-2 — تنظیمات AI (پنل)

**هدف:** CRUD کلید/مدل/provider از `/admin/settings/ai`.

**پیش‌نیاز:** v4-1

- [x] `lib/ai/settings.ts` + `lib/crypto/settingsCipher.ts`
- [x] Refactor `lib/ai/config.ts` / `gapgpt.ts` / `chat.ts`
- [x] `GET/PATCH /api/admin/settings/ai` + `POST .../test`
- [x] `GET /api/ai/health`
- [x] UI `app/admin/settings/ai/page.tsx` + سایدبار AdminLayout
- [x] Audit log روی PATCH تنظیمات

**DoD:** analyze با کلید فقط در DB کار کند؛ UI ماسک کلید.

---

## v4-3 — RAG هسته

**هدف:** embed + search pgvector؛ hook در analyze.

**پیش‌نیاز:** v4-2، pgvector

- [x] `lib/ai/rag/chunk.ts`, `embed.ts`, `search.ts`
- [x] RBAC فیلتر scope در search
- [x] `POST /api/ai/analyze` + context RAG وقتی `ragEnabled`
- [ ] index HNSW/IVFFlat پس از داده کافی (دستی اپراتور)

**DoD:** health گزارش chunk count؛ analyze با FAQ seed.

---

## v4-4 — RAG محتوا

**هدف:** FAQ ادمین + ingest pack PDF.

**پیش‌نیاز:** v4-3

- [x] `/api/admin/faq` CRUD + re-embed
- [x] `app/admin/faq/page.tsx`
- [x] ingest پس از آپلود pack (بدون answerKey / exam_live)

**DoD:** FAQ جدید در search؛ pack PDF chunk می‌شود.

---

## v4-5 — AI نقش‌محور

**هدف:** ادمین chat، دانش‌آموز advise، rate limit.

**پیش‌نیاز:** v4-3

- [x] `POST /api/ai/chat` (admin)
- [x] `POST /api/ai/advise` (student)
- [x] UI: `/admin/ai`, student dashboard مشاور
- [x] `lib/ai/rateLimit.ts` + usage log سبک
- [x] student 403 روی `/api/ai/analyze`

**DoD:** هر نقش endpoint درست؛ rate limit فعال.

---

## v4-6 — آزمون عملیاتی

**هدف:** enrollment + heartbeat + monitoring.

**پیش‌نیاز:** v4-1

- [x] API enrollment در create/update exam
- [x] UI exams ذخیره studentIds
- [x] student exams فیلتر enrollment
- [x] `PATCH /api/student/exams/[id]/progress` heartbeat
- [x] monitoring/live از draft progress

**DoD:** معلم قبل submit وضعیت running ببیند.

---

## v4-7 — UAT مرورگر

**هدف:** Playwright + چک‌لیست دستی.

**پیش‌نیاز:** v4-2..v4-6

- [x] [`tests/BROWSER-UAT-v4.md`](tests/BROWSER-UAT-v4.md)
- [x] auth.setup سه نقش (env phones)
- [x] specs: ai-settings, exam-flow, ai-analyze, student-advise
- [x] به‌روز `tests/CHECKLIST.md`

**DoD:** `npm run test:e2e` سبز روی dev با bypass.

---

## v4-8 — Runflare go-live

**هدف:** deploy checklist.

**پیش‌نیاز:** v4-7

- [x] Runflare env + migrate + smoke در operator guide
- [ ] اپراتور: `migrate deploy` روی Runflare
- [ ] smoke: `/api/health/ready`, `/api/ai/health`, BROWSER-UAT خلاصه

**DoD:** staging/production smoke ثبت‌شده.

---

## ترتیب پیشنهادی

1. v4-0 → v4-1 → v4-2 → deploy تست AI settings  
2. v4-3 → v4-4 → v4-5  
3. v4-6 → v4-7 → v4-8  

## ارجاع سریع

| مسیر | نقش |
|------|-----|
| `app/admin/settings/ai/page.tsx` | تنظیمات provider |
| `app/admin/faq/page.tsx` | FAQ RAG |
| `app/admin/ai/page.tsx` | copilot ادمین |
| `lib/ai/rag/*` | RAG |
| `app/api/ai/advise` | مشاور دانش‌آموز |
