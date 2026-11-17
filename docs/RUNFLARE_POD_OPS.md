# Runflare — دستورات داخل pod (v13-14)

مرجع: [`todo-v13.md`](../todo-v13.md) · دیپلوی: [`RUNFLARE_DEPLOY.md`](RUNFLARE_DEPLOY.md)

## خلاصه

| کار | داخل pod production | ماشین dev / CI |
|-----|---------------------|----------------|
| `prisma migrate deploy` | ✅ بله | ✅ (با DATABASE_URL درست) |
| `npm run build` | معمولاً در image آماده است | ✅ قبل از deploy |
| `npm run seed:uat` | ❌ ممنوع (`NODE_ENV=production`) | ✅ dev/staging |
| Playwright E2E | ❌ توصیه نمی‌شود (بدون مرورگر/auth) | ✅ |
| `smoke:health` | ✅ تأیید‌شده روی pod | ✅ `BASE_URL=https://drem.ir` توصیه |

---

## داخل shell پاد (`root@drem-vcn-deploy-...:/app#`)

### ۱) مهاجرت دیتابیس

```bash
npx prisma migrate deploy
```

خروجی «No pending migrations» یعنی DB هم‌خوان است.

پس از deploy batch v13 (کاربر `isActive`): migration `20261116120000_user_is_active` باید اعمال شود؛ اگر pending دیدید، همین دستور را دوباره اجرا کنید.

### ۲) Smoke سبک (بدون Playwright)

```bash
# از داخل pod به سرویس خود اپ (پورت پیش‌فرض Runflare اغلب 3000)
BASE_URL=http://127.0.0.1:3000 npm run smoke:health
```

یا از بیرون (لپ‌تاپ):

```bash
BASE_URL=https://drem.ir npm run smoke:health
```

### ۳) seed:uat — چرا fail می‌خورد؟

در production عمداً قطع می‌شود:

```text
seed-uat: در production اجرا نشود. SEED_UAT_ALLOW=true فقط برای staging کنترل‌شده.
```

- روی **drem.ir** seed نزنید مگر staging جدا با `SEED_UAT_ALLOW=true` و تأیید صریح.
- برای E2E محلی: `npm run seed:uat` با DB dev.

### ۴) Playwright — چرا `Project "admin" not found`؟

بدون `--config` Playwright config ریشه را نمی‌خواند؛ پروژه‌ها در `tests/e2e/playwright.config.ts` هستند.

**در pod اجرا نکنید** (Chromium، OTP، `.auth/`).

روی **ویندوز/لپ‌تاپ** پروژه:

```bash
npm run e2e:install-browsers
npm run seed:uat
npm run test:e2e:v12-v13
```

یا با URL staging/prod (بدون seed روی prod):

```bash
set BASE_URL=https://drem.ir
set MASTER_OTP_CODE=...
npm run test:e2e:v12-v13
```

---

## بعد از deploy v13

1. `migrate deploy` در pod  
2. `BASE_URL=https://drem.ir npm run smoke:health` از لوکال  
3. بازممیزی دستی: [`updates/ux-audit-v12-followup-2026-11-16/screenshots/`](../updates/ux-audit-v12-followup-2026-11-16/screenshots/)  
4. چک‌لیست: [`updates/ux-audit-2026-11-16/UAT-CHECKLIST-v13.md`](../updates/ux-audit-2026-11-16/UAT-CHECKLIST-v13.md)

Backfillهای v11 (در صورت نیاز prod):

```bash
npx tsx scripts/backfill-pack-major-v11.ts
npx tsx scripts/backfill-exam-is-test-v11.ts --apply
```

(فقط پس از backup و در پنجره نگهداری.)