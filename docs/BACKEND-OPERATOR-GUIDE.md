# راهنمای اپراتور بک‌اند (استقرار، امنیت، تست)

این سند **عمومی** است و برای هر پروژهٔ بک‌اند (Next.js + API + PostgreSQL + فایل محلی یا سرویس خارجی) قابل استفاده است.  
مخاطب: **DevOps، صاحب محصول، اپراتور پروداکشن** — نه جزئیات کدنویسی.

- جزئیات فنی دیپلوی همان پروژه: `docs/backend-runbook.md` و `COOLIFY_DEPLOY.md` (در صورت وجود).
- لیست متغیرها: **`env.example`** همان ریپو (منبع حقیقت).
- کارهای مهندسی و تکمیل فیچر: فایل **`todo-v*.md`** همان پروژه (مثلاً `todo-v3.md` در drem).

---

## ۱. قبل از go-live — تصمیم‌هایی که فقط شما می‌گیرید

| موضوع | سؤال | اگر مشخص نکنید |
|--------|------|----------------|
| احراز هویت | SMS، ایمیل، یا هر دو؟ | تیم env و پنل سرویس‌دهنده را نمی‌تواند نهایی کند |
| دادهٔ حساس | KYC / پرداخت / استعلام بانکی فعال است؟ | **هرگز** استعلام «شبیه‌سازی شده» یا auto-verify را در پروداکشن قبول نکنید |
| فایل‌ها | آپلود روی دیسک پایدار یا object storage؟ | بعد از ری‌استارت فایل‌ها از بین می‌روند |
| ترافیک | تاریخ عمومی؟ | UAT و migrate قبل از کاربر واقعی |
| bypass تست | آیا شماره/کد ثابت برای ادمین در پروداکشن مجاز است؟ | ریسک ورود بدون SMS |

کارهای کدنویسی در todo پروژه؛ **شما** کلیدها، شارژ سرویس‌ها، دامنه، SSL و دادهٔ اولیهٔ ادمین را تأمین می‌کنید.

---

## ۲. زیرساخت پروداکشن

### ۲.۱ دیتابیس

| کار | توضیح |
|-----|--------|
| `DATABASE_URL` | اتصال PostgreSQL **داخل شبکهٔ هاست** (نام سرویس داخلی، نه IP عمومی مگر ضرورت) |
| Volume جدا برای DB | مسیر معمول `/var/lib/postgresql` — **بدون volume دادهٔ DB با ری‌دیپلوی از بین می‌رود** |
| بعد از هر deploy با اسکیمای جدید | `npm run prisma:migrate:deploy` (preflight + deploy) یا همان در Build — [`prisma-migration-recovery.md`](prisma-migration-recovery.md) برای P3015 |
| پشتیبان | `pg_dump` روزانه + **آزمون restore** هفتگی |

### ۲.۲ دیسک پایدار برای آپلود (در صورت وجود `UPLOAD_BASE_DIR` یا معادل)

| کار | توضیح |
|-----|--------|
| Volume به مسیر env | مثلاً `/app/uploads` روی سرویس اپ |
| هم‌خوانی env و mount | `UPLOAD_BASE_DIR` باید **همان** مسیر mount باشد |
| فضا | رکورد ویدئو سریع پر می‌شود — آستانهٔ هشدار روی پنل |
| پشتیبان | snapshot روزانهٔ همان مسیر |
| retention | در صورت وجود اسکریپت (مثلاً `cleanup-uploads.js`) + `UPLOAD_RETENTION_DAYS` روی cron |
| آزمون PDF (v13-15) | پس از انتشار آزمون: `exams/questions` و `exams/answers`؛ بسته‌ها در `packs/` — smoke: `npm run smoke:exam-pdfs` داخل pod |

### ۲.۳ اجرای اپ

- **Build:** `prisma generate` + `migrate deploy` + `build` (طبق `nixpacks.toml` / پنل).
- **Start:** اسکریپت ایجاد پوشه‌ها (در صورت وجود) + سرور production (`npm run start` یا `node server.js`).
- **پورت:** `HOSTNAME=0.0.0.0`, `PORT` مطابق پروکسی (مثلاً 3000).
- **URLهای عمومی:** `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_API_URL` با **https** و دامنهٔ نهایی.

---

## ۳. متغیرهای محیط — الگوی عمومی

همیشه از **`env.example`** همان پروژه کپی بگیرید. دسته‌بندی معمول:

