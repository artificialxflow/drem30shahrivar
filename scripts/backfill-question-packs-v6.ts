/**
 * پر کردن فیلدهای v6 روی بسته‌های قدیمی (major، دفترچه، ضریب، تعداد سوال).
 * اجرا: npx tsx scripts/backfill-question-packs-v6.ts
 */
import prisma from '@/lib/prisma';

async function main() {
  const packs = await prisma.questionPack.findMany();
  let updated = 0;
  for (const p of packs) {
    const patch: Record<string, unknown> = {};
    if (!p.major) patch.major = 'تجربی';
    if (p.booklets == null || p.booklets < 1) patch.booklets = 1;
    if (p.coefficient == null || p.coefficient < 1) patch.coefficient = 1;
    if (!p.questionCount || p.questionCount < 1) {
      const key = p.answerKeyJson as Record<string, number> | null;
      const fromJson = key ? Object.keys(key).length : 0;
      patch.questionCount = fromJson || 10;
    }
    if (!p.durationMinutes || p.durationMinutes < 1) patch.durationMinutes = 15;
    if (Object.keys(patch).length === 0) continue;
    await prisma.questionPack.update({ where: { id: p.id }, data: patch });
    updated += 1;
  }
  console.log(`backfill-question-packs-v6: ${updated}/${packs.length} به‌روز شد`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
