import { test, expect } from '@playwright/test';

test.describe('v6 packs and exams', () => {
  test('admin packs page loads grouped UI', async ({ page }) => {
    await page.goto('/admin/packs');
    await expect(page.getByRole('heading', { name: /بانک سؤال|بسته.*سوال/i })).toBeVisible({ timeout: 15000 });
    await expect(page.getByText(/تجربی|ریاضی|انسانی/).first()).toBeVisible();
  });

  test('admin exams create tab has picker components', async ({ page }) => {
    await page.goto('/admin/exams');
    await expect(page.getByText('انتخاب دانش‌آموزان')).toBeVisible({ timeout: 15000 });
    await expect(page.getByText('انتخاب بسته سوال')).toBeVisible();
    await expect(page.getByPlaceholder('جستجوی دانش‌آموز')).toBeVisible();
    await expect(page.getByPlaceholder('جستجوی بسته سوال')).toBeVisible();
  });
});
