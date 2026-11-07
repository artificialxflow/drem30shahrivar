# Tablet capture options (v6-4 spike)

## گزینه‌ها

1. **Screen share از تبلت (WebRTC)** — معلم share می‌کند؛ بدون USB؛ ساده‌ترین MVP.
2. **Companion Android (WebSocket)** — اپ سبک روی تبلت؛ canvas stroke به سرور؛ latency پایین‌تر.
3. **scrcpy/ADB روی PC اپراتور** — فقط آزمایشگاه؛ برای prod نامناسب.
4. **Web USB** — محدود به Chrome و دستگاه‌های خاص.

## توصیه MVP v7

شروع با **getDisplayMedia** در کلاس آنلاین موجود؛ در v6 فقط مستند و POC.
