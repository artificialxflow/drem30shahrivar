/**
 * Remove retired migration 202502... (replaced by 20260103195900).
 * Fixes P3015 when an orphan folder exists on persistent /app volume (Runflare/Coolify).
 * Optionally clears stale _prisma_migrations row when DATABASE_URL is set.
 */
/* eslint-disable no-console */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const OLD = '20250205000000_add_parent_child_and_enrollment';
const ROOT = path.resolve(__dirname, '..');

function migrationBases() {
  const bases = new Set([
    path.join(ROOT, 'prisma', 'migrations'),
    path.join(ROOT, 'migrations'),
  ]);
  for (const name of ['schema.prisma', path.join('prisma', 'schema.prisma')]) {
    const schemaPath = path.join(ROOT, name);
    if (fs.existsSync(schemaPath)) {
      bases.add(path.join(path.dirname(schemaPath), 'migrations'));
    }
  }
  return [...bases];
}

function stripOrphanDirs() {
  let removed = 0;
  for (const base of migrationBases()) {
    const dir = path.join(base, OLD);
    if (fs.existsSync(dir)) {
      fs.rmSync(dir, { recursive: true, force: true });
      console.log(`[prisma-preflight] removed ${dir}`);
      removed += 1;
    }
  }
  if (removed === 0) {
    console.log('[prisma-preflight] no orphan 202502 migration directory on disk');
  }
}

function clearStaleDbRow() {
  if (!process.env.DATABASE_URL) {
    console.log('[prisma-preflight] DATABASE_URL unset — skip DB cleanup');
    return;
  }
  const sql = `DELETE FROM "_prisma_migrations" WHERE migration_name = '${OLD}';`;
  try {
    execSync('npx prisma db execute --stdin', {
      cwd: ROOT,
      input: sql,
      stdio: ['pipe', 'inherit', 'inherit'],
      env: process.env,
    });
    console.log('[prisma-preflight] cleared stale 202502 row from _prisma_migrations (if any)');
  } catch (err) {
    console.warn('[prisma-preflight] db execute skipped or failed:', err.message || err);
  }
}

stripOrphanDirs();
clearStaleDbRow();
