import { spawn } from 'child_process';
import { chmodSync, existsSync } from 'fs';
import { mkdtemp, rm, readFile, writeFile } from 'fs/promises';
import { tmpdir } from 'os';
import { createRequire } from 'module';
import { dirname, join } from 'path';
import { createElement } from 'react';
import { log } from '@/lib/logger';

export type InstagramFormat = 'reels' | 'story' | 'feed';
export type InstagramFraming = 'blur-fill' | 'letterbox' | 'center-crop' | 'main-only' | 'stack';
export type InstagramQuality = 'fast' | 'high';

export const INSTAGRAM_FORMAT_SIZE: Record<InstagramFormat, { w: number; h: number }> = {
  reels: { w: 1080, h: 1920 },
  story: { w: 1080, h: 1920 },
  feed: { w: 1080, h: 1350 },
};

export const DEFAULT_INSTAGRAM_EXPORT = {
  format: 'reels' as InstagramFormat,
  framing: 'stack' as InstagramFraming,
  quality: 'fast' as InstagramQuality,
};

export function getMaxExportSeconds(): number {
  const parsed = Number(process.env.INSTAGRAM_EXPORT_MAX_SECONDS);
  if (Number.isFinite(parsed) && parsed > 0) return Math.min(parsed, 600);
  return 180;
}

export class InstagramExportError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.name = 'InstagramExportError';
    this.status = status;
  }
}

function tryChmod(bin: string) {
  if (process.platform === 'win32') return;
  try {
    chmodSync(bin, 0o755);
  } catch {
    /* ignore */
  }
}

function collectFfmpegCandidates(): string[] {
  const names = process.platform === 'win32' ? ['ffmpeg.exe', 'ffmpeg'] : ['ffmpeg'];
  const list: string[] = [];
  const fromEnv = process.env.FFMPEG_PATH?.trim();
  if (fromEnv) list.push(fromEnv);

  try {
    const require = createRequire(__filename);
    const fromPkg = require('ffmpeg-static') as string | null;
    if (fromPkg) list.push(fromPkg);
  } catch {
    /* package not resolvable from bundle */
  }

  for (const name of names) {
    list.push(join(process.cwd(), 'node_modules', 'ffmpeg-static', name));
  }
  list.push('/usr/bin/ffmpeg', '/usr/local/bin/ffmpeg');

  const seen = new Set<string>();
  const existing: string[] = [];
  for (const candidate of list) {
    if (!candidate || seen.has(candidate)) continue;
    seen.add(candidate);
    if (existsSync(candidate)) {
      tryChmod(candidate);
      existing.push(candidate);
    }
  }
  existing.push('ffmpeg');
  return existing;
}

export function resolveFfmpegPath(): string {
  const candidates = collectFfmpegCandidates();
  const bin = candidates[0];
  if (!bin) {
    throw new InstagramExportError(
      'ffmpeg در دسترس نیست. بسته ffmpeg-static را نصب کنید یا FFMPEG_PATH را تنظیم کنید.',
      500
    );
  }
  return bin;
}

function even(n: number): number {
  const v = Math.max(2, Math.round(n));
  return v - (v % 2);
}

function resolveClassFontPath(): string | null {
  const names = ['BYekan+.ttf', 'BYekan+ Bold.ttf'];
  const dirs = [
    join(process.cwd(), 'app', 'fonts'),
    join(process.cwd(), 'fonts'),
    join(process.cwd(), 'public', 'fonts'),
  ];
  for (const dir of dirs) {
    for (const name of names) {
      const p = join(dir, name);
      if (existsSync(p)) return p;
    }
  }
  return null;
}

