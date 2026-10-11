#!/usr/sh
# نمونه cron روی سرور (اپراتور) — مسیرها را تنظیم کنید.
# 0 3 * * * /app/scripts/backup-cron.example.sh

set -e
BACKUP_DIR=/var/backups/drem
DATE=$(date +%Y%m%d)
mkdir -p "$BACKUP_DIR"

pg_dump "$DATABASE_URL" -Fc -f "$BACKUP_DIR/db-$DATE.dump"
tar -czf "$BACKUP_DIR/uploads-$DATE.tar.gz" -C /app uploads 2>/dev/null || true

# retention: 14 days
find "$BACKUP_DIR" -type f -mtime +14 -delete
