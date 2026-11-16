import { test, expect } from '@playwright/test';

test.describe('v12 admin dashboard', () => {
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
});