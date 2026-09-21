'use client';

import { useRouter } from 'next/navigation';
import { Button, Badge } from '@/components/UIComponents';
import { GraduationCap, Instagram, Send, Linkedin } from 'lucide-react';

export default function Home() {
  const router = useRouter();
  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 scroll-smooth" dir="rtl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
        {/* Header */}
        <header className="flex items-center justify-between py-4">
          <div className="flex items-center gap-2">
            <div className="bg-primary text-white p-2 rounded-lg">
              <GraduationCap size={20} />
            </div>
            <span className="font-bold text-slate-900 text-lg">drem.ir - دکتر امامی</span>
          </div>
          <nav className="hidden md:flex items-center gap-6 text-sm text-slate-600">
            <a href="#features" className="hover:text-slate-900 transition">ویژگی‌ها</a>
            <a href="#blog" className="hover:text-slate-900 transition">بلاگ</a>
            <a href="#contact" className="hover:text-slate-900 transition">تماس</a>
          </nav>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="outline" onClick={() => router.push('/login')}>ورود</Button>
            <Button size="sm" onClick={() => router.push('/login')}>ثبت‌نام</Button>
          </div>
        </header>

        <div className="grid md:grid-cols-2 gap-8 items-center" id="hero">
          <div className="text-center md:text-right space-y-4">
            <div className="flex items-center justify-center md:justify-start gap-3">
              <div className="bg-primary text-white p-3 rounded-xl">
                <GraduationCap size={32} />
              </div>
              <h1 className="text-4xl md:text-5xl font-bold text-slate-900">
                drem.ir - دکتر امامی
              </h1>
            </div>
            <p className="text-xl text-slate-600">
              پلتفرم جامع مدیریت یادگیری و برگزاری آزمون آنلاین 🎓
            </p>
            <p className="text-slate-500 max-w-xl mx-auto md:mx-0">
              سیستم هوشمند مدیریت آموزشی از اول ابتدایی تا کنکور با قابلیت برنامه‌ریزی، آزمون‌گیری و تحلیل پیشرفت
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center md:justify-start items-center">
              <Button size="lg" className="w-full sm:w-auto" onClick={() => router.push('/admin/dashboard')}>
                پنل مدیریت
              </Button>
              <Button variant="outline" size="lg" className="w-full sm:w-auto" onClick={() => router.push('/student/dashboard')}>
                پنل دانش‌آموز
              </Button>
              <Button variant="ghost" size="lg" className="w-full sm:w-auto" onClick={() => router.push('/parent/dashboard')}>
                پنل والدین
              </Button>
            </div>
          </div>
          <div className="relative">
            <div className="absolute inset-0 bg-gradient-to-br from-blue-100 via-emerald-50 to-white rounded-3xl blur-2xl" />
            <div className="relative bg-white border border-slate-200 rounded-3xl shadow-lg p-6 space-y-3">
              <div className="flex items-center gap-2">
                <Badge variant="info">نمونه رابط</Badge>
                <span className="text-xs text-slate-500">UI پنل ادمین</span>
              </div>
              <div className="space-y-2 text-sm text-slate-700">
                <div className="flex justify-between">
                  <span>برنامه‌ریزی ریاضی</span>
                  <Badge variant="success">فعال</Badge>
                </div>
                <div className="flex justify-between">
                  <span>آزمون هفتگی فیزیک</span>
                  <Badge variant="warning">در انتظار</Badge>
                </div>
                <div className="flex justify-between">
                  <span>تحلیل والدین</span>
                  <Badge variant="info">گزارش آماده</Badge>
                </div>
              </div>
              <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
                <p className="text-xs text-slate-500 mb-2">نمودار پیشرفت نمونه</p>
                <div className="h-2 w-full bg-slate-200 rounded-full overflow-hidden">
                  <div className="h-full bg-primary rounded-full" style={{ width: '72%' }} />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* سکشن ویژگی‌ها */}
        <div id="features" className="space-y-6">
          <div className="text-center">
            <h2 className="text-3xl font-bold text-slate-900">ویژگی‌های کلیدی</h2>
            <p className="text-slate-500 mt-2 max-w-2xl mx-auto">
              برنامه‌ریزی هوشمند، مانیتورینگ آزمون و تحلیل پیشرفت در یک پلتفرم یکپارچه.
            </p>
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            {[
              { title: 'تقویم شمسی + Drag & Drop', desc: 'زمان‌بندی مطالعه و آزمون برای کلاس‌ها و گروه‌ها' },
              { title: 'مانیتورینگ زنده آزمون', desc: 'درصد پیشرفت، تخلفات و وضعیت لحظه‌ای دانش‌آموزان' },
              { title: 'تحلیل هوشمند', desc: 'گزارش‌های والدین، تراز و پیشنهادهای AI' },
            ].map((item, idx) => (
              <div key={idx} className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-2">
                <h3 className="font-bold text-lg text-slate-900">🎯 {item.title}</h3>
                <p className="text-sm text-slate-600">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* سکشن بلاگ و سئو */}
        <div id="blog" className="space-y-6">
          <div className="text-center">
            <h2 className="text-3xl font-bold text-slate-900">بلاگ drem.ir برای مارکتینگ و سئو</h2>
            <p className="text-slate-500 mt-2 max-w-2xl mx-auto">
              انتشار منظم مقالات آموزشی برای جذب ترافیک، رعایت اصول سئو و اتصال آسان به سرچ کنسول.
            </p>
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            {[
              { title: 'راهنمای جامع برنامه‌ریزی کنکور', tag: 'برنامه‌ریزی', time: '۵ دقیقه مطالعه' },
              { title: '۵ تکنیک طلایی در تست‌زنی سریع', tag: 'تست‌زنی', time: '۷ دقیقه مطالعه' },
              { title: 'چطور والدین پیشرفت فرزند را رصد کنند؟', tag: 'والدین', time: '۴ دقیقه مطالعه' },
            ].map((post, idx) => (
              <div key={idx} className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm flex flex-col gap-2">
                <Badge variant="info" className="w-fit">{post.tag}</Badge>
                <h3 className="font-bold text-lg text-slate-900">{post.title}</h3>
                <p className="text-xs text-slate-500">{post.time}</p>
                <Button variant="outline" size="sm" className="mt-2 w-fit">مطالعه</Button>
              </div>
            ))}
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-sm text-slate-600">
            <ul className="list-disc pr-4 space-y-1">
              <li>بهینه‌سازی هدینگ‌ها و متاتگ‌های اوپن‌گراف برای سئو.</li>
              <li>امکان اتصال به سرچ کنسول (افزودن فایل یا متاتگ تایید دامنه).</li>
              <li>ساختار کارت‌های بلاگ برای انتشار سریع محتوا.</li>
            </ul>
          </div>
        </div>

        {/* تماس و ثبت‌نام */}
        <div id="contact" className="space-y-4 bg-white border border-slate-200 rounded-2xl shadow-sm p-6">
          <h2 className="text-2xl font-bold text-slate-900 text-center">تماس و ثبت‌نام</h2>
          <p className="text-slate-500 text-sm text-center">فرم ساده برای شروع همکاری و دمو</p>
          <form className="grid gap-3 md:grid-cols-2">
            <input className="h-11 rounded-lg border border-slate-300 px-3 text-sm" placeholder="نام و نام خانوادگی" />
            <input className="h-11 rounded-lg border border-slate-300 px-3 text-sm" placeholder="ایمیل" />
            <input className="h-11 rounded-lg border border-slate-300 px-3 text-sm md:col-span-2" placeholder="موضوع" />
            <textarea className="rounded-lg border border-slate-300 px-3 py-2 text-sm md:col-span-2" rows={3} placeholder="پیام شما"></textarea>
            <div className="md:col-span-2 flex justify-center">
              <Button size="md" className="w-full md:w-auto">ارسال</Button>
            </div>
          </form>
          <div className="text-center text-xs text-slate-500 space-y-1">
            <p>ایمیل: info@drem.ir | تلفن: ۰۲۱-۱۲۳۴۵۶۷۸</p>
            <div className="flex items-center justify-center gap-3 text-slate-600">
              <a className="flex items-center gap-1 hover:text-slate-900 transition" href="#" aria-label="Instagram">
                <Instagram size={14} /> اینستاگرام
              </a>
              <a className="flex items-center gap-1 hover:text-slate-900 transition" href="#" aria-label="Telegram">
                <Send size={14} /> تلگرام
              </a>
              <a className="flex items-center gap-1 hover:text-slate-900 transition" href="#" aria-label="LinkedIn">
                <Linkedin size={14} /> لینکدین
              </a>
            </div>
          </div>
        </div>

        {/* فوتر */}
        <footer className="text-center text-xs text-slate-500 py-6 space-y-2">
          <div className="flex items-center justify-center gap-4 text-slate-600 text-sm">
            <a href="#" className="hover:text-slate-900 transition">درباره ما</a>
            <a href="#" className="hover:text-slate-900 transition">حریم خصوصی</a>
            <a href="#" className="hover:text-slate-900 transition">سوالات متداول</a>
          </div>
          <p>© drem.ir - دکتر امامی - تمامی حقوق محفوظ است. | آدرس: تهران - خیابان نمونه</p>
        </footer>
      </div>
    </main>
  );
}
