import { stat } from 'fs/promises';
import { join } from 'path';
import { getUploadBaseDir } from '@/lib/upload/baseDir';

export async function formatPackPdfSize(fileName: string | null | undefined): Promise<string | null> {
  if (!fileName) return null;
  const base = getUploadBaseDir();
  if (!base) return null;
  try {
    const st = await stat(join(base, 'packs', fileName));
    const kb = Math.round(st.size / 1024);
    if (kb >= 1024) return `${(kb / 1024).toFixed(1)} MB`;
    return `${kb} KB`;
  } catch {
    return null;
  }
}
