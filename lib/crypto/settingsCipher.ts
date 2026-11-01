import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from 'crypto';

const ALGO = 'aes-256-gcm';
const IV_LEN = 12;
const TAG_LEN = 16;
const SETTINGS_KEY = 'ai_settings_v1';

function deriveKey(): Buffer {
  const secret =
    process.env.JWT_SECRET?.trim() ||
    process.env.SETTINGS_ENCRYPTION_SECRET?.trim() ||
    'dev-insecure-settings-key-change-me';
  return scryptSync(secret, 'drem-app-settings', 32);
}

export function encryptSettingsJson(payload: object): string {
  const iv = randomBytes(IV_LEN);
  const cipher = createCipheriv(ALGO, deriveKey(), iv);
  const plain = Buffer.from(JSON.stringify(payload), 'utf8');
  const enc = Buffer.concat([cipher.update(plain), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, enc]).toString('base64');
}

export function decryptSettingsJson<T>(blob: string): T {
  const buf = Buffer.from(blob, 'base64');
  const iv = buf.subarray(0, IV_LEN);
  const tag = buf.subarray(IV_LEN, IV_LEN + TAG_LEN);
  const data = buf.subarray(IV_LEN + TAG_LEN);
  const decipher = createDecipheriv(ALGO, deriveKey(), iv);
  decipher.setAuthTag(tag);
  const plain = Buffer.concat([decipher.update(data), decipher.final()]);
  return JSON.parse(plain.toString('utf8')) as T;
}

export { SETTINGS_KEY };

export function maskApiKey(key: string | undefined | null): string | null {
  if (!key || key.length < 8) return key ? '••••' : null;
  return `${key.slice(0, 7)}…${key.slice(-4)}`;
}
