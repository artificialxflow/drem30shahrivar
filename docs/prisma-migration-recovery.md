# رفع P3009 — migration ناموفق `20250205000000`

## علت

پوشهٔ migration `20250205000000_add_parent_child_and_enrollment` **قبل از** `init_auth` و `classes` اجرا می‌شد و روی DB خالی fail می‌کرد.  
در ریپو این migration به **`20260103195900_add_parent_child_and_enrollment`** منتقل شد (بعد از `classes`).

## روی سرور پروداکشن (یک‌بار)

داخل کانتینر اپ (`/app` یا مسیر `prisma/`):

### ۱) پاک کردن وضعیت failed از تاریخچه Prisma

```bash
npx prisma migrate resolve --rolled-back 20250205000000_add_parent_child_and_enrollment
```

اگر گفت migration پیدا نشد، در Postgres:

```sql
DELETE FROM "_prisma_migrations"
WHERE migration_name = '20250205000000_add_parent_child_and_enrollment';
```

### ۲) Deploy migrations

```bash
npx prisma migrate deploy
```

### ۳) اگر خطای «relation already exists» برای `class_enrollments`

یعنی جداول از قبل هستند؛ migration جدید را دستی applied علامت بزنید:

```bash
npx prisma migrate resolve --applied 20260103195900_add_parent_child_and_enrollment
npx prisma migrate deploy
```

### ۴) بررسی

```bash
npx prisma migrate status
```

باید همه migrationها **Applied** باشند، شامل `20260421160000_add_v3_domain_models`.
