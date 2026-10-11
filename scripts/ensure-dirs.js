// Simple startup script to ensure upload directories exist
// This is run before starting the Next.js server in production.

/* eslint-disable no-console */

const fs = require('fs');
const path = require('path');

function looksLikeWindowsPath(value) {
  return /^[A-Za-z]:[\\/]/.test(value) || (value && value.includes('\\'));
}

const envDir = process.env.UPLOAD_BASE_DIR;
const baseDir =
  envDir && process.platform !== 'win32' && looksLikeWindowsPath(envDir)
    ? path.join(process.cwd(), 'uploads')
    : envDir || path.join(process.cwd(), 'uploads');
const recordingsDir = path.join(baseDir, 'recordings');
const instagramDir = path.join(baseDir, 'instagram-exports');
const examQuestionsDir = path.join(baseDir, 'exams', 'questions');
const examAnswersDir = path.join(baseDir, 'exams', 'answers');

function ensureDir(dir) {
  try {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
      console.log(`[ensure-dirs] Created directory: ${dir}`);
    }
  } catch (err) {
    console.error(`[ensure-dirs] Failed to create directory ${dir}:`, err);
  }
}

ensureDir(baseDir);
ensureDir(recordingsDir);
ensureDir(instagramDir);
ensureDir(examQuestionsDir);
ensureDir(examAnswersDir);
ensureDir(path.join(baseDir, 'packs'));

try {
  const { runPreflight } = require('./prisma-preflight-migrate');
  const { removed } = runPreflight();
  if (removed > 0) {
    console.log(`[ensure-dirs] prisma preflight removed ${removed} orphan migration dir(s)`);
  }
} catch (err) {
  console.warn('[ensure-dirs] prisma preflight skipped:', err.message || err);
}

console.log('[ensure-dirs] Directories ensured');


