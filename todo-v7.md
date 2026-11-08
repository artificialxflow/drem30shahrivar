# TODO v7 — UAT prod، رفع باگ، UX، و ادامه ops (AI/RAG)

ادامهٔ [`todo-v6.md`](todo-v6.md) · [`todo-v5.md`](todo-v5.md).

**منبع UAT:** [`updates/04/uat-audit-full/REPORT.md`](updates/04/uat-audit-full/REPORT.md) · دور دوم: [`REPORT-v7.md`](updates/04/uat-audit-full/REPORT-v7.md)

**اصول:** تیک `[x]` فقط با شواهد در ریپو یا لاگ اپراتور (فایل‌های [`tests/results/uat-v7/`](tests/results/uat-v7/)).

### وضعیت کلی

| فاز | باز / کل (تقریبی) |
|-----|-------------------|
| v7-0 | ۲/۷ |
| v7-1 | ۲/۷ DoD |
| v7-2 | 0 |
| v7-3 | 0 |
| v7-4 | ۱/۵ |
| v7-5 | ۴/۶ |
| v7-6 | 0 |

---

## v7-0 — اپراتور و پایگاه (P0)

- [x] `npx prisma migrate deploy` — pod 2026-11-08
- [x] smoke:health سبز prod — pod + [`SMOKE-PROD-2026-11-08.log`](tests/results/uat-v7/SMOKE-PROD-2026-11-08.log)
- [x] `staging:v7 --smoke-only` prod — `operator-staging-v7.mjs` **exit 0** (health + ai-leak + A3)
- [x] اسکریپت‌ها: [`smoke-health.mjs`](scripts/smoke-health.mjs) · [`operator-staging-v7.mjs`](scripts/operator-staging-v7.mjs) · [`check-runflare-deps.mjs`](scripts/check-runflare-deps.mjs)
- [x] Runflare fixes — ffmpeg optional · حذف mediasoup
- [ ] `staging:v7` **کامل** (seed) — **فقط dev/staging** با `SEED_UAT_ALLOW`؛ **نه prod بدون تأیید**
- [ ] PNG دور دوم — بعد از `capture:uat-v7` + Playwright نصب‌شده
- [x] زیرساخت `tests/results/uat-v7/` + README
- [x] نمونه PDF آپلود

---

## v7-1 — رفع باگ‌های UAT (P0)

- [x] UAT-01..06 در کد (همان فایل‌های قبلی)
- [x] `npm run build` سبز (local)
- [x] اسکریپت regression — [`v7-uat-regression.spec.ts`](tests/e2e/v7-uat-regression.spec.ts)
- [ ] `npm run test:e2e:v7-uat` اجرای سبز — **blocked**: `npx playwright install chromium` روی agent (لاگ [`e2e-v7-uat.log`](tests/results/uat-v7/e2e-v7-uat.log))
- [ ] re-UAT prod UI (همان e2e با `BASE_URL=https://drem.ir` + OTP)
- [ ] `npm run test:e2e:v6` روی dev

---

## v7-2 — داده و محصول

همهٔ موارد `[x]` (بدون تغییر).

---

## v7-3 — UX / IA منو

همهٔ موارد `[x]` (بدون تغییر).

---

## v7-4 — UAT نقش‌ها

- [x] اسپک‌های e2e student/parent/guard در ریپو
- [x] گزارش [`REPORT-v7.md`](updates/04/uat-audit-full/REPORT-v7.md)
- [ ] اجرای سبز `npm run test:e2e:v7-roles` (Playwright)
- [ ] تایید prod دستی + parent analyze / `ragCitations`

---

## v7-5 — AI / RAG

- [x] `ragChunkCount >= 1` prod — smoke: **2**
- [x] `ragEnabled: true` prod — smoke 2026-11-08 (قبلاً false؛ env به‌روز شده)
- [x] COPILOT **A3** — [`npm run smoke:copilot-a3`](package.json) **PASS prod**
- [x] prod smoke AI بدون leak — [`smoke-ai-leak.mjs`](scripts/smoke-ai-leak.mjs)
- [ ] A1 — settings/ai ذخیره · mask · تست اتصال (**دستی + اپراتور**)
- [ ] A2 — FAQ + embed (**دستی**)
- [ ] A4 — progress analyze (**دستی**)
- [ ] A5 — `/admin/ai` chat واقعی (**دستی + کلید GapGPT**)

جزئیات: [`tests/results/uat-v7/OPERATOR-NEXT.md`](tests/results/uat-v7/OPERATOR-NEXT.md)

---

## v7-6 — regression

همهٔ موارد `[x]` (بدون تغییر).

---

## تعریف Done v7 (باقی P0)

- e2e v7-uat + v7-roles سبز (لوکال یا staging)
- capture PNG دور دوم
- re-UAT دستی نقش‌ها در prod
- COPILOT A1, A2, A4, A5

---

*آخرین به‌روزرسانی: 2026-11-08 — smoke prod + operator --smoke-only؛ e2e blocked Playwright*
