import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getUserFromJWT } from '@/lib/auth';
import { runEducationalAdvisorChat } from '@/lib/ai/chat';
import { checkAiRateLimit, logAiUsage } from '@/lib/ai/rateLimit';
import { resolveChatProviderAsync } from '@/lib/ai/settings';
import { formatRagContext, searchRag, formatRagCitationList } from '@/lib/ai/rag/search';

const MOCK_RESULT = `بر اساس داده‌های ارائه شده:

خلاصه وضعیت کلی:
میانگین نمرات دانش‌آموز در حال بهبود است. روند پیشرفت مثبت است و نشان می‌دهد که تلاش‌های انجام شده موثر بوده‌اند.

نقاط قوت:
- حضور منظم در آزمون‌ها
- روند صعودی در نمرات
- تعهد به برنامه مطالعاتی

نقاط ضعف:
- نیاز به تمرین بیشتر در برخی دروس
- برخی نمرات نیاز به بهبود دارند

پیشنهادات:
- ادامه برنامه مطالعاتی منظم
- تمرکز بیشتر بر دروسی که نمره پایین‌تری دارند
- استفاده از منابع آموزشی تکمیلی

(توجه: برای تحلیل واقعی، کلید AI را در تنظیمات یا env تنظیم کنید — docs/ai-rag-gapgpt.md)`;

const FALLBACK_RESULT =
  'بر اساس داده‌های ارائه شده، وضعیت تحصیلی دانش‌آموز در حال بهبود است. پیشنهاد می‌شود به برنامه مطالعاتی منظم ادامه دهد و بر دروسی که نیاز به تمرین بیشتری دارند تمرکز کند.';

export async function POST(req: NextRequest) {
  const user = await getUserFromJWT(req);
  if (!user || (user.role !== 'parent' && user.role !== 'admin')) {
    return NextResponse.json(
      { error: 'دسترسی غیرمجاز' },
      { status: 403 }
    );
  }

  const limit = checkAiRateLimit(user.id);
  if (!limit.ok) {
    return NextResponse.json(
      { error: 'تعداد درخواست زیاد است', retryAfterSec: limit.retryAfterSec },
      { status: 429 },
    );
  }

  try {
    const body = await req.json();
    const { chartData, exams, studentId: bodyStudentId } = body;

    if (user.role === 'parent') {
      const studentId = typeof bodyStudentId === 'string' ? bodyStudentId : '';
      if (!studentId) {
        return NextResponse.json({ error: 'شناسه فرزند الزامی است' }, { status: 400 });
      }
      const link = await prisma.parentChild.findUnique({
        where: { parentId_childId: { parentId: user.id, childId: studentId } },
      });
      if (!link) {
        return NextResponse.json({ error: 'این فرزند به حساب والد متصل نیست' }, { status: 403 });
      }
    }

    const provider = await resolveChatProviderAsync();
    if (provider === 'none') {
      return NextResponse.json({ result: MOCK_RESULT, provider: 'none', mock: true });
    }

    const ragQuery = `تحلیل پیشرفت تحصیلی ${JSON.stringify(exams?.slice?.(0, 3) || exams)}`;
    const ragHits = await searchRag(ragQuery, { excludeSourceTypes: ['exam_live'] });
    const ragBlock = formatRagContext(ragHits);

    const prompt = `
شما یک مشاور تحصیلی هوشمند هستید. بر اساس داده‌های زیر، یک تحلیل جامع و مفید از وضعیت تحصیلی دانش‌آموز ارائه دهید:

داده‌های نمودار پیشرفت:
${JSON.stringify(chartData, null, 2)}

آخرین آزمون‌ها:
${JSON.stringify(exams, null, 2)}

${ragBlock ? `منابع سامانه:\n${ragBlock}\n` : ''}

لطفاً تحلیل خود را به صورت:
1. خلاصه وضعیت کلی
2. نقاط قوت
3. نقاط ضعف
4. پیشنهادات عملی برای بهبود

ارائه دهید. پاسخ را به فارسی و با لحن دوستانه و تشویقی بنویسید.
`;

    try {
      const text = await runEducationalAdvisorChat({
        systemInstruction:
          'شما یک مشاور تحصیلی حرفه‌ای هستید که به والدین کمک می‌کنید تا وضعیت تحصیلی فرزندشان را بهتر درک کنند.',
        userPrompt: prompt,
        temperature: 0.7,
      });

      await logAiUsage({ userId: user.id, endpoint: 'analyze', provider });
      return NextResponse.json({
        result: text,
        provider,
        mock: false,
        ragSources: ragHits.length,
        ragCitations: formatRagCitationList(ragHits),
      });
    } catch (aiError: unknown) {
      console.error('AI API Error:', aiError);
      return NextResponse.json({ result: FALLBACK_RESULT, provider, mock: false, degraded: true });
    }
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'خطا در تحلیل هوشمند';
    console.error('Error in AI analysis:', error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
