import type { PrismaClient } from '@prisma/client';

const INVALID_FILENAME_CHARS = /[<>:"/\\|?*\u0000-\u001F]/g;

export const sanitizeRecordingBaseName = (input: string): string => {
  const raw = (input || '').toString();
  const withoutInvalid = raw.replace(INVALID_FILENAME_CHARS, '');
  const normalizedSpaces = withoutInvalid.replace(/\s+/g, ' ').trim();
  const trimmedDots = normalizedSpaces.replace(/^[. ]+|[. ]+$/g, '');
  if (!trimmedDots) return 'recording';
  return trimmedDots.replace(/\s+/g, '-');
};

export const ensureWebmExtension = (fileName: string): string => {
  if (fileName.toLowerCase().endsWith('.webm')) {
    return fileName;
  }
  return `${fileName}.webm`;
};

const splitBaseAndExt = (fileName: string): { base: string; ext: string } => {
  const lastDot = fileName.lastIndexOf('.');
  if (lastDot === -1) {
    return { base: fileName, ext: '' };
  }
  return { base: fileName.slice(0, lastDot), ext: fileName.slice(lastDot) };
};

export const getUniqueRecordingFileName = async (
  prisma: PrismaClient,
  classId: string,
  desiredFileName: string
): Promise<string> => {
  const sanitizedBase = sanitizeRecordingBaseName(desiredFileName);
  const withExtension = ensureWebmExtension(sanitizedBase);
  const { base, ext } = splitBaseAndExt(withExtension);
  const limitedBase = base.slice(0, 120).replace(/[. ]+$/g, '') || 'recording';

  for (let i = 1; i <= 1000; i += 1) {
    const candidate = i === 1 ? `${limitedBase}${ext}` : `${limitedBase}-${i}${ext}`;
    const exists = await prisma.classRecording.findFirst({
      where: { classId, fileName: candidate },
      select: { id: true },
    });
    if (!exists) {
      return candidate;
    }
  }

  throw new Error('Could not generate a unique recording file name');
};
