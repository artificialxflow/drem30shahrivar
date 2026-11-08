import { test, expect } from '@playwright/test';

test('v7 parent dashboard loads', async ({ page }) => {
  await page.goto('/parent/dashboard', { waitUntil: 'domcontentloaded' });
  await expect(page).toHaveURL(/\/parent\/dashboard/);
  await expect(page.locator('main, [role="main"]').first()).toBeVisible({ timeout: 15000 });
});
