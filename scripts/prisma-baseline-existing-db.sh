#!/bin/sh
# DB already has tables from older deploys; _prisma_migrations is out of sync.
# Run inside /app after P3018 (relation already exists) or P3009 on init_auth.
set -e
cd "$(dirname "$0")/.."

echo "[0] Remove typo migration name if applied by mistake (185900 vs 195900)..."
printf '%s\n' "DELETE FROM \"_prisma_migrations\" WHERE migration_name = '20260103185900_add_parent_child_and_enrollment';" | npx prisma db execute --stdin

echo "[1] Clear failed init_auth when users table already exists..."
npx prisma migrate resolve --applied 20260103185639_init_auth

echo "[2] migrate deploy (repeat resolve --applied per migration if P3018 says relation exists)..."
if ! npx prisma migrate deploy; then
  echo ""
  echo "If deploy failed with 'already exists', mark THAT migration as applied, e.g.:"
  echo "  npx prisma migrate resolve --applied 20260103195841_add_classes_and_recordings"
  echo "  npx prisma migrate resolve --applied 20260103195900_add_parent_child_and_enrollment"
  echo "  npx prisma migrate resolve --applied 20260421120000_add_exam_progress_audit"
  echo "  npx prisma migrate resolve --applied 20260421143000_add_curriculum_schedule_managed_exams"
  echo "Then: npx prisma migrate deploy"
  exit 1
fi

echo "[3] status:"
npx prisma migrate status
