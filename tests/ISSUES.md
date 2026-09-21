# لیست مشکلات و خطاهای تست استاتیک

منبع: خروجی `npm run test:static` (ESLint + TypeScript + Build)  
تعداد کل: ۱۸۴ مورد (۱۳۰ خطا، ۵۴ هشدار)

---

## دسته‌بندی بر اساس نوع خطا

### ۱. `@typescript-eslint/no-explicit-any` (استفاده از `any`)

استفاده از `any` در TypeScript ممنوع است. باید نوع مناسب تعیین شود.

| فایل | خط |
|------|-----|
| app/admin/classes/[classId]/page.tsx | 36, 72 |
| app/admin/classes/[classId]/recordings/page.tsx | 30, 71, 93 |
| app/admin/classes/new/page.tsx | 104 |
| app/admin/exams/page.tsx | 364, 365, 366 |
| app/admin/packs/page.tsx | 84 |
| app/admin/progress/page.tsx | 60, 69, 85, 91, 101 |
| app/api/admin/classes/[id]/recordings/[recordingId]/download/route.ts | 77 |
| app/api/admin/classes/[id]/recordings/[recordingId]/route.ts | 43, 58 |
| app/api/admin/classes/[id]/recordings/upload-chunk/route.ts | 85 |
| app/api/admin/classes/[id]/recordings/upload-finalize/route.ts | 141 |
| app/api/admin/classes/[id]/recordings/upload/route.ts | 127 |
| app/api/admin/classes/[id]/route.ts | 104, 153, 192 |
| app/api/admin/classes/route.ts | 20, 165 |
| app/api/admin/users/route.ts | 23 |
| app/api/ai/analyze/route.ts | 83, 90 |
| app/api/auth/logout/route.ts | 20 |
| app/api/auth/me/route.ts | 44 |
| app/api/auth/send-otp/route.ts | 85 |
| app/api/auth/verify-otp/route.ts | 88, 99 |
| app/api/webrtc/test-server/route.ts | 11 |
| app/student/progress/page.tsx | 59 |
| components/charts/ProgressDonutChart.tsx | 45 |
| components/charts/SubjectRadarChart.tsx | 33 |
| components/video/LocalRecorder.tsx | 225, 503-507, 777-779, 784, 811, 816, 820-821, 831, 837, 849-850, 897, 902, 906-907, 917, 923, 935-936, 1001-1002, 1039-1040, 1097-1098, 1122, 1127, 1131-1132, 1142, 1148, 1160-1161, 1191, 1240, 1366, 1579, 1922-1923, 1948, 2023-2024, 2026, 2156-2157 |
| components/video/VideoRoom.tsx | 237 |
| lib/tabanSms.ts | 66 |
| lib/upload/chunkedUpload.ts | 127, 224 |
| lib/webrtc/server-state.ts | 11, 27-28, 33, 36-37, 42, 45, 56 |

---

### ۲. خطاهای React (react-hooks)

#### ۲.۱ دسترسی به ref در render (react-hooks/refs)
**فایل:** components/video/VideoRoom.tsx  
- خط 170: `webrtcClientRef.current?.isScreenSharingActive()` داخل render
- خط 506, 508: `webrtcClientRef.current?.getScreenStreamValue()` داخل render

**راه‌حل:** استفاده از state به‌جای ref برای مقادیری که در render نیاز است، یا خواندن ref در useEffect و ذخیره در state.

#### ۲.۲ ایجاد کامپوننت در حین render (react-hooks/static-components)
**فایل‌ها:**
- components/charts/ProgressDonutChart.tsx (خط 45, 79): `CustomTooltip` داخل کامپوننت تعریف شده
- components/charts/SubjectRadarChart.tsx (خط 33, 84): همین مشکل

**راه‌حل:** تعریف `CustomTooltip` بیرون از کامپوننت اصلی.

#### ۲.۳ دسترسی به متغیر قبل از تعریف (react-hooks/immutability)
**فایل:** app/student/exams/page.tsx (خط 43, 59)  
`handleSubmit` در useEffect فراخوانی شده قبل از تعریف.

**راه‌حل:** انتقال تعریف `handleSubmit` قبل از useEffect یا استفاده از useCallback.

#### ۲.۴ setState همزمان در effect (react-hooks/set-state-in-effect)
**فایل:** components/video/DemoClassRoom.tsx (خط 29)  
`setCurrentTime(getCurrentTime())` مستقیماً در ابتدای useEffect فراخوانی شده.

