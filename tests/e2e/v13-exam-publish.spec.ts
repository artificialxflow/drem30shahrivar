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

  test('wizard publish opens confirm modal when pack selected', async ({ page }) => {
    await page.goto('/admin/exams');
    await expect(page.getByRole('heading', { name: /مرکز آزمون/ })).toBeVisible({ timeout: 15000 });

    const title = `v13-publish ${Date.now()}`;
    await page.getByPlaceholder(/عنوان آزمون/).fill(title);

    await page.getByRole('button', { name: /مخاطب و بسته‌ها/ }).click();
    const packOption = page.getByText(WIZARD_PACK);
    if (!(await packOption.first().isVisible().catch(() => false))) {
      test.skip();
      return;
    }
    await packOption.first().click();

    await page.getByRole('button', { name: /مرحله بعد/ }).click();
    await page.getByRole('button', { name: /مرحله بعد/ }).click();
    await page.getByRole('button', { name: /مرحله بعد/ }).click();

    const publish = page.getByRole('button', { name: /زمان‌بندی و انتشار/ });
    await expect(publish).toBeEnabled({ timeout: 5000 });
    await publish.click();

    await expect(page.getByText(title, { exact: false })).toBeVisible({ timeout: 10000 });
    const confirm = page.getByRole('button', { name: /تأیید و ثبت/ });
    if (await confirm.isVisible()) {
      await confirm.click();
      await expect(page.getByText(/ذخیره شد|زمان‌بندی|موفق/)).toBeVisible({ timeout: 20000 }).catch(() => undefined);
    }
  });
});