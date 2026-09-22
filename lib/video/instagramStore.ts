import { copyFile, mkdir, readdir, readFile, writeFile } from 'fs/promises';
import { existsSync } from 'fs';
import { join } from 'path';
import { getUploadBaseDir } from '@/lib/upload/baseDir';

export interface SavedInstagramExport {
  id: string;
  classId: string;
  recordingId: string;
  downloadName: string;
  format: string;
  framing: string;
  quality: string;
  createdAt: number;
  filePath: string;
}

function exportsDir(classId: string): string | null {
  const base = getUploadBaseDir();
  if (!base) return null;
  return join(base, 'instagram-exports', classId);
}

export async function persistInstagramExport(params: {
  id: string;
  classId: string;
  recordingId: string;
  downloadName: string;
  format: string;
  framing: string;
  quality: string;
  tempPath: string;
}): Promise<SavedInstagramExport> {
  const dir = exportsDir(params.classId);
  if (!dir) throw new Error('مسیر ذخیره‌سازی تنظیم نشده است');
  await mkdir(dir, { recursive: true });
  const filePath = join(dir, `${params.id}.mp4`);
  const metaPath = join(dir, `${params.id}.json`);
  await copyFile(params.tempPath, filePath);
  const saved: SavedInstagramExport = {
    id: params.id,
    classId: params.classId,
    recordingId: params.recordingId,
    downloadName: params.downloadName,
    format: params.format,
    framing: params.framing,
    quality: params.quality,
    createdAt: Date.now(),
    filePath,
  };
  await writeFile(metaPath, JSON.stringify(saved), 'utf8');
  return saved;
}

export async function listInstagramExports(
  classId: string,
  recordingId?: string
): Promise<SavedInstagramExport[]> {
  const dir = exportsDir(classId);
  if (!dir || !existsSync(dir)) return [];
  const names = await readdir(dir);
  const items: SavedInstagramExport[] = [];
  for (const name of names) {
    if (!name.endsWith('.json')) continue;
    try {
      const raw = await readFile(join(dir, name), 'utf8');
      const parsed = JSON.parse(raw) as SavedInstagramExport;
      if (recordingId && parsed.recordingId !== recordingId) continue;
      if (!parsed.filePath || !existsSync(parsed.filePath)) continue;
      items.push(parsed);
    } catch {
      /* skip bad meta */
    }
  }
  return items.sort((a, b) => b.createdAt - a.createdAt);
}

export async function getSavedInstagramExport(
  classId: string,
  exportId: string
): Promise<SavedInstagramExport | null> {
  const dir = exportsDir(classId);
  if (!dir) return null;
  const metaPath = join(dir, `${exportId}.json`);
  if (!existsSync(metaPath)) return null;
  try {
    const parsed = JSON.parse(await readFile(metaPath, 'utf8')) as SavedInstagramExport;
    if (!parsed.filePath || !existsSync(parsed.filePath)) return null;
    return parsed;
  } catch {
    return null;
  }
}