| دسته | مثال نام‌ها | مسئولیت شما |
|------|-------------|-------------|
| هویت و نشست | `JWT_SECRET`, `SESSION_SECRET` (هر کدام در پروژه) | رشتهٔ تصادفی طولانی؛ rotate در نشت |
| دیتابیس | `DATABASE_URL` | فقط Secrets پنل؛ نه commit |
| OTP / SMS | `TABANSMS_*`, `OTP_EXPIRY_MINUTES`, … | پترن فعال، اعتبار پنل، شماره فرستنده |
| آپلود | `UPLOAD_BASE_DIR`, `UPLOAD_RETENTION_DAYS` | مسیر + volume |
| سرویس‌های realtime | `NEXT_PUBLIC_SIGNALING_URL`, … | همان origin یا wss جدا؛ **مانیتور زنده آزمون** هم از همان signaling (`join-exam-monitor`، مسیر `/api/webrtc/socket`) — اپ باید با `npm start`/server.ts بالا باشد نه فقط `next start` |
| یکپارچه‌سازی اختیاری | کلید API هر vendor | IP allowlist در پنل vendor |
| هوش مصنوعی (drem) | `GAPGPT_API_KEY`, `GAPGPT_BASE_URL`, `GAPGPT_CHAT_MODEL` | اولویت **گپ‌جی‌پی‌تی** (`https://api.gapgpt.app/v1`); fallback `GOOGLE_GENAI_API_KEY` — جزئیات [`docs/ai-rag-gapgpt.md`](ai-rag-gapgpt.md) و `todo-v3.md` فاز ۱۰+ |

**`DATABASE_URL_REMOTE` یا اتصال DB از بیرون:** فقط برای توسعه/ابزار؛ روی سرور پروداکشن معمولاً **حذف** یا خالی — سطح حمله کمتر.

---

## ۴. امنیت — حتماً در پروداکشن

### ۴.۱ حذف یا سخت‌گیری (خطر بالا)

| متغیر / رفتار | خطر | اقدام پیشنهادی |
|----------------|------|----------------|
| `DEV_OTP_*`, `DEV_OTP_PHONE`, `DEV_OTP_CODE` | ورود با کد ثابت | **حذف** از env پروداکشن |
| `ENABLE_DEV_BYPASS=true` | bypass OTP در development | در production `NODE_ENV=production`؛ باز هم `false` بگذارید |
| `MASTER_OTP_CODE` + `BYPASS_PHONE(S)` | ورود **بدون SMS** برای شمارهٔ whitelist | برای go-live عمومی: خالی کنید یا فقط یک ادمین + کد غیرقابل حدس؛ بعداً rotate |
| `JWT_SECRET` ضعیف یا در git | جعل نشست | مقدار جدید در Secrets |
| کلید SMS/API در ریپو | نشت | rotate در پنل vendor |
| auto-verify مالی (اگر پروژه دارد) | تأیید جعلی شبا/KYC | تا پیاده‌سازی استعلام واقعی، ترافیک واقعی نزنید |

### ۴.۲ اصولی که تیم بک‌اند باید رعایت کند (شما در UAT چک کنید)

- endpoint آپلود و دانلود فایل: **احراز هویت + نقش** (نه public بدون توکن).
- rate limit روی `send-otp` و ورود (DB یا Redis).
- هیچ secret در لاگ یا پاسخ API.
- health عمومی فقط readiness؛ جزئیات داخلی leak نشود.

---

## ۵. سرویس SMS (OTP)

چک‌لیست اپراتور (نام متغیرها در `env.example`):

1. پنل SMS (مثلاً IPPanel / ملی‌پیامک / تابان): **اعتبار** و **پترن OTP** فعال.
2. env: `BASE_URL`, `API_KEY`, `SENDER`, `PATTERN_CODE`, `PATTERN_VAR` پر شده.
3. **تست شما:** شماره واقعی → دریافت SMS → ورود موفق.
4. اگر OTP نمی‌آید: پترن، IP سرور، کلید منقضی، یا سقف ارسال.

---

## ۶. یکپارچه‌سازی‌های third-party (الگو)

برای هر vendor (بانک، KYC، صرافی، …) که **در env.example آن پروژه** آمده:

| مرحله | کار شما |
|--------|---------|
| قرارداد / شارژ | موجودی مثبت (API با موجودی منفی خطا می‌دهد) |
| فعال‌سازی سرویس | همان سرویس‌هایی که محصول نیاز دارد |
| API Key | اگر لو رفته → **rotate** و revoke قبلی |
| IP | محدودیت IP خروجی سرور پروداکشن |
| UAT | یک سناریو واقعی (خودتان) + گزارش در پنل vendor |

اگر سرویسی در `env.example` **نیست**، این راهنما آن را اجباری نمی‌کند — فقط همان پروژه.

---

## ۷. چک‌لیست روز go-live

- [ ] `prisma migrate deploy` روی پروداکشن موفق بود
- [ ] redeploy آخرین commit تأیید‌شده
- [ ] bypass OTP و DEV_* حذف یا محدود به سیاست امن
- [ ] `JWT_SECRET` (و هر secret نشست) قوی و فقط در Secrets
- [ ] SMS تست end-to-end
- [ ] `GET /api/health/ready` → 200 و DB متصل
- [ ] volume DB + volume آپلود (در صورت نیاز) متصل
- [ ] `UPLOAD_BASE_DIR` = مسیر mount؛ یک آپلود تست + ری‌استارت → فایل باقی ماند
- [ ] URLهای `NEXT_PUBLIC_*` با SSL درست
- [ ] پشتیبان DB و آپلود زمان‌بندی شده
- [ ] `tests/CHECKLIST.md` یا smoke test پروژه اجرا / علامت‌خورده
- [ ] تأیید کتبی کارفرما / محصول

