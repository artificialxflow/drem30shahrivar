import { test, expect } from '@playwright/test';

test.describe('Student dashboard', () => {
  test('shows student dashboard', async ({ page }) => {
    await page.goto('/student/dashboard');
    await expect(page.getByText(/داشبورد|پیشرفت|دانش‌آموز/)).toBeVisible({ timeout: 10000 });
  });

  test('Progress button navigates to progress page', async ({ page }) => {
    await page.goto('/student/dashboard');
    const progressBtn = page.getByRole('button', { name: /پیشرفت|مشاهده پیشرفت/ });
    await expect(progressBtn).toBeVisible({ timeout: 10000 });
    await progressBtn.click();
    await expect(page).toHaveURL(/\/student\/progress/);
  });

  test('Progress page shows tabs', async ({ page }) => {
    await page.goto('/student/progress');
    await expect(page.getByText(/نمودار کلی|تحلیل دروس|نقشه راه/)).toBeVisible({ timeout: 10000 });
  });
});
