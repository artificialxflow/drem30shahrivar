import { test, expect } from '@playwright/test';

test.describe('v12 exam wizard UI', () => {
  test('shows readiness banner and wizard steps', async ({ page }) => {
    await page.goto('/admin/exams');
    await expect(page.getByRole('heading', { name: /مرکز آزمون/ })).toBeVisible({ timeout: 15000 });
    await expect(page.getByText('پیش‌نیاز ساخت آزمون')).toBeVisible();
    await expect(page.getByRole('button', { name: /محتوا و عنوان/ })).toBeVisible();
    await expect(page.getByRole('button', { name: /ذخیره پیش‌نویس/ })).toBeVisible();
  });

  test('drafts tab and ?tab=ongoing from URL', async ({ page }) => {
    await page.goto('/admin/exams?tab=ongoing');
    await expect(page.getByRole('button', { name: /در حال برگزاری/ })).toBeVisible();
    await expect(page.getByRole('button', { name: /پیش‌نویس‌ها/ })).toBeVisible();
  });
});