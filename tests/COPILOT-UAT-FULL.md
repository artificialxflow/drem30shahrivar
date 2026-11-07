# UAT کامل مرورگر — Copilot / Agent QA

پرامپت رسمی پروژه **drem** (RTL). چک‌لیست اجرا: [`todo-v5.md`](../todo-v5.md).

این متن را به Copilot بدهید (Chat یا Agent با **Simple Browser / Playwright**). هدف: end-to-end، اسکرین‌شات، گزارش pass/fail.

منبع اولیه: [`updates/02/01/1.txt`](../updates/02/01/1.txt)

---

## ۰. دستور کلی به Copilot

```
You are QA for the Next.js app "drem" (RTL Persian UI).

Base URL: [LOCAL: http://localhost:3000] OR [PROD: https://drem.ir]

Rules:
1. Test in order: Phase 0 → 1 → 2 → 3 (seed data before dependent flows).
2. For each step: navigate URL, perform actions, capture screenshot to tests/results/uat-v5/{step-id}-{slug}.png
3. Log: step id | URL | pass/fail | HTTP errors | short note
4. Final report: Markdown table + "Blockers" + "Improvement ideas" (product + UX + security)
5. Do not paste secrets (API keys) in the report. Redact phone numbers and names in public reports.
6. Use cookie auth after login; credentials below.
```

---

## ۱. پیش‌نیاز محیط

| مورد | مقدار / اقدام |
|------|----------------|
| سرور | `npm run dev` یا Runflare staging |
| DB | `npx prisma migrate deploy` (شامل `20260421190000_v4_ai_rag_exams`) |
| Seed (dev/staging) | `npm run seed:uat` — [`scripts/seed-uat.ts`](../scripts/seed-uat.ts) |
| OTP dev | `ENABLE_DEV_BYPASS=true`, `MASTER_OTP_CODE=0000` |
| کاربران تست | `TEST_ADMIN_PHONE`, `TEST_STUDENT_PHONE`, `TEST_PARENT_PHONE` (پیش‌فرض 09120000001–003) |
| AI (اختیاری) | `GAPGPT_*` در env یا `/admin/settings/ai` — بدون کلید analyze متن mock |
| پوشه اسکرین‌شات | `tests/results/uat-v5/` |
| گزارش نهایی | `tests/results/uat-v5/report-YYYY-MM-DD.md` یا `updates/0x/xx/` |

**API smoke (بدون UI):**

- `GET /api/health/ready` → 200
- `GET /api/ai/health` → `success`, `pgvector`, `ragChunkCount`, `activeProvider`
- `GET /api/webrtc/health` → 200

---

## ۲. دادهٔ seed (فاز ۱)

| ID | مسیر | داده نمونه | انتظار |
|----|------|------------|--------|
| S0 | CLI | `npm run seed:uat` | کاربران + curriculum + exam + parent-child |
| S1 | `/login` | admin phone + OTP 0000 | redirect → `/admin/dashboard` |
| S2 | `/admin/users` | تأیید student/parent seed | در جدول |
| S3 | `/admin/curriculum` | پایه «دهم» → «ریاضی» → «فصل ۱» | بعد از refresh |
| S4 | `/admin/packs` | بسته + (اختیاری PDF) | ردیف در جدول |
| S5 | `/admin/schedule` | رویداد UAT | در `/student/schedule` |
| S6 | `/parent/dashboard` | فرزند از seed یا افزودن دستی | لیست فرزند |

---

## ۳. فلو آزمون

(همان E1–E13 و P1–P4 در [`updates/02/01/1.txt`](../updates/02/01/1.txt) — فیلد **answerKey** راهنمای ABCD در UI `/admin/exams` موجود است.)

---

## ۴. نقشه URL

همان بخش ۴ فایل `1.txt` — smoke crawl برای prod **بدون** تغییر FAQ/تنظیمات AI.

---

## ۵. AI / RAG — A1–A5

| ID | مسیر | انتظار |
|----|------|--------|
| A1 | `/admin/settings/ai` | GapGPT پیش‌فرض + تست اتصال |
| A2 | `/admin/faq` | FAQ + embed |
| A3 | `/api/ai/health` | `ragChunkCount` ≥ 1 |
| A4 | `/admin/progress` | analyze + نمایش provider در header |
| A5 | `/admin/ai` | chat |

---

## ۶. فرمت گزارش

قالب در [`tests/results/uat-v5/README.md`](results/uat-v5/README.md).

---

## ۷. Known limitations

| موضوع | وضعیت |
|--------|--------|
| prod UAT نقش student/parent | بدون OTP test — Blocker یا staging |
| proctoring زنده | فاز بعد |
| placeholder در صفحات دیگر | [`tests/CHECKLIST.md`](CHECKLIST.md) |

---

## ۸. اجرای خودکار

```bash
npm run seed:uat
npm run dev
npm run test:e2e
```

مراجع: [`BROWSER-UAT-v4.md`](BROWSER-UAT-v4.md), [`CHECKLIST.md`](CHECKLIST.md), [`todo-v5.md`](../todo-v5.md)

---

## ۹. ترتیب session (~۹۰ دقیقه)

1. Phase 0: health APIs  
2. S0 seed → S1–S6  
3. E1–E13  
4. P1–P4  
5. A1–A5  
6. Crawl §4  

---

## ۱۰. فاز V6 (emami parity)

چک‌لیست: [`todo-v6.md`](../todo-v6.md) · گزارش: [`tests/results/uat-v6/report-2026-11-07.md`](../tests/results/uat-v6/report-2026-11-07.md)

| گام | مسیر / دستور |
|-----|----------------|
| Seed | `npm run seed:uat` → `UAT-V6 آزمون دو بسته` |
| بسته + آزمون | `/admin/packs`, `/admin/exams` (PackPicker + AnswerKey derive) |
| دانش‌آموز | `/student/exams` → AnswerKeyGrid → submit |
| حضور CSV | `/admin/attendance` → خروجی CSV |
| لیدربورد | `/admin/leaderboard` + بازه تاریخ |
| E2E smoke | `npx playwright test tests/e2e/v6-packs-exam.spec.ts` |
