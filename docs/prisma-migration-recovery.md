# رفع P3009 / P3015 — migration `20250205000000`

## علت

پوشهٔ migration `20250205000000_add_parent_child_and_enrollment` **قبل از** `init_auth` و `classes` اجرا می‌شد و روی DB خالی fail می‌کرد (P3009).  
در ریپو این migration به **`20260103195900_add_parent_child_and_enrollment`** منتقل شد (بعد از `classes`).

بعد از `migrate resolve --rolled-back` ممکن است **P3015** ببینید:

> Could not find the migration file at `migrations/20250205000000_.../migration.sql`

دو علت رایج:

1. ردیف در `_prisma_migrations` مانده — با `DELETE` پاک کنید.
2. **پوشهٔ خالی** `20250205000000_add_parent_child_and_enrollment` روی دیسک هست بدون `migration.sql` (deploy قبلی یا کپی محلی) — Prisma همان P3015 را می‌دهد حتی بعد از DELETE. پیام: *«Please delete the directory or restore the migration file»* → پوشه را **`rm -rf`** کنید؛ فایل migration قدیمی را به ریپو برنگردانید (ترتیب تاریخ اشتباه می‌شود).

## روی سرور پروداکشن (یک‌بار)

داخل کانتینر اپ (`/app`):

### روش سریع (اسکریپت)

```bash
npm run prisma:recover
# یا
sh scripts/prisma-recover-p3009.sh
```

### فقط P3015 (پوشه orphan روی volume)

**ترجیحاً** (preflight خودکار):

```bash
npm run prisma:migrate:deploy
```

یا:

```bash
node scripts/prisma-preflight-migrate.js
npx prisma migrate deploy
```

از `npx prisma migrate deploy` تنها استفاده نکنید — پوشهٔ `202502` روی volume برمی‌گردد.

از نسخهٔ جدید ریپو، **هر build** قبل از `migrate deploy` همان preflight را اجرا می‌کند (`nixpacks.toml`).

### روش دستی

#### ۱) (اختیاری) rolled-back — اگر هنوز failed است

```bash
npx prisma migrate resolve --rolled-back 20250205000000_add_parent_child_and_enrollment
```

#### ۲) حذف پوشهٔ orphan روی دیسک — **اگر بعد از DELETE هنوز P3015 می‌گیرید**

```bash
ls -la prisma/migrations/
rm -rf prisma/migrations/20250205000000_add_parent_child_and_enrollment
# اگر schema در root است:
rm -rf migrations/20250205000000_add_parent_child_and_enrollment
```

روی **ویندوز (قبل از runflare deploy)** اگر این پوشه خالی در پروژه هست، همان را حذف کنید.

#### ۳) حذف ردیف `202502...` از DB

```bash
printf '%s\n' 'DELETE FROM "_prisma_migrations" WHERE migration_name = '\''20250205000000_add_parent_child_and_enrollment'\'';' | npx prisma db execute --stdin
```

یا در `psql` روی دیتابیس:

```sql
DELETE FROM "_prisma_migrations"
WHERE migration_name = '20250205000000_add_parent_child_and_enrollment';
```

#### ۴) Deploy migrations

```bash
npx prisma migrate deploy
```

#### ۵) اگر خطای «relation already exists» برای `class_enrollments` / `parent_children`

جداول از قبل ساخته شده‌اند:

```bash
npx prisma migrate resolve --applied 20260103195900_add_parent_child_and_enrollment
npx prisma migrate deploy
```

#### ۶) بررسی

```bash
npx prisma migrate status
```

باید همه migrationها **Applied** باشند، شامل `20260421160000_add_v3_domain_models`.

## P3018 / P3009 روی `init_auth` — «relation users already exists»

دیتابیس **از قبل** جداول دارد؛ `migrate deploy` دوباره `CREATE TABLE users` می‌زند → **P3018**. ردیف همان migration در `_prisma_migrations` **failed** می‌ماند → **P3009** برای deploy بعدی.

### روش سریع

```bash
sh scripts/prisma-baseline-existing-db.sh
```

### دستی (ترتیب مهم)

**۱)** اگر اشتباهی این نام را زده‌اید (تایپو — `185900` به‌جای `195900`):

```bash
printf '%s\n' 'DELETE FROM "_prisma_migrations" WHERE migration_name = '\''20260103185900_add_parent_child_and_enrollment'\'';' | npx prisma db execute --stdin
```

**۲)** failed `init_auth` را applied علامت بزنید (چون `users` وجود دارد):

```bash
npx prisma migrate resolve --applied 20260103185639_init_auth
```

**۳)** deploy؛ برای هر **P3018** نام migration همان خطا را `--applied` کنید، دوباره deploy:

| اگر خطا روی | دستور |
|-------------|--------|
| `classes` | `npx prisma migrate resolve --applied 20260103195841_add_classes_and_recordings` |
| `class_enrollments` / `parent_children` | `npx prisma migrate resolve --applied 20260103195900_add_parent_child_and_enrollment` |
| exam/progress tables | `npx prisma migrate resolve --applied 20260421120000_add_exam_progress_audit` |
| curriculum / managed exams | `npx prisma migrate resolve --applied 20260421143000_add_curriculum_schedule_managed_exams` |

```bash
npx prisma migrate deploy
```

**۴)** وقتی deploy بدون خطا تمام شد، migrationهای **جدید** (مثلاً `20260421160000_add_v3_domain_models`) خودکار اعمال می‌شوند.

```bash
npx prisma migrate status
```

## نکته نسخه Prisma

روی سرور **Prisma 5.x** (مثل `5.22.0` در `package.json`) بماند؛ پیام upgrade به 8 را در deploy نادیده بگیرید تا با lockfile پروژه یکی باشد.
