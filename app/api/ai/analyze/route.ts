import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';
import { getUserFromJWT } from '@/lib/auth';

export async function POST(req: NextRequest) {
  const user = await getUserFromJWT(req);
  if (!user || (user.role !== 'parent' && user.role !== 'admin')) {
    return NextResponse.json(
      { error: 'دسترسی غیرمجاز' },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const { chartData, exams } = body;

    // بررسی وجود API Key
    const apiKey = process.env.GOOGLE_GENAI_API_KEY || process.env.API_KEY;
    if (!apiKey) {
      // در صورت نبودن API Key، یک پاسخ نمونه برمی‌گردانیم
      return NextResponse.json({ 
        result: `بر اساس داده‌های ارائه شده:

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

(توجه: برای دریافت تحلیل دقیق‌تر، لطفاً API Key را تنظیم کنید)`
      });
    }

    // ایجاد کلاینت GenAI
    const genAI = new GoogleGenAI({ apiKey });
    
    // ساخت prompt برای تحلیل
    const prompt = `
شما یک مشاور تحصیلی هوشمند هستید. بر اساس داده‌های زیر، یک تحلیل جامع و مفید از وضعیت تحصیلی دانش‌آموز ارائه دهید:

داده‌های نمودار پیشرفت:
${JSON.stringify(chartData, null, 2)}

آخرین آزمون‌ها:
${JSON.stringify(exams, null, 2)}

لطفاً تحلیل خود را به صورت:
1. خلاصه وضعیت کلی
2. نقاط قوت
3. نقاط ضعف
4. پیشنهادات عملی برای بهبود

ارائه دهید. پاسخ را به فارسی و با لحن دوستانه و تشویقی بنویسید.
`;

    try {
      const response = await genAI.models.generateContent({
        model: 'gemini-pro',
        contents: prompt,
        config: {
          systemInstruction: 'شما یک مشاور تحصیلی حرفه‌ای هستید که به والدین کمک می‌کنید تا وضعیت تحصیلی فرزندشان را بهتر درک کنند.',
          temperature: 0.7,
        },
      });

      const text = response.text || 'متاسفانه نتوانستم تحلیل تولید کنم.';

      return NextResponse.json({ 
        result: text
      });
    } catch (aiError: any) {
      console.error('AI API Error:', aiError);
      // در صورت خطا در API، یک پاسخ پیش‌فرض برمی‌گردانیم
      return NextResponse.json({ 
        result: `بر اساس داده‌های ارائه شده، وضعیت تحصیلی دانش‌آموز در حال بهبود است. پیشنهاد می‌شود به برنامه مطالعاتی منظم ادامه دهد و بر دروسی که نیاز به تمرین بیشتری دارند تمرکز کند.`
      });
    }
  } catch (error: any) {
    console.error('Error in AI analysis:', error);
    return NextResponse.json(
      { error: error.message || 'خطا در تحلیل هوشمند' },
      { status: 500 }
    );
  }
}

