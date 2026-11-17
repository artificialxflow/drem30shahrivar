# UAT چک‌لیست v13 — پس از پیاده‌سازی follow-up

مرجع: [`todo-v13.md`](../../todo-v13.md) · ممیزی: [`../ux-audit-v12-followup-2026-11-16/UX-AUDIT-FOLLOWUP.md`](../ux-audit-v12-followup-2026-11-16/UX-AUDIT-FOLLOWUP.md)

| # | معیار | کد | OPS |
|---|--------|-----|-----|
| 1 | KPI با پایه مقایسه | ✅ | — |
| 2 | attention deep link | ✅ | — |
| 3 | dismiss + نمایش همه | ✅ | — |
| 4 | کلاس cancel + DELETE محافظت‌شده | ✅ | — |
| 5 | ویزارد آزمون + قفل پس از شروع | ✅ | — |
| 6 | تغییر نقش با تأیید | ✅ | غیرفعال‌سازی `isActive` |
| 7 | E2E v12/v13 سبز | ☐ | `npm run test:e2e:v12-v13` محلی پس از seed |
| 8 | deploy + sign-off prod | — | ☐ migrate ✓ · smoke pod ✓ |