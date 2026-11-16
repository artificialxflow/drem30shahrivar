# دیپلوی Runflare

## خطای `mediasoup` postinstall (python/pip / دانلود worker)

پکیج‌های **`mediasoup`** / **`mediasoup-client`** از وابستگی‌ها حذف شدند — در کد استفاده نمی‌شوند (WebRTC با `simple-peer` + Socket.IO). postinstall نیاز به pip و build worker داشت و بیلد Runflare را می‌شکست.

## خطای `ffmpeg-static` / GitHub 504 در `npm install`

پکیج `ffmpeg-static` هنگام نصب از GitHub باینری می‌گیرد. روی بیلد Runflare گاهی **504** می‌دهد و کل deploy قطع می‌شود.

**در ریپو (از این commit):**

- `ffmpeg-static` در **`optionalDependencies`** است — اگر دانلود fail شود، `npm install` ادامه می‌یابد.
- برای **خروجی اینستاگرام** در پروداکشن باید **ffmpeg سیستمی** باشد: `FFMPEG_PATH=/usr/bin/ffmpeg`.

### روش A — Dockerfile پیشنهادی (ffmpeg روی image)

1. در Runflare نوع بیلد را **Dockerfile** بگذارید.
2. مسیر: **`deploy/Dockerfile.runflare`**
3. دوباره `runflare deploy`.

### روش B — بیلد پیش‌فرض Runflare (فقط رفع fail نصب)

همان deploy قبلی؛ با optional dep دیگر به خاطر ffmpeg-static fail نمی‌شود.

- اگر تبدیل ویدیو اینستاگرام لازم است، در **Environment Variables** بگذارید:  
  `FFMPEG_PATH=/usr/bin/ffmpeg`  
  و مطمئن شوید روی image واقعاً `ffmpeg` نصب است (در غیر این صورت از روش A استفاده کنید).

### متغیرهای build (اختیاری)

اگر روی image از قبل `ffmpeg` در PATH است، قبل از `npm install`:

- `FFMPEG_BIN=/usr/bin/ffmpeg` — اسکریپت نصب `ffmpeg-static` دانلود را skip می‌کند.

قبل از deploy از لوکال (اختیاری ولی توصیه‌شده):

```bash
npm run check:runflare-deps
```

## بعد از deploy موفق

```bash
BASE_URL=https://drem.ir npm run smoke:health
```

داخل **pod**: migrate، smoke سبک، و اینکه seed/Playwright کجا اجرا شود — [`RUNFLARE_POD_OPS.md`](RUNFLARE_POD_OPS.md).

E2E v12/v13 (فقط dev/CI):

```bash
npm run seed:uat
npm run test:e2e:v12-v13
```

راهنمای env و migrate: [`BACKEND-OPERATOR-GUIDE.md`](BACKEND-OPERATOR-GUIDE.md).
