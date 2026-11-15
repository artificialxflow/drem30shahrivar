import { test, expect } from '@playwright/test';

test.describe('v11 API guards', () => {
  test('POST /api/admin/exams بدون بسته → 400', async ({ request }) => {
    const start = new Date(Date.now() + 3_600_000).toISOString();
    const end = new Date(Date.now() + 7_200_000).toISOString();
    const res = await request.post('/api/admin/exams', {
      data: {
        title: 'v11-invalid-empty-packs',
        audience: 'تجربی',
        startAt: start,
        endAt: end,
        packs: [],
      },
    });
    expect(res.status()).toBe(400);
    const body = await res.json();
    expect(body.error).toBeTruthy();
  });

  test('GET /api/admin/packs/duplicates با auth ادمین → 200', async ({ request }) => {
    const res = await request.get('/api/admin/packs/duplicates');
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(Array.isArray(body.groups)).toBe(true);
  });
});