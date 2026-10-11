#!/bin/sh
# Run inside app container after deploying code with fixed migration order.
# Fixes P3009 (failed 202502...), P3015 (orphan 202502 folder without migration.sql).
set -e
cd "$(dirname "$0")/.."

OLD=20250205000000_add_parent_child_and_enrollment
NEW=20260103195900_add_parent_child_and_enrollment

echo "[1/4] Remove retired 202502 migration directory (P3015)..."
node scripts/prisma-preflight-migrate.js

echo "[2/4] Mark old failed migration as rolled back (ignore errors)..."
npx prisma migrate resolve --rolled-back "$OLD" 2>/dev/null || true

echo "[3/4] migrate deploy..."
if ! npx prisma migrate deploy; then
  echo "[!] deploy failed — trying resolve --applied $NEW (tables may already exist)..."
  npx prisma migrate resolve --applied "$NEW" 2>/dev/null || true
  if ! npx prisma migrate deploy; then
    echo "[!] still failing — see docs/prisma-migration-recovery.md"
    echo "    npx prisma migrate resolve --applied $NEW"
    echo "    npx prisma migrate deploy"
    exit 1
  fi
fi

echo "[4/4] status:"
npx prisma migrate status
