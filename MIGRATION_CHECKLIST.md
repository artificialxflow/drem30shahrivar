# چک‌لیست انتقال drem.ir به drem و دیپلوی Node

## ۱. تمیز کردن drem
- [ ] خالی/حذف کردن محتوای فعلی app (قبل از کپی)
- [ ] خالی/حذف کردن محتوای فعلی public

## ۲. کپی از drem.ir
- [ ] کپی app (layout، pages، api، login، admin، parent، student)
- [ ] کپی components، contexts، lib، types
- [ ] کپی prisma (schema + migrations)
- [ ] کپی scripts (ensure-dirs.js)
- [ ] کپی middleware.ts، server.ts، next.config، tailwind/postcss
- [ ] به‌روزرسانی package.json (dependencies + scripts)
- [ ] هماهنگ‌سازی tsconfig (path aliases)

## ۳. دیتابیس و Prisma
- [ ] تنظیم DATABASE_URL در env سرور (مطابق .env.production)
- [ ] اجرای npx prisma generate
- [ ] اجرای npx prisma migrate deploy روی سرور (شامل **`20261107000000_v6_emami_parity`** — todo-v6)

## ۴. env
- [ ] نگه داشتن .env و .env.local برای توسعه
- [ ] روی سرور استفاده از مقادیر .env.production (یا همان متغیرها در پنل دیپلوی)

## ۵. سرور Node (server.js)
- [ ] ایجاد server.js در ریشه (اجرا با tsx یا کامپایل به JS)
- [ ] تنظیم npm start: ensure-dirs سپس node server.js (یا tsx server.ts)
- [ ] تست محلی: node server.js یا npm start

## ۶. پاکسازی و تست
- [x] حذف agent log و fetch به 127.0.0.1:7245 از server.ts و signaling-server
- [ ] npm run build بدون خطا
- [ ] اجرای سرور و تست یک درخواست HTTP و در صورت نیاز WebSocket

