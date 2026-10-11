# Backend Runbook

اپراتور (استقرار، امنیت env، چک‌لیست go-live، تست smoke): [`BACKEND-OPERATOR-GUIDE.md`](./BACKEND-OPERATOR-GUIDE.md)  
تکمیل فیچر drem: [`../todo-v3.md`](../todo-v3.md)

## Deploy
- Run database migrations: `npm run prisma:migrate:deploy`
- If **P3009** / **P3015** (`202502...`): [`prisma-migration-recovery.md`](./prisma-migration-recovery.md) → `sh scripts/prisma-recover-p3009.sh`
- If **P3018** `users already exists` / failed `init_auth`: same doc → `sh scripts/prisma-baseline-existing-db.sh`
- Start app server with signaling: `npm run start`
- Verify readiness endpoint: `GET /api/health/ready`

## Rollback
- Revert latest app release to previous tag.
- Run backward-compatible DB rollback script if needed.
- Confirm auth and upload APIs with smoke tests.

## Backup
- PostgreSQL: daily logical backup (`pg_dump`) + weekly restore test.
- Uploads: snapshot `UPLOAD_BASE_DIR` daily.
- Retention: run `node scripts/cleanup-uploads.js` via cron.
- Example cron script: `scripts/backup-cron.example.sh` (set `DATABASE_URL`, paths, schedule on host).
- Monitor upload disk usage (e.g. 4GB volume alert before full).

## Incident Checklist
- Check `api/health/ready` and web socket logs.
- Validate DB connectivity and disk usage.
- Validate upload write permissions for `UPLOAD_BASE_DIR`.
