# دیپلوی روی Coolify

## چرا بیلد قبلاً fail می‌شد؟

Nixpacks نوع اپ (Node) را تشخیص نمی‌داد. با فایل `nixpacks.toml` در ریشهٔ پروژه این موضوع برطرف شده است.

## کار مهم: ریپوی Coolify باید همین کد را ببیند

لاگ Coolify نشان می‌دهد از **`artificialxflow/-nexarion:main`** دیپلوی می‌شود، در حالی که ریپوی این پروژه **`artificialxflow/dremnew`** است.

- اگر در Coolify می‌خواهی از همین پروژه (dremnew) دیپلوی کنی:
  - در Coolify → **Git Source** را روی **`artificialxflow/dremnew`** و برنچ **`main`** بگذار.
- اگر عمداً از ریپوی **nexarion** دیپلوی می‌کنی:
  - باید کد این پروژه (از جمله `nixpacks.toml`) را به ریپوی nexarion پوش کنی تا Coolify همان commit را بیلد کند.

## بعد از یکی از دو کار بالا

1. **کامیت و پوش:** فایل‌های `nixpacks.toml` (و در صورت تمایل این راهنما) را کامیت و به همان ریپویی که Coolify از آن دیپلوی می‌کند پوش کن.
2. **Base Directory در Coolify:** در تب General باید **Base Directory** برابر `/` یا خالی باشد.
3. **Deploy:** در Coolify دوباره Deploy را بزن (بعد از پوش، commit جدید بیلد می‌شود).

## دستورات Build/Start در Coolify

اگر خالی بگذاری، همان دستورات داخل `nixpacks.toml` استفاده می‌شوند. در غیر این صورت می‌توانی این‌ها را در Coolify ست کنی:

- **Build Command:** `npx prisma generate && node scripts/prisma-preflight-migrate.js && npx prisma migrate deploy && npm run build`
- **Start Command:** `node scripts/ensure-dirs.js && NODE_ENV=production node server.js`

و **Environment Variables** مثل `DATABASE_URL`، `JWT_SECRET` و بقیه را حتماً در Coolify تنظیم کن.

راهنمای امنیت، دیسک، OTP و چک‌لیست go-live: [`docs/BACKEND-OPERATOR-GUIDE.md`](docs/BACKEND-OPERATOR-GUIDE.md).  
خطای migrate **P3009**: [`docs/prisma-migration-recovery.md`](docs/prisma-migration-recovery.md).  
فازبندی تکمیل بک‌اند این پروژه: [`todo-v3.md`](todo-v3.md).

## خروجی اینستاگرام (ffmpeg)

تبدیل رکورد کلاس به MP4 اینستاگرام به `ffmpeg` نیاز دارد. در بیلد Nixpacks بستهٔ `ffmpeg` نصب می‌شود؛ `ffmpeg-static` **اختیاری** است (لوکال/ویندوز). Runflare: [`docs/RUNFLARE_DEPLOY.md`](docs/RUNFLARE_DEPLOY.md).

- اگر تبدیل خطا داد، در Coolify متغیر اختیاری `FFMPEG_PATH` را روی مسیر باینری سیستم بگذار (مثلاً `/usr/bin/ffmpeg`).
- سقف مدت خروجی با `INSTAGRAM_EXPORT_MAX_SECONDS` قابل تنظیم است (پیش‌فرض ۱۸۰).
- فایل webm کلاس تغییر نمی‌کند؛ فقط یک MP4 جدا دانلود می‌شود.
