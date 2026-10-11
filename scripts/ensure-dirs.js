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

console.log('[Debug][H2-H3] ensure-dirs resolved', {
  cwd: process.cwd(),
  uploadBaseDir: process.env.UPLOAD_BASE_DIR || null,
  resolvedBaseDir: baseDir,
  resolvedRecordingsDir: recordingsDir,
  nodeEnv: process.env.NODE_ENV || null,
});

function ensureDir(dir) {
  try {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
      console.log(`[ensure-dirs] Created directory: ${dir}`);
      console.log('[Debug][H3] directory created', { dir });
    } else {
      console.log('[Debug][H3] directory already exists', { dir });
    }
  } catch (err) {
    console.error(`[ensure-dirs] Failed to create directory ${dir}:`, err);
    console.error('[Debug][H3] directory create failed', {
      dir,
      errorMessage: err && err.message ? err.message : String(err),
      errorCode: err && err.code ? err.code : null,
    });
  }
}

ensureDir(baseDir);
ensureDir(recordingsDir);
ensureDir(instagramDir);
ensureDir(examQuestionsDir);
ensureDir(examAnswersDir);
ensureDir(path.join(baseDir, 'packs'));

console.log('[ensure-dirs] Directories ensured');


