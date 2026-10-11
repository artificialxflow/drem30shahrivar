#!/bin/sh
# Run inside app container after deploying code with fixed migration order.
# Fixes P3009 (failed 202502...), P3015 (orphan 202502 folder without migration.sql).
set -e
cd "$(dirname "$0")/.."

OLD=20250205000000_add_parent_child_and_enrollment
NEW=20260103195900_add_parent_child_and_enrollment

echo "[1/5] Remove orphan migration directories (P3015: folder without migration.sql)..."
for base in prisma/migrations migrations; do
  dir="$base/$OLD"
  if [ -d "$dir" ] && [ ! -f "$dir/migration.sql" ]; then
    echo "  removing $dir"
    rm -rf "$dir"
  fi
done

echo "[2/5] Mark old failed migration as rolled back (ignore errors)..."
npx prisma migrate resolve --rolled-back "$OLD" 2>/dev/null || true

echo "[3/5] Remove 202502 row from _prisma_migrations..."
printf '%s\n' "DELETE FROM \"_prisma_migrations\" WHERE migration_name = '$OLD';" | npx prisma db execute --stdin

echo "[4/5] migrate deploy..."
if ! npx prisma migrate deploy; then
  echo "[!] deploy failed — if tables class_enrollments/parent_children already exist:"
  echo "    npx prisma migrate resolve --applied $NEW"
  echo "    npx prisma migrate deploy"
  exit 1
fi

echo "[5/5] status:"
npx prisma migrate status
