import { NextRequest, NextResponse } from 'next/server';
import { getUserFromJWT } from '@/lib/auth';
import { runEducationalAdvisorChat } from '@/lib/ai/chat';
import { resolveChatProviderAsync } from '@/lib/ai/settings';

export async function POST(request: NextRequest) {
  const user = await getUserFromJWT(request);
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
  }

  const provider = await resolveChatProviderAsync();
  if (provider === 'none') {
    return NextResponse.json({ error: 'هیچ provider فعال نیست' }, { status: 400 });
  }

  try {
    const text = await runEducationalAdvisorChat({
      systemInstruction: 'You are a connectivity test. Reply in Persian with one short sentence.',
      userPrompt: 'اتصال را تأیید کن.',
      temperature: 0,
    });
    return NextResponse.json({ success: true, provider, sample: text.slice(0, 200) });
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : 'خطا در تست';
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
