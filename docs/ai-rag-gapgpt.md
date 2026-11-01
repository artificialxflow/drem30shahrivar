# هوش مصنوعی و RAG — GapGPT (اولویت اول)

## چرا GapGPT

سرویس [گپ‌جی‌پی‌تی](https://gapgpt.app) یک **درگاه OpenAI-compatible** است:

- `base_url`: `https://api.gapgpt.app/v1`
- همان شکل `chat/completions` و `embeddings` — بدون چند کلید جدا برای هر vendor
- مدل‌های پیشنهادی در env (مثلاً `gpt-4o`, `claude-3-7-sonnet`, `gemini-2.0-flash` بسته به پلن حساب)

مستند اپراتور env: `env.example` و `docs/BACKEND-OPERATOR-GUIDE.md`.

## معماری فعلی (فاز ۱۰)

| مسیر | نقش |
|------|-----|
| `lib/ai/config.ts` | خواندن env، ترتیب provider |
| `lib/ai/gapgpt.ts` | chat + embeddings |
| `lib/ai/chat.ts` | مشاور تحصیلی (GapGPT → fallback Google) |
| `POST /api/ai/analyze` | تحلیل والد/ادمین (+ RAG FAQ) |
| `GET/PATCH /api/admin/settings/ai` | تنظیمات provider (DB + env) |
| `POST /api/ai/advise` | مشاور دانش‌آموز |
| `POST /api/ai/chat` | copilot ادمین |

## RAG (فاز ۱۱ به بعد — طراحی)

```
[منبع] FAQ / curriculum / PDF pack / transcript
    → chunk + metadata (scope, classId, role)
    → embed (GAPGPT_EMBEDDING_MODEL)
    → PostgreSQL + pgvector
    → retrieve top-k با فیلتر RBAC
    → prompt + chat (GAPGPT_CHAT_MODEL)
```

### RBAC

- **والد:** فقط دادهٔ فرزند + FAQ عمومی؛ بدون کلید آزمون زنده یا PII سایر کاربران در index.
- **دانش‌آموز:** بدون لو رفتن پاسخ آزمون جاری.
- **ادمین:** copilot با RAG + (بعداً) read-only SQL با audit.

### pgvector

روی Postgres پروداکشن باید extension فعال شود (`CREATE EXTENSION vector;`) — migration جدا در فاز ۱۱.

## چک‌لیست اپراتور (حداقل AI)

1. کلید از پنل گپ‌جی‌پی‌تی → `GAPGPT_API_KEY` در Secrets Coolify
2. `GAPGPT_BASE_URL=https://api.gapgpt.app/v1`
3. `GAPGPT_CHAT_MODEL` (مثلاً `gpt-4o`)
4. برای RAG بعدی: `GAPGPT_EMBEDDING_MODEL`, `RAG_ENABLED=true`
5. redeploy؛ تست: داشبورد والد → «تحلیل هوشمند»

جزئیات فازها: **`todo-v3.md`** — فاز ۱۰ تا ۱۴.
