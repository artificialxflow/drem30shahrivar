import { resolveChatProvider } from '@/lib/ai/config';
import { getBypassPhones } from '@/lib/otp';

const WEAK_JWT_PLACEHOLDER = 'your-secret-key-change-in-production';

/** Log security warnings at process startup (production). */
export function logProductionEnvWarnings(): void {
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) return;

  const warnings: string[] = [];

  const jwt = process.env.JWT_SECRET || '';
  if (!jwt || jwt.length < 32 || jwt === WEAK_JWT_PLACEHOLDER) {
    warnings.push('JWT_SECRET is missing, short, or still the default placeholder.');
  }

  const bypassPhones = getBypassPhones();
  if (bypassPhones.length > 0) {
    warnings.push(
      `OTP bypass is active for ${bypassPhones.length} phone(s) (BYPASS_PHONE/BYPASS_PHONES + MASTER_OTP_CODE).`,
    );
  }

  if (process.env.ENABLE_DEV_BYPASS === 'true') {
    warnings.push('ENABLE_DEV_BYPASS=true (only affects development, but should be false in production env).');
  }

  if (process.env.DATABASE_URL_REMOTE) {
    warnings.push('DATABASE_URL_REMOTE is set on production — remove if not required.');
  }

  const uploadDir = process.env.UPLOAD_BASE_DIR?.trim();
  if (!uploadDir) {
    warnings.push('UPLOAD_BASE_DIR is not set — uploads may use ephemeral storage.');
  }

  if (process.env.AI_ENABLED !== 'false' && resolveChatProvider() === 'none') {
    warnings.push(
      'No AI key (GAPGPT_API_KEY or GOOGLE_GENAI_API_KEY) — parent smart analysis returns mock text.',
    );
  }

  if (process.env.RAG_ENABLED === 'true' && resolveChatProvider() !== 'gapgpt') {
    warnings.push('RAG_ENABLED=true but GapGPT is not configured — RAG will not work.');
  }

  if (warnings.length === 0) return;

  console.warn('[Security] Production environment warnings:');
  for (const w of warnings) {
    console.warn(`[Security] - ${w}`);
  }
  console.warn('[Security] See docs/BACKEND-OPERATOR-GUIDE.md and todo-v3.md phase 1.');
}
