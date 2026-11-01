import { test, expect } from '@playwright/test';

test.describe('AI settings', () => {
  test('settings page loads', async ({ page }) => {
    await page.goto('/admin/settings/ai');
    await expect(page.getByRole('heading', { name: /تنظیمات هوش مصنوعی/ })).toBeVisible({
      timeout: 10000,
    });
  });
});
