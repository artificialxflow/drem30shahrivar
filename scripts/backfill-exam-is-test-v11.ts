/**
 * علامت‌گذاری آزمون‌های UAT/AUDIT در prod.
 * npx tsx scripts/backfill-exam-is-test-v11.ts --dry-run
 * npx tsx scripts/backfill-exam-is-test-v11.ts --apply
 */
import prisma from '@/lib/prisma';

const dryRun = process.argv.includes('--dry-run') || !process.argv.includes('--apply');

async function main() {
  const candidates = await prisma.managedExam.findMany({
    where: {
      OR: [
        { title: { contains: 'UAT', mode: 'insensitive' } },
        { title: { contains: 'AUDIT', mode: 'insensitive' } },
      ],
      isTest: false,
    },
    select: { id: true, title: true },
  });
  console.log(`backfill-exam-is-test-v11: ${candidates.length} (${dryRun ? 'dry-run' : 'apply'})`);
  for (const e of candidates) {
    console.log(`  ${e.id.slice(0, 8)}… ${e.title}`);
    if (!dryRun) {
      await prisma.managedExam.update({ where: { id: e.id }, data: { isTest: true } });
    }
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());