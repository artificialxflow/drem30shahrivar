import { test, expect } from '@playwright/test';

test.describe('v13 exam live monitor', () => {
  test('monitoring page shows live progress section', async ({ page }) => {
    await page.goto('/admin/monitoring');
    await expect(page.getByRole('heading', { name: /مانیتورینگ آزمون/ })).toBeVisible({ timeout: 15000 });
    await expect(page.getByText('پیشرفت زنده')).toBeVisible({ timeout: 10000 });
  });
});