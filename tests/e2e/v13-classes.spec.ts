import { test, expect } from '@playwright/test';

test.describe('v13 classes lifecycle', () => {
  test('classes list shows heading and status filter', async ({ page }) => {
    await page.goto('/admin/classes');
    await expect(page.getByRole('heading', { name: /کلاس‌های آنلاین/ })).toBeVisible({ timeout: 15000 });
    await expect(page.getByRole('combobox').first()).toBeVisible();
  });

  test('today filter from URL shows banner', async ({ page }) => {
    await page.goto('/admin/classes?date=today&status=scheduled');
    await expect(page.getByText(/فقط کلاس‌های امروز/)).toBeVisible({ timeout: 15000 });
  });
});