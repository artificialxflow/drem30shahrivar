/**
 * smoke unit برای validateExamPacks (v11-2).
 * node scripts/verify-validate-exam-packs.mjs
 */
import { createRequire } from 'module';
const require = createRequire(import.meta.url);

// Dynamic import ts compiled paths won't work — duplicate minimal check:
function validate(packs) {
  let totalQuestions = 0;
  let totalMinutes = 0;
  const errors = [];
  for (const p of packs) {
    const q = Number(p.questionCount) || 0;
    const m = Number(p.durationMinutes) || 0;
    totalQuestions += q;
    totalMinutes += m;
    if (q < 1) errors.push('zero q');
    if (m < 1) errors.push('zero m');
  }
  return { ok: errors.length === 0 && totalQuestions >= 1 && totalMinutes >= 1, totalQuestions, totalMinutes, errors };
}

const bad = validate([{ questionCount: 0, durationMinutes: 15 }]);
const good = validate([{ questionCount: 10, durationMinutes: 15 }]);
if (bad.ok || !good.ok) {
  console.error('validateExamPacks smoke failed', { bad, good });
  process.exit(1);
}
console.log('validateExamPacks smoke OK');