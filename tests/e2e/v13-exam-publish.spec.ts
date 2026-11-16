import { test, expect } from '@playwright/test';

const WIZARD_PACK = /UAT-V13 ویزارد بسته|UAT-V6 زیست/;

test.describe('v13 exam draft publish UI', () => {
  test('saves draft with seeded pack when prerequisites met', async ({ page }) => {
    await page.goto('/admin/exams');
    await expect(page.getByRole('heading', { name: /مرکز آزمون/ })).toBeVisible({ timeout: 15000 });

    const title = `v13-e2e ${Date.now()}`;
    await page.getByPlaceholder(/عنوان آزمون/).fill(title);
    await page.getByRole('button', { name: /مخاطب و بسته‌ها/ }).click();
    const packOption = page.getByText(WIZARD_PACK);
    const hasPack = await packOption.first().isVisible().catch(() => false);
    if (!hasPack) {
      test.skip();
      return;
    }
    await packOption.first().click();
    await page.getByRole('button', { name: /ذخیره پیش‌نویس/ }).click();
    await expect(page.getByRole('button', { name: /پیش‌نویس‌ها/ })).toBeVisible({ timeout: 10000 });
  });
});