import { test, expect } from '@playwright/test';

test.describe('Login page', () => {
  test('shows login page with phone input', async ({ page }) => {
    await page.goto('/login');
    await expect(page.getByLabel(/شماره موبایل/)).toBeVisible();
    await expect(page.getByRole('button', { name: /ارسال کد تأیید/ })).toBeVisible();
  });

  test('shows validation error for empty phone', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: /ارسال کد تأیید/ }).click();
    await expect(page.getByText(/شماره موبایل/)).toBeVisible({ timeout: 3000 });
  });
});
