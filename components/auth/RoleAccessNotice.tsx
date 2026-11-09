'use client';

import { useEffect, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Card, Button } from '@/components/UIComponents';
import { ShieldAlert, X } from 'lucide-react';

/** بعد از ریدایرکت middleware (?access=admin_denied) — بدون fetch/403 اضافه */
export function RoleAccessNotice() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (searchParams.get('access') === 'admin_denied') {
      setVisible(true);
    }
  }, [searchParams]);

  const dismiss = () => {
    setVisible(false);
    const params = new URLSearchParams(searchParams.toString());
    params.delete('access');
    const q = params.toString();
    router.replace(q ? `${pathname}?${q}` : pathname, { scroll: false });
  };

  if (!visible) return null;

  return (
    <Card className="border-amber-200 bg-amber-50/90 mb-6">
      <div className="flex items-start gap-3">
        <ShieldAlert className="text-amber-700 shrink-0 mt-0.5" size={20} />
        <div className="flex-1 text-sm text-amber-950">
          <p className="font-medium">دسترسی به پنل ادمین برای نقش شما مجاز نیست.</p>
          <p className="text-amber-900/90 mt-1">مسیر درخواستی به داشبورد نقش خودتان برگردانده شد؛ نیازی به تست API با خطای ۴۰۳ نیست.</p>
        </div>
        <Button variant="outline" size="sm" onClick={dismiss} aria-label="بستن">
          <X size={16} />
        </Button>
      </div>
    </Card>
  );
}