async function writeTitlePng(outputPath: string, text: string, width: number, height: number): Promise<boolean> {
  const label = text.replace(/[\r\n]+/g, ' ').trim().slice(0, 48);
  if (!label) return false;
  const fontPath = resolveClassFontPath();
  if (!fontPath) return false;
  try {
    const { ImageResponse } = await import('next/og');
    const fontData = await readFile(fontPath);
    const image = new ImageResponse(
      createElement(
        'div',
        {
          style: {
            width: '100%',
            height: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: '#0f172a',
            color: '#ffffff',
            fontSize: Math.max(22, Math.round(height * 0.55)),
            fontFamily: 'BYekan',
            direction: 'rtl',
          },
        },
        label
      ),
      {
        width,
        height,
        fonts: [{ name: 'BYekan', data: fontData, weight: 400, style: 'normal' }],
      }
    );
    await writeFile(outputPath, Buffer.from(await image.arrayBuffer()));
    return true;
  } catch (err) {
    log('warn', 'instagram title png skipped', { message: err instanceof Error ? err.message : String(err) });
    return false;
  }
}

function buildFilter(
  format: InstagramFormat,
  framing: InstagramFraming,
  quality: InstagramQuality,
  durationSec: number,
  hasTitlePng = false
): string {
  const full = INSTAGRAM_FORMAT_SIZE[format];
  const w = quality === 'fast' ? even(full.w * 2 / 3) : full.w;
  const h = quality === 'fast' ? even(full.h * 2 / 3) : full.h;
  const isTall = h / w >= 16 / 9 - 0.01;
  const padTop = isTall ? 64 : 32;
  const padBottom = isTall ? 160 : 64;
  const innerW = w;
  const innerH = h - padTop - padBottom;

  if (framing === 'letterbox') {
    return `[0:v]scale=${w}:${h}:force_original_aspect_ratio=decrease,pad=${w}:${h}:(ow-iw)/2:(oh-ih)/2:black,setsar=1[outv]`;
  }

  if (framing === 'main-only') {
    return `[0:v]crop=iw*3/4:ih:0:0,scale=${w}:${h}:force_original_aspect_ratio=decrease,pad=${w}:${h}:(ow-iw)/2:(oh-ih)/2:black,setsar=1[outv]`;
  }

  if (framing === 'center-crop') {
    return `[0:v]scale=${w}:${h}:force_original_aspect_ratio=increase,crop=${w}:${h},setsar=1[outv]`;
  }

  if (framing === 'stack') {
    const boardTop = 8;
    const gap = 12;
    const camW = even(w * 0.55);
    const camH = even(h * 0.38);
    const logoW = even(w * 0.28);
    const logoH = even(h * 0.2);
    const titleH = 52;
    const bottomPad = 20;
    const stackH = camH + gap + titleH + gap + logoH + bottomPad;
    const boardH = even(Math.max(h * 0.32, h - boardTop - gap - stackH));
    const camY = even(boardTop + boardH + gap);
    const camX = even((w - camW) / 2);
    const titleY = camY + camH + 10;
    const logoY = even(titleY + titleH);
    const logoX = even((w - logoW) / 2);
    const dur = Math.max(durationSec, 0.1);
    const titleOverlay = hasTitlePng
      ? `[t2][1:v]overlay=(W-w)/2:${titleY}:shortest=1[t3];[t3][lv]overlay=${logoX}:${logoY}:shortest=1`
      : `[t2][lv]overlay=${logoX}:${logoY}:shortest=1`;
    return (
      `color=c=0x0f172a:s=${w}x${h}:d=${dur}:r=25[bg];` +
      `[0:v]split=3[srcb][srcc][srcl];` +
      `[srcb]crop=iw*3/4:ih:0:0,scale=${w}:${boardH}:force_original_aspect_ratio=increase,crop=${w}:${boardH}[bv];` +
      `[srcc]crop=iw/4:ih*7/12:iw*3/4:0,scale=${camW}:${camH}:force_original_aspect_ratio=decrease[cv];` +
      `[srcl]crop=iw/4:ih*5/12:iw*3/4:ih*7/12,scale=${logoW}:${logoH}:force_original_aspect_ratio=decrease[lv];` +
      `[bg][bv]overlay=(W-w)/2:${boardTop}:shortest=1[t1];` +
      `[t1][cv]overlay=${camX}:${camY}:shortest=1[t2];` +
      `${titleOverlay},setsar=1,trim=duration=${dur},setpts=PTS-STARTPTS[outv]`
    );
  }

  return (
    `[0:v]split=2[bg][fg];` +
    `[bg]scale=${w}:${h}:force_original_aspect_ratio=increase,crop=${w}:${h},gblur=sigma=8[bgb];` +
    `[fg]scale=${innerW}:${innerH}:force_original_aspect_ratio=decrease[fgv];` +
    `[bgb][fgv]overlay=(W-w)/2:${padTop},setsar=1[outv]`
  );
}

