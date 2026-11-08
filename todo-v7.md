# TODO v7 — UAT prod، رفع باگ، UX، و ادامه ops (AI/RAG)

ادامهٔ [`todo-v6.md`](todo-v6.md) · [`todo-v5.md`](todo-v5.md).

**منبع UAT:** [`updates/04/uat-audit-full/REPORT.md`](updates/04/uat-audit-full/REPORT.md) · اسکرین: [`updates/04/uat-audit-full/screenshots/`](updates/04/uat-audit-full/screenshots/)

**اصول**

- اول **P0 باگ‌های UAT** (v7-1)، سپس **داده/محصول** (v7-2)، **UX منو** (v7-3)، **UAT نقش‌ها** (v7-4)، **AI/RAG staging** (v7-5).
- تیک `[x]` = در ریپو یا اجرای موفق روی staging/prod مستند شده.
- تگ‌ها: `[staging]` · `[prod]` · `[dev]` · `[اپراتور]` · **P0/P1/P2**

### وضعیت کلی

| فاز | هدف | اولویت |
|-----|------|--------|
| v7-0 | migrate / smoke / آرشیو UAT | P0 `[اپراتور]` |
| v7-1 | UAT-01..06 در کد | P0 |
| v7-2 | بسته دو PDF، اعتبارسنجی آزمون | P0/P1 |
| v7-3 | IA منو و empty state | P1 |
| v7-4 | student / parent / guard UAT | P0 |
| v7-5 | AI/RAG از todo-v5 | P1 |
| v7-6 | regression و backlog | P1/P2 |

**پیشرفت چک‌لیست:** v7-1 کد **۵/۵** · v7-2 **۵/۵** · v7-3 **۴/۵** · v7-0 **۲/۵** · v7-4 **۱/۴** (e2e در ریپو) · v7-6 **۳/۵** (شمارش 2026-11-08).

---

## v7-0 — اپراتور و پایگاه (P0)

**هدف:** بستن migrate v6 + آماده re-test روی `drem.ir`.

- [x] `npx prisma migrate deploy` روی prod/staging — pod 2026-11-08 (تکرار اپراتور: بدون migration معلق)
- [ ] `npm run staging:v7` کامل روی pod پس از **deploy کد جدید** (`staging:v6` قدیمی است)
- [x] smoke:health در **کد** — [`middleware.ts`](middleware.ts) + [`scripts/smoke-health.mjs`](scripts/smoke-health.mjs) + [`scripts/operator-staging-v7.mjs`](scripts/operator-staging-v7.mjs)
- [ ] smoke:health **سبز روی prod** — فعلاً pod: webrtc OK · `health/ready` و `ai/health` HTML login (build قدیمی) → بعد از deploy دوباره smoke
- [x] Runflare deploy — `ffmpeg-static` optional · حذف `mediasoup`/`mediasoup-client` (بدون استفاده در کد) · [`docs/RUNFLARE_DEPLOY.md`](docs/RUNFLARE_DEPLOY.md) · [`deploy/Dockerfile.runflare`](deploy/Dockerfile.runflare)
- [ ] آرشیو اسکرین دور دوم در `tests/results/uat-v7/` یا `updates/04/uat-audit-full/`
- [x] فایل نمونه آپلود — [`tests/test-files/sample-document.pdf`](tests/test-files/sample-document.pdf)

---

## v7-1 — رفع باگ‌های UAT (P0)

| ID | کار | فایل / DoD |
|----|-----|------------|
| UAT-02 | Hydration `#418` در `/admin/exams` | [`app/admin/exams/page.tsx`](app/admin/exams/page.tsx) — ISO در state، نمایش تاریخ پس از mount |
| UAT-03 | 404 prefetch `/admin/settings` | [`components/admin/AdminBreadcrumb.tsx`](components/admin/AdminBreadcrumb.tsx) — breadcrumb `settings/ai` یکپارچه |
| UAT-04 | ماسک کلید API | [`lib/crypto/settingsCipher.ts`](lib/crypto/settingsCipher.ts) · [`app/admin/settings/ai/page.tsx`](app/admin/settings/ai/page.tsx) |
| UAT-01 | فیلتر رشته بسته‌ها | [`lib/packs/groupPacks.ts`](lib/packs/groupPacks.ts) · [`app/admin/packs/page.tsx`](app/admin/packs/page.tsx) — normalize major + پاک‌کردن stale groups |
| UAT-06 | آزمون ۰ سوال/۰ دقیقه | [`app/admin/exams/[examId]/page.tsx`](app/admin/exams/[examId]/page.tsx) · badge ناقص · [`app/api/admin/exams/route.ts`](app/api/admin/exams/route.ts) حداقل یک بسته |

### چک‌لیست v7-1

