# نتایج تست‌ها

این پوشه خروجی اجرای تست‌ها را نگه می‌دارد.

## فایل‌ها

| فایل | توضیح |
|------|--------|
| **summary.md** | خلاصه وضعیت هر مرحله تست |
| **static.log** | خروجی کامل lint + tsc + build |
| **apis.log** | خروجی چک APIها (در صورت اجرا) |
| **e2e.log** | خروجی تست E2E (در صورت اجرا) |
| **e2e-report/** | گزارش HTML Playwright (بعد از `npm run test:e2e`) |
| **e2e-results.json** | نتایج JSON Playwright |

## نحوه اجرای کامل

1. **تست استاتیک:**  
   `npm run test:static`  
   در حال حاضر به‌خاطر خطاهای ESLint ناموفق است. خروجی در `static.log` ذخیره شده.

2. **تست API:**  
   سرور را بالا بیاورید (`npm run dev`)، سپس:  
   `npm run test:apis`  
   خروجی را می‌توانید با  
   `npm run test:apis 2>&1 | Out-File tests\results\apis.log -Encoding utf8`  
   در این پوشه ذخیره کنید.

3. **تست E2E:**  
   سرور بالا، دیتابیس و env تنظیم شده، سپس:  
   `npm run test:e2e`  
   گزارش در `e2e-report/` و `e2e-results.json` ساخته می‌شود.