export function validateTimeRange(
  startSec: number | undefined,
  endSec: number | undefined,
  sourceDurationSec: number | null | undefined
): { startSec: number; durationSec: number } {
  const maxLen = getMaxExportSeconds();
  const sourceDur =
    typeof sourceDurationSec === 'number' && sourceDurationSec > 0 ? sourceDurationSec : null;

  const start = startSec ?? 0;
  if (!Number.isFinite(start) || start < 0) {
    throw new InstagramExportError('زمان شروع نامعتبر است.');
  }
  if (sourceDur !== null && start >= sourceDur) {
    throw new InstagramExportError('زمان شروع از مدت رکورد بیشتر است.');
  }

  let end = endSec;
  if (end === undefined || end === null) {
    end = sourceDur !== null ? Math.min(sourceDur, start + maxLen) : start + maxLen;
  }
  if (!Number.isFinite(end) || end <= start) {
    throw new InstagramExportError('بازهٔ زمانی نامعتبر است.');
  }
  if (sourceDur !== null && end > sourceDur) {
    end = sourceDur;
  }

  const durationSec = end - start;
  if (durationSec > maxLen) {
    throw new InstagramExportError(`حداکثر مدت خروجی اینستاگرام ${maxLen} ثانیه است.`);
  }
  return { startSec: start, durationSec };
}

function parseFfmpegTimeSeconds(chunk: string): number | null {
  const matches = [...chunk.matchAll(/time=(\d+):(\d+):(\d+(?:\.\d+)?)/g)];
  const last = matches[matches.length - 1];
  if (!last) return null;
  return Number(last[1]) * 3600 + Number(last[2]) * 60 + Number(last[3]);
}

function runFfmpeg(
  args: string[],
  onProgress?: (playedSec: number) => void
): Promise<void> {
  const bins = collectFfmpegCandidates();
  if (bins.length === 0) {
    return Promise.reject(
      new InstagramExportError(
        'ffmpeg در دسترس نیست. بسته ffmpeg-static را نصب کنید یا FFMPEG_PATH را تنظیم کنید.',
        500
      )
    );
  }

  const tIndex = args.indexOf('-t');
  const clipSec = tIndex >= 0 ? Number(args[tIndex + 1]) || 30 : 30;
  const maxMs = Math.min(15 * 60 * 1000, Math.max(90_000, clipSec * 8000));

  const spawnOnce = (bin: string) =>
    new Promise<void>((resolve, reject) => {
      const child = spawn(bin, args, { windowsHide: true });
      let stderr = '';
      const killer = setTimeout(() => {
        child.kill('SIGKILL');
        reject(new InstagramExportError('تبدیل ویدئو بیش از حد طول کشید و متوقف شد.', 500));
      }, maxMs);
      child.stderr.on('data', (chunk) => {
        const text = chunk.toString();
        stderr += text;
        if (stderr.length > 8000) stderr = stderr.slice(-4000);
        const played = parseFfmpegTimeSeconds(text);
        if (played !== null) onProgress?.(played);
      });
      child.on('error', (err) => {
        clearTimeout(killer);
        reject(
          new InstagramExportError(
            err.message.includes('ENOENT')
              ? 'ffmpeg در دسترس نیست.'
              : `خطا در اجرای ffmpeg: ${err.message}`,
            500
          )
        );
      });
      child.on('close', (code) => {
        clearTimeout(killer);
        if (code === 0) {
          resolve();
          return;
        }
        reject(new InstagramExportError(`تبدیل ویدئو ناموفق بود. ${stderr.slice(-500)}`, 500));
      });
    });

  return (async () => {
    let lastEnoent: unknown;
    for (const bin of bins) {
      try {
        log('info', 'instagram ffmpeg spawn', { bin });
        await spawnOnce(bin);
        return;
      } catch (err) {
        const isMissing =
          err instanceof InstagramExportError && err.message.includes('در دسترس نیست');
        if (!isMissing) throw err;
        lastEnoent = err;
      }
    }
    throw lastEnoent;
  })();
}

