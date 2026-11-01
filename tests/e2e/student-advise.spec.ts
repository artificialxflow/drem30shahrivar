import { test, expect } from '@playwright/test';

test.describe('Student advise', () => {
  test('advise widget on dashboard', async ({ page }) => {
    await page.goto('/student/dashboard');
    await expect(page.getByText(/مشاور هوشمند/)).toBeVisible({ timeout: 10000 });
  });
});
