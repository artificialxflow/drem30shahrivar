import { existsSync } from 'fs';
import { join } from 'path';

function looksLikeWindowsPath(value: string): boolean {
  return /^[A-Za-z]:[\\/]/.test(value) || value.includes('\\');
}

/** مسیر ذخیره آپلود؛ مسیر ویندوزی روی لینوکس نادیده گرفته می‌شود. */
export function getUploadBaseDir(): string | null {
  const raw = process.env.UPLOAD_BASE_DIR?.trim();
  if (raw && !(process.platform !== 'win32' && looksLikeWindowsPath(raw))) {
    return raw;
  }
  const fallback = join(process.cwd(), 'uploads');
  if (raw && process.platform !== 'win32' && looksLikeWindowsPath(raw)) {
    return fallback;
  }
  return raw || fallback;
}
