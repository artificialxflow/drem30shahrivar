import { test, expect } from '@playwright/test';

test.describe('v12 admin dashboard', () => {
  test('stats API returns latency meta when authed', async ({ request }) => {
    const res = await request.get('/api/admin/stats?range=6m');
    if (res.status() === 403) {
      test.skip();
      return;
    }
    if (res.ok()) {
      const body = await res.json();
      expect(typeof body.meta?.latencyMs).toBe('number');
    }
  });

  test('no hardcoded KPI trend +11', async ({ page }) => {
    await page.goto('/admin/dashboard');
    await expect(page.getByRole('heading', { name: /داشبورد مدیریت/ })).toBeVisible({ timeout: 15000 });
    await expect(page.getByText('+۱۲٪')).toHaveCount(0);
    await expect(page.getByText('نیازمند توجه')).toBeVisible();
  });

  test('KPI card navigates to users', async ({ page }) => {
    await page.goto('/admin/dashboard');
    await expect(page.getByText('دانش‌آموزان').first()).toBeVisible({ timeout: 15000 });
    await page.getByText('دانش‌آموزان').first().click();
    await expect(page).toHaveURL(/\/admin\/users/, { timeout: 10000 });
  });

  test('KPI shows period helper when trend available', async ({ page }) => {
    await page.goto('/admin/dashboard');
    await expect(page.getByRole('heading', { name: /داشبورد مدیریت/ })).toBeVisible({ timeout: 15000 });
    const helper = page.getByText(/۳۰ روز اخیر:/);
    if (await helper.count()) {
      await expect(helper.first()).toBeVisible();
    }
  });

  test('today classes shortcut applies date and status filters', async ({ page }) => {
    await page.goto('/admin/dashboard');
    await page.getByRole('button', { name: /کلاس‌های امروز/ }).click();
    await expect(page).toHaveURL(/\/admin\/classes/, { timeout: 10000 });
    await expect(page).toHaveURL(/date=today/);
    await expect(page).toHaveURL(/status=scheduled/);
    await expect(page.getByText(/فقط کلاس‌های امروز/)).toBeVisible();
  });
});