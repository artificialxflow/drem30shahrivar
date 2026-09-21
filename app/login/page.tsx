'use client';

import { useState, useEffect, useRef, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { Phone, ArrowLeft } from 'lucide-react';

function LoginPageContent() {
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState(['', '', '', '']);
  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<{ phone?: string; otp?: string; general?: string }>({});
  const [canResendOtp, setCanResendOtp] = useState(false);
  const [resendTimer, setResendTimer] = useState(0);
  const [rateLimitError, setRateLimitError] = useState<string | null>(null);
  const [timeUntilReset, setTimeUntilReset] = useState<number | undefined>(undefined);

  const searchParams = useSearchParams();
  const { sendOTP, verifyOTP, isAuthenticated } = useAuth();

  const otpInputRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (isAuthenticated && !loading) {
      const redirect = searchParams.get('redirect');
      if (redirect) {
        window.location.replace(redirect);
      } else {
        window.location.replace('/');
      }
    }
  }, [isAuthenticated, loading, searchParams]);

  useEffect(() => {
    if (resendTimer > 0) {
      const timer = setTimeout(() => {
        setResendTimer(resendTimer - 1);
      }, 1000);
      return () => clearTimeout(timer);
    } else {
      setCanResendOtp(true);
    }
  }, [resendTimer]);

  const handlePhoneSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});
    setRateLimitError(null);

    if (!phone || phone.length < 10) {
      setErrors({ phone: 'لطفاً شماره موبایل معتبر وارد کنید' });
      return;
    }

    setLoading(true);

    try {
      const result = await sendOTP(phone);

      if (result.success) {
        setStep('otp');
        setCanResendOtp(false);
        setResendTimer(120);
        setErrors({});
      } else {
        if (result.timeUntilReset) {
          setRateLimitError(result.error || 'تعداد درخواست‌های مجاز تمام شده است');
          setTimeUntilReset(result.timeUntilReset);
          const minutes = Math.ceil(result.timeUntilReset / 60);
          setErrors({ general: `لطفاً ${minutes} دقیقه دیگر تلاش کنید` });
        } else {
          setErrors({ general: result.error || 'خطا در ارسال کد تأیید' });
        }
      }
    } catch {
      setErrors({ general: 'خطا در اتصال به سرور' });
    } finally {
      setLoading(false);
    }
  };

  const handleOtpChange = (index: number, value: string) => {
    if (value.length > 1) return;

    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);

    if (value && index < 3) {
      otpInputRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      otpInputRefs.current[index - 1]?.focus();
    }
  };

  const handleVerifyOTP = async () => {
    const otpValue = otp.join('');

    if (otpValue.length !== 4) {
      setErrors({ otp: 'لطفاً کد ۴ رقمی را وارد کنید' });
      return;
    }

    setLoading(true);
    setErrors({});

    try {
      const result = await verifyOTP(phone, otpValue);

      if (result.success && result.user) {
        const redirect = searchParams.get('redirect');
        let redirectPath = redirect || '/';
        
        if (!redirect) {
          // Redirect based on role
          if (result.user.role === 'admin') {
            redirectPath = '/admin/dashboard';
          } else if (result.user.role === 'parent') {
            redirectPath = '/parent/dashboard';
          } else {
            redirectPath = '/student/dashboard';
          }
        }
        
        await new Promise(resolve => setTimeout(resolve, 300));
        
        try {
          const verifyResponse = await fetch('/api/auth/me', {
            method: 'GET',
            credentials: 'include',
          });
          
          if (!verifyResponse.ok) {
            await new Promise(resolve => setTimeout(resolve, 300));
          }
        } catch {
          // Ignore errors
        }
        
        await new Promise(resolve => setTimeout(resolve, 500));
        window.location.href = redirectPath;
      } else {
        setErrors({ otp: result.error || 'کد تأیید نامعتبر است' });
        setOtp(['', '', '', '']);
        otpInputRefs.current[0]?.focus();
      }
    } catch (error) {
      setErrors({ general: 'خطا در اتصال به سرور' });
    } finally {
      setLoading(false);
    }
  };

  const handleResendOTP = async () => {
    setErrors({});
    setRateLimitError(null);
    setLoading(true);

    try {
      const result = await sendOTP(phone);

      if (result.success) {
        setCanResendOtp(false);
        setResendTimer(120);
        setOtp(['', '', '', '']);
        otpInputRefs.current[0]?.focus();
      } else {
        if (result.timeUntilReset) {
          setRateLimitError(result.error || 'تعداد درخواست‌های مجاز تمام شده است');
          setTimeUntilReset(result.timeUntilReset);
          const minutes = Math.ceil(result.timeUntilReset / 60);
          setErrors({ general: `لطفاً ${minutes} دقیقه دیگر تلاش کنید` });
        } else {
          setErrors({ general: result.error || 'خطا در ارسال مجدد کد تأیید' });
        }
      }
    } catch {
      setErrors({ general: 'خطا در اتصال به سرور' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center p-4" dir="rtl">
      <div className="w-full max-w-md">
        <div className="bg-white rounded-2xl shadow-xl p-8 border border-slate-200">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-slate-900 mb-2">ورود به drem.ir</h1>
            <p className="text-slate-600">لطفاً شماره موبایل خود را وارد کنید</p>
          </div>

          {step === 'phone' && (
            <form onSubmit={handlePhoneSubmit} className="space-y-6">
              {errors.general && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-red-700 text-sm">
                  {errors.general}
                </div>
              )}

              {rateLimitError && timeUntilReset && (
                <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-amber-700 text-sm">
                  {rateLimitError}
                  <br />
                  <span className="text-xs">زمان باقی‌مانده: {Math.ceil(timeUntilReset / 60)} دقیقه</span>
                </div>
              )}

              <div>
                <label htmlFor="phone" className="block text-sm font-medium text-slate-700 mb-2">
                  شماره موبایل
                </label>
                <div className="relative">
                  <Phone className="absolute right-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
                  <input
                    id="phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="09123456789"
                    className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-slate-300 rounded-lg text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                    disabled={loading}
                  />
                </div>
                {errors.phone && (
                  <p className="mt-1 text-sm text-red-600">{errors.phone}</p>
                )}
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-primary hover:bg-[#1d4ed8] text-white font-semibold py-3 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'در حال ارسال...' : 'ارسال کد تأیید'}
              </button>
            </form>
          )}

          {step === 'otp' && (
            <div className="space-y-6">
              {errors.general && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-red-700 text-sm">
                  {errors.general}
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-4 text-center">
                  کد تأیید ارسال شده به {phone} را وارد کنید
                </label>
                <div className="flex gap-3 justify-center" dir="ltr">
                  {otp.map((digit, index) => (
                    <input
                      key={index}
                      ref={(el) => { otpInputRefs.current[index] = el; }}
                      type="text"
                      inputMode="numeric"
                      maxLength={1}
                      value={digit}
                      onChange={(e) => handleOtpChange(index, e.target.value)}
                      onKeyDown={(e) => handleOtpKeyDown(index, e)}
                      dir="ltr"
                      className="w-14 h-14 text-center text-2xl font-bold bg-slate-50 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                      disabled={loading}
                    />
                  ))}
                </div>
                {errors.otp && (
                  <p className="mt-2 text-sm text-red-600 text-center">{errors.otp}</p>
                )}
              </div>

              <button
                onClick={handleVerifyOTP}
                disabled={loading || otp.join('').length !== 4}
                className="w-full bg-primary hover:bg-[#1d4ed8] text-white font-semibold py-3 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'در حال تأیید...' : 'تأیید و ورود'}
              </button>

              <div className="flex items-center justify-between text-sm">
                <button
                  onClick={() => {
                    setStep('phone');
                    setOtp(['', '', '', '']);
                    setErrors({});
                  }}
                  className="text-slate-600 hover:text-slate-900 flex items-center gap-2"
                >
                  <ArrowLeft className="w-4 h-4" />
                  تغییر شماره موبایل
                </button>

                {canResendOtp ? (
                  <button
                    onClick={handleResendOTP}
                    disabled={loading}
                    className="text-primary hover:text-[#1d4ed8] disabled:opacity-50"
                  >
                    ارسال مجدد کد
                  </button>
                ) : (
                  <span className="text-slate-500">
                    ارسال مجدد در {Math.floor(resendTimer / 60)}:{(resendTimer % 60).toString().padStart(2, '0')}
                  </span>
                )}
              </div>
            </div>
          )}
        </div>

        <p className="text-center text-slate-500 text-sm mt-6">
          با ورود به سایت، شما{' '}
          <a href="#" className="text-primary hover:text-[#1d4ed8]">
            شرایط استفاده
          </a>{' '}
          و{' '}
          <a href="#" className="text-primary hover:text-[#1d4ed8]">
            حریم خصوصی
          </a>{' '}
          را می‌پذیرید.
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-slate-700">در حال بارگذاری...</p>
        </div>
      </div>
    }>
      <LoginPageContent />
    </Suspense>
  );
}