export async function exportInstagramMp4(options: {
  inputPath: string;
  format: InstagramFormat;
  framing: InstagramFraming;
  quality: InstagramQuality;
  startSec: number;
  durationSec: number;
  recordingId: string;
  classTitle?: string;
  onProgress?: (percent: number) => void;
}): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), 'ig-export-'));
  const outputPath = join(dir, 'instagram.mp4');
  const preset = options.quality === 'fast' ? 'ultrafast' : 'veryfast';
  const crf = options.quality === 'fast' ? '30' : '23';
  const full = INSTAGRAM_FORMAT_SIZE[options.format];
  const frameW = options.quality === 'fast' ? even(full.w * 2 / 3) : full.w;
  const titlePath = join(dir, 'title.png');
  const hasTitlePng =
    options.framing === 'stack'
      ? await writeTitlePng(titlePath, options.classTitle || '', frameW, 52)
      : false;
  const filter = buildFilter(
    options.format,
    options.framing,
    options.quality,
    options.durationSec,
    hasTitlePng
  );
  const report = (playedSec: number) => {
    const pct = Math.max(1, Math.min(99, Math.round((playedSec / Math.max(options.durationSec, 0.1)) * 100)));
    options.onProgress?.(pct);
  };

  const baseArgs = [
    '-y',
    '-threads',
    '1',
    '-filter_threads',
    '1',
    '-ss',
    String(options.startSec),
    '-t',
    String(options.durationSec),
    '-i',
    options.inputPath,
    ...(hasTitlePng ? ['-i', titlePath] : []),
    '-filter_complex',
    filter,
    '-filter_complex_threads',
    '1',
    '-map',
    '[outv]',
    '-c:v',
    'libx264',
    '-preset',
    preset,
    '-crf',
    crf,
    '-pix_fmt',
    'yuv420p',
    '-shortest',
    '-movflags',
    '+faststart',
  ];

  const withAudio = [
    ...baseArgs.slice(0, -2),
    '-map',
    '0:a?',
    '-c:a',
    'aac',
    '-b:a',
    '96k',
    '-ac',
    '1',
    '-movflags',
    '+faststart',
    outputPath,
  ];
  const videoOnly = [...baseArgs, '-an', outputPath];

  const started = Date.now();
  try {
    try {
      await runFfmpeg(withAudio, report);
    } catch {
      await runFfmpeg(videoOnly, report);
    }
    log('info', 'instagram export done', {
      recordingId: options.recordingId,
      format: options.format,
      framing: options.framing,
      quality: options.quality,
      durationSec: options.durationSec,
      elapsedMs: Date.now() - started,
    });
    options.onProgress?.(100);
    return outputPath;
  } catch (err) {
    await rm(dir, { recursive: true, force: true }).catch(() => undefined);
    throw err;
  }
}

export async function cleanupExportFile(outputPath: string) {
  await rm(dirname(outputPath), { recursive: true, force: true }).catch(() => undefined);
}
