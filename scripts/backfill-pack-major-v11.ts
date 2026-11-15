/**
 * اصلاح major ناهم‌خوان بسته‌ها (LIVE-01).
 * اجرا: npx tsx scripts/backfill-pack-major-v11.ts --dry-run
 *       npx tsx scripts/backfill-pack-major-v11.ts --apply
 */
import prisma from '@/lib/prisma';
import { inferPackMajorFromLabels, normalizePackMajor } from '@/lib/packs/major';

const dryRun = process.argv.includes('--dry-run') || !process.argv.includes('--apply');

async function main() {
  const packs = await prisma.questionPack.findMany();
  const actions: { id: string; title: string; from: string; to: string; reason: string }[] = [];

  for (const p of packs) {
    const current = normalizePackMajor(p.major);
    const inferred = inferPackMajorFromLabels(p.grade, p.lesson, p.title);
    if (!inferred || inferred === current) continue;
    actions.push({
      id: p.id,
      title: p.title,
      from: current,
      to: inferred,
      reason: `${p.grade} / ${p.lesson}`,
    });
  }

  console.log(`backfill-pack-major-v11: ${actions.length} کاندید (${dryRun ? 'dry-run' : 'apply'})`);
  for (const a of actions) {
    console.log(`  ${a.id.slice(0, 8)}… ${a.title}: ${a.from} → ${a.to} (${a.reason})`);
    if (!dryRun) {
      await prisma.questionPack.update({ where: { id: a.id }, data: { major: a.to } });
    }
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());