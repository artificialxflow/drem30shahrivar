# Smoke و گزارش go-live (v5-6)

قالب ثبت smoke برای staging/prod. جزئیات: [`todo-v5.md`](../../todo-v5.md).

## اجرای smoke محلی

```bash
npm run dev
npm run smoke:health
BASE_URL=https://drem.ir npm run smoke:health
```

## ثبت نتیجه (کپی به `report-smoke-YYYY-MM-DD.md`)

| تاریخ | محیط | `/api/health/ready` | `/api/ai/health` | `/api/webrtc/health` | یادداشت |
|-------|--------|---------------------|------------------|----------------------|---------|
| | staging | | | | |
| | prod | | | | |

**AI health نمونه:** `activeProvider`, `pgvector`, `ragEnabled`, `ragChunkCount`, `configSource`

## UAT کامل

اسکرین‌شات و فلو: [`tests/results/uat-v5/README.md`](../../tests/results/uat-v5/README.md)
