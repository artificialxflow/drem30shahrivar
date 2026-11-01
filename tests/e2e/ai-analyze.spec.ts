import { test, expect } from '@playwright/test';

test.describe('Admin AI copilot', () => {
  test('copilot page loads', async ({ page }) => {
    await page.goto('/admin/ai');
    await expect(page.getByRole('heading', { name: /مشاور هوشمند/ })).toBeVisible({
      timeout: 10000,
    });
  });
});
