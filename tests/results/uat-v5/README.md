# UAT v5 — خروجی اسکرین‌شات و گزارش

پوشهٔ پیش‌فرض برای QA دستی / Copilot ([`COPILOT-UAT-FULL.md`](../COPILOT-UAT-FULL.md)).

## نام‌گذاری فایل

`{step-id}-{slug}.png` — مثال: `E10-student-submit.png`, `A1-ai-settings.png`

## قالب گزارش (`report-YYYY-MM-DD.md`)

```markdown
# UAT Report — drem — [date] — [BASE_URL]

## Summary
- Passed: X / Total: Y
- Environment: staging | prod | local
- Blockers: ...

## Results
| Step | URL | Pass | Screenshot | Notes |

## API smoke
| Endpoint | Status | Notes |

## Redaction
- No API keys, full phone numbers, or user table screenshots in shared reports.

## Improvement ideas
1. ...
```

## حریم خصوصی

- crop یا حذف شماره موبایل و نام افراد  
- بدون اسکرین `/admin/settings/ai` با کلید کامل  
- prod: crawl-only برای تنظیمات حساس  
