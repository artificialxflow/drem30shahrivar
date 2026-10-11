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

function agentLog(message, data, hypothesisId) {
  // #region agent log
  fetch('http://127.0.0.1:7673/ingest/1b97055a-d3a5-4609-ac1b-fa3532cc60da', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Debug-Session-Id': '7db3af' },
    body: JSON.stringify({
      sessionId: '7db3af',
      location: 'scripts/prisma-preflight-migrate.js',
      message,
      data,
      hypothesisId,
      timestamp: Date.now(),
      runId: process.env.DEBUG_RUN_ID || 'preflight',
    }),
  }).catch(() => {});
  // #endregion
  try {
    const logPath = path.join(ROOT, 'debug-7db3af.log');
    fs.appendFileSync(
      logPath,
      `${JSON.stringify({ sessionId: '7db3af', message, data, hypothesisId, timestamp: Date.now() })}\n`,
    );
  } catch {
    /* ignore on read-only /app */
  }
}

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

function listMigrationDirs() {
  const snapshot = { cwd: process.cwd(), root: ROOT, bases: {} };
  for (const base of migrationBases()) {
    if (!fs.existsSync(base)) {
      snapshot.bases[base] = { exists: false, dirs: [] };
      continue;
    }
    const dirs = fs
      .readdirSync(base)
      .filter((name) => {
        try {
          return fs.statSync(path.join(base, name)).isDirectory();
        } catch {
          return false;
        }
      })
      .sort();
    const oldPath = path.join(base, OLD);
    snapshot.bases[base] = {
      exists: true,
      dirs,
      hasOrphan202502: fs.existsSync(oldPath),
      orphanHasSql: fs.existsSync(path.join(oldPath, 'migration.sql')),
    };
  }
  return snapshot;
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
  return removed;
}

function clearStaleDbRow() {
  if (!process.env.DATABASE_URL) {
    console.log('[prisma-preflight] DATABASE_URL unset — skip DB cleanup');
    return false;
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
    return true;
  } catch (err) {
    console.warn('[prisma-preflight] db execute skipped or failed:', err.message || err);
    return false;
  }
}

function runPreflight() {
  const before = listMigrationDirs();
  agentLog('preflight before strip', before, 'B');

  const removed = stripOrphanDirs();
  const after = listMigrationDirs();
  agentLog('preflight after strip', { removed, after }, removed > 0 ? 'B' : 'A');

  const dbCleared = clearStaleDbRow();
  agentLog('preflight db cleanup', { dbCleared }, 'D');

  const stillOrphan =
    after.bases &&
    Object.values(after.bases).some((b) => b.exists && b.hasOrphan202502);
  if (stillOrphan) {
    agentLog('orphan 202502 still present after strip', after, 'C');
  }

  return { removed, stillOrphan };
}

if (require.main === module) {
  runPreflight();
} else {
  module.exports = { runPreflight, listMigrationDirs, OLD };
}
