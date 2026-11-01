import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getUserFromJWT } from '@/lib/auth';
import { runEducationalAdvisorChat } from '@/lib/ai/chat';
import { checkAiRateLimit, logAiUsage } from '@/lib/ai/rateLimit';
import { resolveChatProviderAsync } from '@/lib/ai/settings';
import { formatRagContext, searchRag, formatRagCitationList } from '@/lib/ai/rag/search';

export async function POST(req: NextRequest) {
  const user = await getUserFromJWT(req);
  if (!user || user.role !== 'student') {
    return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
  }

  const limit = checkAiRateLimit(user.id);
  if (!limit.ok) {
    return NextResponse.json(
      { error: 'تعداد درخواست زیاد است', retryAfterSec: limit.retryAfterSec },
      { status: 429 },
    );
  }

  const provider = await resolveChatProviderAsync();
  if (provider === 'none') {
    return NextResponse.json({ error: 'مشاور هوشمند موقتاً در دسترس نیست' }, { status: 503 });
  }

  const body = await req.json();
  const question = String(body.question || '').trim();
  if (!question) {
    return NextResponse.json({ error: 'سؤال خالی است' }, { status: 400 });
  }

  const progress = await prisma.topicProgress.findMany({
    where: { studentId: user.id },
    take: 30,
  });
  const examResults = await prisma.managedExamResult.findMany({
    where: { studentId: user.id, submittedAt: { not: null } },
    include: { managedExam: { select: { title: true } } },
    take: 10,
    orderBy: { submittedAt: 'desc' },
  });

  const ragHits = await searchRag(question, {
    excludeSourceTypes: ['exam_live', 'managed_exam'],
  });
  const ragBlock = formatRagContext(ragHits);

  const userPrompt = `
عملکرد دانش‌آموز (خلاصه):
${JSON.stringify({ progress, exams: examResults.map((r) => ({ title: r.managedExam.title, score: r.score })) }, null, 2)}

${ragBlock ? `منابع کمکی:\n${ragBlock}\n\n` : ''}
سؤال دانش‌آموز:
${question}
`;

  try {
    const text = await runEducationalAdvisorChat({
      systemInstruction:
        'شما مشاور تحصیلی دانش‌آموز دبیرستان هستید. تشویق‌کننده، عملی، و بدون افشای پاسخ آزمون‌های در جریان.',
      userPrompt,
      temperature: 0.7,
    });
    await logAiUsage({ userId: user.id, endpoint: 'advise', provider });
    return NextResponse.json({
      result: text,
      provider,
      ragSources: ragHits.length,
      ragCitations: formatRagCitationList(ragHits),
    });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : 'خطا';
    return NextResponse.json({ error: msg }, { status: 502 });
  }
}
