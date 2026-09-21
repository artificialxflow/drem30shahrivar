# Backend Runbook

## Deploy
- Run database migrations: `npm run prisma:migrate:deploy`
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

## Incident Checklist
- Check `api/health/ready` and web socket logs.
- Validate DB connectivity and disk usage.
- Validate upload write permissions for `UPLOAD_BASE_DIR`.