---

## ۸. تست‌هایی که اپراتور (یا QA) باید اجرا کند

بدون نیاز به نوشتن کد — از ابزارهای موجود ریپو:

| تست | دستور / مسیر | انتظار |
|-----|----------------|--------|
| readiness | `GET /api/health/ready` | 200، دیتابیس ok |
| auth | `tests/CHECKLIST.md` بخش login | OTP یا bypass طبق policy |
| API smoke | `npm run test:apis` (سرور بالا) | بدون fail بحرانی |
| E2E (اختیاری staging) | `npm run test:e2e` | env تست جدا از پروداکشن |
| static (CI) | `npm run test:static` | برای release رسمی ترجیحاً pass |

**قانون:** تست پروداکشن با `BYPASS_PHONE` فقط اگر در سیاست go-live مجاز است؛ برای کاربر نهایی همیشه SMS واقعی.

---

## ۹. عیب‌یابی سریع

| علامت | احتمال اول | کار شما |
|--------|------------|---------|
| 502 / اپ بالا نمی‌آید | migrate fail، crash start | لاگ deploy؛ `migrate deploy` |
| health ready fail | DB down یا `DATABASE_URL` | سرویس postgres، secrets |
| OTP نمی‌آید | SMS / پترن / اعتبار | پنل SMS، env |
| ورود با کد 0000 برای همه | bypass فعال | `BYPASS_*` و `MASTER_OTP_CODE` |
| فایل بعد از deploy نیست | بدون volume یا مسیر اشتباه | دیسک `/app/uploads` + env |
| آپلود 500 | permission یا پر شدن دیسک | فضا، لاگ، `ensure-dirs` |
| WebRTC / کلاس قطع | signaling URL یا firewall | `NEXT_PUBLIC_SIGNALING_URL`, wss |
| استعلام همیشه «تأیید» | mock در کد | **توقف ترافیک**؛ تیم مهندسی |

---

## ۱۰. تقسیم کار: شما vs تیم مهندسی

| شما (اپراتور / محصول) | تیم مهندسی |
|------------------------|------------|
| Secrets، دامنه، SSL، دیسک، شارژ SMS/vendor | API، schema، migrate، تست خودکار |
| دادهٔ اولیه پنل ادمین (کاربر، تنظیمات) | wiring UI به API، حذف mock |
| UAT و امضای go-live | `todo-v*.md`, `action-matrix`, رفع lint/build |
| پشتیبان و مانیتورینگ زیرساخت | rate limit، audit log، hardening کد |

---

## ۱۱. نگهداری دوره‌ای

- هفتگی: بررسی مصرف دیسک آپلود و DB.
- ماهانه: rotate secrets در صورت نشت مشکوک؛ مرور bypass OTP.
- بعد از هر release: migrate + smoke health + یک سناریو login.

---

## ۱۲. پروژهٔ drem (نمونهٔ کوتاه — فقط ارجاع)

| موضوع | ارجاع |
|--------|--------|
| دیپلوی Runflare | [`RUNFLARE_DEPLOY.md`](RUNFLARE_DEPLOY.md) + Environment Variables پنل + [`todo-v4.md`](../todo-v4.md) |
| تکمیل AI / RAG / آزمون | [`todo-v4.md`](../todo-v4.md) |
| env نمونه | `env.example` |
| چک‌لیست دستی UI | `tests/CHECKLIST.md` + `tests/BROWSER-UAT-v4.md` |
| pgvector | extension `vector` روی DB (`dremdbpsl_db`) |

### Runflare — env پیشنهادی (Secrets)

| متغیر | توضیح |
|--------|--------|
| `DATABASE_URL` | PostgreSQL داخلی Runflare |
| `JWT_SECRET` | قوی، فقط Secrets |
| `UPLOAD_BASE_DIR` | `/app/uploads` + volume |
| `GAPGPT_*` / `GOOGLE_*` | bootstrap؛ ترجیحاً تکمیل از `/admin/settings/ai` |
| `RAG_ENABLED` | `true` پس از migrate v4 و FAQ seed |
| `ENABLE_DEV_BYPASS` | `false` در go-live |
| `BYPASS_PHONE` / `MASTER_OTP_CODE` | فقط staging |

### Smoke پس از deploy

```bash
npx prisma migrate deploy
BASE_URL=https://drem.ir npm run smoke:health
BASE_URL=https://drem.ir npm run smoke:ai-leak
npm run staging:v7   # یا node scripts/operator-staging-v7.mjs --smoke-only
```

دستی: `/admin/settings/ai` تست اتصال · [`tests/BROWSER-UAT-v4.md`](../tests/BROWSER-UAT-v4.md) · `npm run test:e2e:v7-uat` · `npm run capture:uat-v7`

سایر پروژه‌ها: همین سند + `env.example` + `todo` همان ریپو کافی است؛ بخش ۱۲ را نادیده بگیرید یا معادل محلی اضافه کنید.
