const fs = require('fs');
const path = require('path');

const baseDir = process.env.UPLOAD_BASE_DIR;
const retentionDays = Number(process.env.UPLOAD_RETENTION_DAYS || 30);

if (!baseDir) {
  console.error('UPLOAD_BASE_DIR is required');
  process.exit(1);
}

const cutoff = Date.now() - retentionDays * 24 * 60 * 60 * 1000;

function walkAndCleanup(dirPath) {
  const entries = fs.readdirSync(dirPath, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      walkAndCleanup(fullPath);
      continue;
    }
    const stat = fs.statSync(fullPath);
    if (stat.mtimeMs < cutoff) {
      fs.unlinkSync(fullPath);
    }
  }
}

walkAndCleanup(baseDir);
console.log(`Upload cleanup completed for files older than ${retentionDays} days.`);
