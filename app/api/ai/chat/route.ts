import { NextRequest, NextResponse } from 'next/server';
import { getUserFromJWT } from '@/lib/auth';
import { runEducationalAdvisorChat } from '@/lib/ai/chat';
import { checkAiRateLimit, logAiUsage } from '@/lib/ai/rateLimit';
import { resolveChatProviderAsync } from '@/lib/ai/settings';
import { formatRagContext, searchRag } from '@/lib/ai/rag/search';

export async function POST(req: NextRequest) {
  const user = await getUserFromJWT(req);
  if (!user || user.role !== 'admin') {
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
    return NextResponse.json({ error: 'هوش مصنوعی پیکربندی نشده' }, { status: 503 });
  }

  const body = await req.json();
  const message = String(body.message || '').trim();
  const context = String(body.context || '').trim();
  if (!message) {
    return NextResponse.json({ error: 'پیام خالی است' }, { status: 400 });
  }

  const ragHits = await searchRag(message, { excludeSourceTypes: ['exam_live'] });
  const ragBlock = formatRagContext(ragHits);

  const userPrompt = `
${context ? `زمینه:\n${context}\n\n` : ''}
${ragBlock ? `منابع:\n${ragBlock}\n\n` : ''}
سؤال مدیر:
${message}
`;

  try {
    const text = await runEducationalAdvisorChat({
      systemInstruction:
        'شما دستیار مدیریت آموزشی drem هستید. پاسخ کوتاه، عملی و فارسی بدهید.',
      userPrompt,
      temperature: 0.6,
    });
    await logAiUsage({ userId: user.id, endpoint: 'chat', provider });
    return NextResponse.json({ result: text, sources: ragHits.length });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : 'خطا';
    return NextResponse.json({ error: msg }, { status: 502 });
  }
}
