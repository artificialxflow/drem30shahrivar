#!/bin/sh
# Run inside app container after deploying code with fixed migration order.
set -e
cd "$(dirname "$0")/.."
PRISMA_DIR="prisma"
if [ -f schema.prisma ] && [ ! -d prisma ]; then PRISMA_DIR="."; fi
cd "$PRISMA_DIR" 2>/dev/null || true

echo "[1/3] Mark old failed migration as rolled back..."
npx prisma migrate resolve --rolled-back 20250205000000_add_parent_child_and_enrollment 2>/dev/null || echo "(skip if not in history)"

echo "[2/3] migrate deploy..."
npx prisma migrate deploy

echo "[3/3] status:"
npx prisma migrate status