- [x] UAT-02 — تاریخ آزمون بدون mismatch هیدرation
- [x] UAT-03 — بدون لینک breadcrumb به `/admin/settings`
- [x] UAT-04 — UI فقط «تنظیم‌شده» / بدون پیشوند کلید
- [x] UAT-01 — فیلتر major یکسان با جدول و empty state
- [x] UAT-06 — هشدار ناقص + اعتبارسنجی ایجاد آزمون با بسته

**DoD:** [x] `npm run build` سبز (local) · [ ] re-UAT در prod پس از deploy · [ ] `npm run test:e2e:v6` روی `[dev]`

---

## v7-2 — داده و محصول آموزشی (P0/P1)

- [x] راهنمای «درس در curriculum» در فرم بسته (UAT-07 مکمل) — لینک [`/admin/curriculum`](app/admin/curriculum/page.tsx)
- [x] آپلود جفت PDF (سؤال + `answerPdfName`) در UI بسته — [`app/admin/packs/page.tsx`](app/admin/packs/page.tsx)
- [x] `POST /api/admin/exams` — حداقل یک بسته و `totalQuestions > 0` (v7-1)
- [x] لینک به [`/admin/accounting/[userId]`](app/admin/accounting/[userId]/page.tsx) از charges
- [x] scheduling → planning با `studentId` در query — [`app/admin/schedules/page.tsx`](app/admin/schedules/page.tsx)

---

## v7-3 — UX / IA منو (P1)

مراجع: بخش ۵ گزارش UAT.

| فعلی | پیشنهاد |
|------|---------|
| برنامه فردی | برنامه‌ریزی دانش‌آموزان |
| رویداد عمومی | تقویم مدرسه |
| کتاب‌ها | کتابخانه و منابع |
| بسته‌های سوال / دروس و سوالات | بانک سؤال و بسته‌ها |
| مرکز آزمون | آزمون‌ها |
| حضور غیاب / حضور و غیاب | حضور و غیاب (یکسان) |
| پیشرفت دانش‌آموزان | گزارش پیشرفت |
| مشاور هوشمند | دستیار آموزشی |
| پیام سریع | پیام‌های آماده |

- [x] یکسان‌سازی برچسب در [`AdminTopNav.tsx`](components/admin/AdminTopNav.tsx) و [`AdminLayout.tsx`](components/layouts/AdminLayout.tsx) — منبع [`lib/admin/adminQuickNav.ts`](lib/admin/adminQuickNav.ts)
- [x] کاهش تکرار top-nav / sidebar — quick nav فقط در `/admin/dashboard`
- [x] خلاصه قبل از ذخیره آزمون — confirm + totals در [`app/admin/exams/page.tsx`](app/admin/exams/page.tsx)
- [x] empty state: schedules، installments (archive exams از قبل در tabs)

---

## v7-4 — UAT دور دوم نقش‌ها (P0)

- [x] student: smoke e2e — [`tests/e2e/v7-student-exams.spec.ts`](tests/e2e/v7-student-exams.spec.ts) · `npm run test:e2e:v7-roles`
- [x] parent: smoke e2e — [`tests/e2e/v7-parent-dashboard.spec.ts`](tests/e2e/v7-parent-dashboard.spec.ts)
- [x] guard: e2e — [`tests/e2e/v7-guard-attendance.spec.ts`](tests/e2e/v7-guard-attendance.spec.ts) (نیاز `TEST_GUARD_PHONE`)
- [ ] تایید دستی / prod و `ragCitations` در parent
- [x] گزارش اولیه — [`updates/04/uat-audit-full/REPORT-v7.md`](updates/04/uat-audit-full/REPORT-v7.md)

---

## v7-5 — AI / RAG / staging (از todo-v5, P1)

ارجاع جزئیات: [`todo-v5.md`](todo-v5.md) v5-2+

- [ ] `/admin/settings/ai` staging: ذخیره، mask، تست اتصال
- [ ] `RAG_ENABLED` + FAQ + `ragChunkCount >= 1`
- [ ] analyze/advise/chat واقعی (نه mock)
- [ ] A1–A5 — [`tests/COPILOT-UAT-FULL.md`](tests/COPILOT-UAT-FULL.md)
- [ ] prod smoke AI بدون leak — بعد از deploy: `smoke:health` روی `/api/ai/health`

---

## v7-6 — کیفیت و regression (P1/P2)

- [x] به‌روز [`docs/action-matrix.md`](docs/action-matrix.md) — بخش v7
- [ ] گسترش `v6-p0-console` پس از fixها
- [x] proctoring backlog — [`docs/BACKLOG-proctoring-v7.md`](docs/BACKLOG-proctoring-v7.md)
- [x] tablet v7 — [`docs/v6-4-tablet-decision.md`](docs/v6-4-tablet-decision.md)

---

## تعریف Done v7

- **P0:** UAT-01..04,06 در prod/staging تایید · migrate deploy · student/parent smoke
- **هدف re-audit:** Stability ≥85 · UX ≥85
- migrate v6: انجام در v7-0 → تیک v6

---

*آخرین به‌روزرسانی: 2026-11-08 — Agent v7-0/3/4/6*
