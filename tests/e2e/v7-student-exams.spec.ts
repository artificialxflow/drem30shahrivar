import { test, expect } from '@playwright/test';

test('v7 student exams grid loads', async ({ page }) => {
  await page.goto('/student/exams', { waitUntil: 'domcontentloaded' });
  await expect(page).toHaveURL(/\/student\/exams/);
  await expect(page.getByRole('heading', { name: /آزمون/i }).first()).toBeVisible({ timeout: 15000 });
});
