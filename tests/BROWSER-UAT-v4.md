# UAT مرورگر v4

پیش‌نیاز: `npm run dev`, bypass OTP، migrate v4، اختیاری `GAPGPT_API_KEY` در env یا DB.

**UAT کامل (Copilot):** [`COPILOT-UAT-FULL.md`](COPILOT-UAT-FULL.md) · چک‌لیست [`todo-v5.md`](../todo-v5.md) · seed: `npm run seed:uat`

اسکرین‌شات‌ها: `tests/results/uat-v4/` (legacy) · **`tests/results/uat-v5/`** (v5)

## 1. تنظیمات AI (admin)

| مرحله | مسیر | داده | انتظار |
|--------|------|------|--------|
| 1 | `/admin/settings/ai` | — | نمایش provider و ماسک کلید |
| 2 | ذخیره کلید GapGPT | PATCH via UI | `hasGapGptKey` true |
| 3 | تست اتصال | دکمه | alert موفق |
| 4 | `/api/ai/health` | GET | `activeProvider`, `pgvector` |

## 2. FAQ + RAG

| 1 | `/admin/faq` | سؤال/پاسخ جدید | ردیف در لیست |
| 2 | health | `ragChunkCount` ≥ 1 | |

## 3. Analyze (parent/admin)

| 1 | `/parent/dashboard` | تحلیل هوشمند | متن فارسی (نه mock اگر کلید فعال) |
| 2 | `/admin/progress` | Modal تحلیل | 200 |

## 4. Student advise

| 1 | `/student/dashboard` | مشاور — سؤال کوتاه | پاسخ 200 |
| 2 | `POST /api/ai/analyze` as student | — | 403 |

## 5. Exam flow

| 1 | `/admin/exams` | آزمون + انتخاب دانش‌آموز + save | enrollment در DB |
| 2 | student ongoing | شروع آزمون | progress PATCH |
| 3 | `/admin/monitoring` | — | status running / progress |
| 4 | submit | — | finished |

## 6. Admin copilot

| `/admin/ai` | سؤال با context | پاسخ chat |

## Playwright

```bash
npm run test:e2e
```

Specs: `ai-settings.spec.ts`, `ai-analyze.spec.ts`, `student-advise.spec.ts`, `exam-flow.spec.ts` (smoke navigation).