**راه‌حل:** استفاده از timer یا state اولیه مناسب.

#### ۲.۵ وابستگی‌های useEffect/useCallback (react-hooks/exhaustive-deps)
- app/admin/classes/[classId]/recordings/page.tsx: خط 37
- app/admin/classes/page.tsx: خط 46, 80
- app/admin/users/page.tsx: خط 30
- app/parent/dashboard/page.tsx: خط 57
- app/student/exams/page.tsx: خط 45
- components/video/LocalRecorder.tsx: خط 252, 2048
- components/video/VideoRoom.tsx: خط 247
- components/video/CameraView.tsx: خط 26
- components/video/ScreenShareView.tsx: خط 24

---

### ۳. `@typescript-eslint/no-unused-vars`

متغیرها/ایمپورت‌های استفاده‌نشده:

| فایل | مورد |
|------|------|
| app/admin/exams/page.tsx | Unlock, Filter, setExams |
| app/admin/progress/page.tsx | TrendingUp |
| app/admin/users/page.tsx | Search, err, roleLabels, roleColors |
| app/api/auth/logout/route.ts | request |
| app/api/upload/.../route.ts | join |
| app/login/page.tsx | error |
| app/parent/dashboard/page.tsx | err, error, selectedChild |
| app/student/exams/page.tsx | Input, Timer |
| app/student/progress/page.tsx | Tabs, Calendar |
| components/charts/LearningRoadmap.tsx | Filter |
| components/charts/ProgressDonutChart.tsx | Legend |
| components/layouts/AdminLayout.tsx | Button |
| components/layouts/ParentLayout.tsx | LayoutDashboard |
| components/layouts/StudentLayout.tsx | User, Button |
| components/video/LocalRecorder.tsx | ChunkedUploader, response, e |
| components/video/TabletConnectionGuide.tsx | ChevronRight, currentStep, steps |
| components/video/VideoRoom.tsx | setConnectionQuality |
| lib/webrtc/client.ts | err, audioErr, videoErr |
| tests/e2e/auth.setup.ts | config |

---

### ۴. `@typescript-eslint/no-require-imports`

استفاده از `require()` به‌جای `import`:

| فایل |
|------|
| scripts/ensure-dirs.js (خط 6, 7) |
| server.js (خط 3, 4) |
| tests/scripts/check-static.js (خط 6, 7) |
| tests/scripts/run-all.js (خط 5, 6) |

**راه‌حل:** تبدیل به ESM با `import` یا اضافه کردن استثناء eslint برای فایل‌های CommonJS.

---

### ۵. `prefer-const`

استفاده از `let` در حالی که متغیر دوباره assign نمی‌شود:

| فایل | خط |
|------|-----|
| lib/store/classes.ts | 50 |
| lib/store/progress.ts | 4 |

---

### ۶. سایر خطاها

| نوع | فایل | توضیح |
|-----|------|-------|
| react/no-unescaped-entities | components/video/TabletConnectionGuide.tsx:102 | استفاده از `"` بدون escape |
| Unused eslint-disable | app/admin/schedule/page.tsx:1 | directive غیرضروری |
| Unused eslint-disable | lib/webrtc/server-state.ts:8 | |
| Unused eslint-disable | scripts/ensure-dirs.js:4 | |
| @next/next/no-page-custom-font | app/layout.tsx:18 | فونت سفارشی |
| @next/next/no-img-element | AdminLayout, StudentLayout, SessionPhotoUpload | استفاده از img به‌جای Image |
| import/no-anonymous-default-export | postcss.config.mjs:1 | export پیش‌فرض anonymous |

---

## اولویت رفع

1. **اولویت بالا (خطاهای blocking):**
   - app/student/exams/page.tsx: handleSubmit قبل از تعریف
   - components/video/VideoRoom.tsx: ref در render
   - components/charts/ProgressDonutChart.tsx و SubjectRadarChart.tsx: کامپوننت در render
   - components/video/DemoClassRoom.tsx: setState در effect
   - components/video/TabletConnectionGuide.tsx: کاراکترهای unescaped

2. **اولویت متوسط:**
   - جایگزینی `any` با نوع مشخص
   - حذف متغیرهای استفاده‌نشده
   - prefer-const

3. **اولویت پایین:**
   - no-require-imports در scripts و server.js (می‌توان با eslint-disable برای فایل‌های .js استثناء داد)
   - هشدارهای next/image و فونت
