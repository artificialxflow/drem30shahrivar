'use client';

import React, { useState } from 'react';
import { Card } from '@/components/UIComponents';
import { Tablet, Monitor, Wifi, Usb, CheckCircle, XCircle, ChevronRight } from 'lucide-react';

interface TabletConnectionGuideProps {
  onDismiss?: () => void;
  onStartRecording?: () => void;
}

export const TabletConnectionGuide: React.FC<TabletConnectionGuideProps> = ({
  onDismiss,
  onStartRecording,
}) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [connectionMethod, setConnectionMethod] = useState<'usb' | 'wifi' | null>(null);

  const steps = [
    {
      title: 'اتصال تبلت',
      description: 'تبلت خود را به کامپیوتر متصل کنید',
      icon: <Tablet size={48} className="text-primary" />,
    },
    {
      title: 'اشتراک صفحه',
      description: 'دکمه مانیتور را بزنید و تبلت را انتخاب کنید',
      icon: <Monitor size={48} className="text-primary" />,
    },
    {
      title: 'شروع ضبط',
      description: 'روی دکمه رکورد کلیک کنید و شروع به تدریس کنید',
      icon: <CheckCircle size={48} className="text-success" />,
    },
  ];

  const connectionMethods = [
    {
      id: 'usb' as const,
      title: 'اتصال USB',
      description: 'تبلت را با کابل USB به کامپیوتر وصل کنید',
      icon: <Usb size={32} className="text-primary" />,
      steps: [
        'کابل USB را به تبلت و کامپیوتر وصل کنید',
        'در تبلت، گزینه "File Transfer" یا "MTP" را انتخاب کنید',
        'در مرورگر، دکمه مانیتور را بزنید',
        'تبلت را از لیست انتخاب کنید',
      ],
    },
    {
      id: 'wifi' as const,
      title: 'اتصال WiFi',
      description: 'تبلت و کامپیوتر را به یک شبکه WiFi وصل کنید',
      icon: <Wifi size={32} className="text-primary" />,
      steps: [
        'مطمئن شوید تبلت و کامپیوتر به یک شبکه WiFi متصل هستند',
        'در تبلت، تنظیمات Screen Mirroring را فعال کنید',
        'در مرورگر، دکمه مانیتور را بزنید',
        'تبلت را از لیست انتخاب کنید',
      ],
    },
  ];

  if (connectionMethod === null) {
    return (
      <div dir="rtl">
        <Card className="max-w-2xl mx-auto p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-slate-900">راهنمای اتصال تبلت</h2>
          {onDismiss && (
            <button
              onClick={onDismiss}
              className="text-slate-400 hover:text-slate-600 transition-colors"
            >
              <XCircle size={24} />
            </button>
          )}
        </div>

        <p className="text-slate-600 mb-6">
          برای ضبط کلاس از روی تبلت، ابتدا باید تبلت را به کامپیوتر متصل کنید. یکی از روش‌های زیر را انتخاب کنید:
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          {connectionMethods.map((method) => (
            <button
              key={method.id}
              onClick={() => setConnectionMethod(method.id)}
              className="p-4 border-2 border-slate-200 rounded-lg hover:border-primary hover:bg-primary/5 transition-all text-right"
            >
              <div className="flex items-center gap-3 mb-2">
                {method.icon}
                <h3 className="font-bold text-slate-900">{method.title}</h3>
              </div>
              <p className="text-sm text-slate-600">{method.description}</p>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 text-sm text-slate-500">
          <span>نکته:</span>
          <span>اگر تبلت شما از Windows استفاده می‌کند، می‌توانید از &quot;Project&quot; یا &quot;Connect&quot; استفاده کنید</span>
        </div>
        </Card>
      </div>
    );
  }

  const selectedMethod = connectionMethods.find((m) => m.id === connectionMethod);

  return (
    <div dir="rtl">
      <Card className="max-w-2xl mx-auto p-6">
        <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-slate-900">راهنمای {selectedMethod?.title}</h2>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setConnectionMethod(null)}
            className="text-slate-400 hover:text-slate-600 transition-colors text-sm"
          >
            بازگشت
          </button>
          {onDismiss && (
            <button
              onClick={onDismiss}
              className="text-slate-400 hover:text-slate-600 transition-colors"
            >
              <XCircle size={24} />
            </button>
          )}
        </div>
      </div>

      <div className="space-y-4 mb-6">
        {selectedMethod?.steps.map((step, index) => (
          <div key={index} className="flex items-start gap-3 p-3 bg-slate-50 rounded-lg">
            <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary text-white flex items-center justify-center font-bold">
              {index + 1}
            </div>
            <p className="text-slate-700 flex-1">{step}</p>
          </div>
        ))}
      </div>

      <div className="flex items-center gap-4">
        <button
          onClick={() => {
            setConnectionMethod(null);
            setCurrentStep(0);
          }}
          className="px-4 py-2 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 transition-colors"
        >
          بازگشت
        </button>
        <button
          onClick={() => {
            onDismiss?.();
            onStartRecording?.();
          }}
          className="flex-1 px-4 py-2 bg-primary text-white rounded-lg hover:bg-blue-600 transition-colors font-medium"
        >
          متوجه شدم، ادامه
        </button>
      </div>
      </Card>
    </div>
  );
};

