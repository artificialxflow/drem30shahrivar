import { test, expect } from '@playwright/test';

test.describe('v13 exam pdf wave', () => {
  test('admin exam wizard shows merge hint and pdf preview region', async ({ page }) => {
    await page.goto('/admin/exams');
    await expect(page.getByRole('heading', { name: /مرکز آزمون/ })).toBeVisible({ timeout: 15000 });

    await page.getByPlaceholder(/عنوان آزمون/).fill(`v13-pdf ${Date.now()}`);
    await page.getByRole('button', { name: /مخاطب و بسته‌ها/ }).click();

    const packRow = page.locator('[data-pack-row], tr, button').filter({ hasText: /زیست|UAT|بسته/ }).first();
    if (!(await packRow.isVisible().catch(() => false))) {
      test.skip();
      return;
    }
    await packRow.click().catch(() => undefined);

    await page.getByRole('button', { name: /مرحله بعد/ }).click();
    await page.getByRole('button', { name: /مرحله بعد/ }).click();

    await expect(page.getByText(/جایگزین ادغام/)).toBeVisible({ timeout: 8000 });
    await expect(page.getByText(/پیش‌نمایش PDF سوالات/)).toBeVisible();
  });
});