import { test, expect } from '@playwright/test';

test.describe('Exam center', () => {
  test('admin exams page', async ({ page }) => {
    await page.goto('/admin/exams');
    await expect(page.getByText(/مرکز آزمون|آزمون/)).toBeVisible({ timeout: 10000 });
  });

  test('student exams page', async ({ page }) => {
    await page.goto('/student/exams');
    await expect(page.getByRole('heading', { name: /آزمون‌های من/ })).toBeVisible({
      timeout: 10000,
    });
  });
});
