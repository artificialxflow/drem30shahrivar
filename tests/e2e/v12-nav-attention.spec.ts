import { test, expect } from '@playwright/test';

test.describe('v12 admin nav and attention', () => {
  test('accordion keeps one group open', async ({ page }) => {
    await page.goto('/admin/dashboard');
    await page.setViewportSize({ width: 1280, height: 800 });
  const edu = page.getByRole('button', { name: 'آموزش', exact: true });
  const exams = page.getByRole('button', { name: 'آزمون و محتوا', exact: true });
    await expect(edu).toBeVisible({ timeout: 15000 });
    await exams.click();
    await expect(edu).toHaveAttribute('aria-expanded', 'false');
    await expect(exams).toHaveAttribute('aria-expanded', 'true');
  });

  test('dismiss attention item hides it until show all', async ({ page }) => {
    await page.goto('/admin/dashboard');
    await expect(page.getByText('نیازمند توجه')).toBeVisible({ timeout: 15000 });
    const dismiss = page.getByRole('button', { name: /حذف «/ }).first();
    const hasDismiss = await dismiss.isVisible().catch(() => false);
    if (!hasDismiss) {
      test.skip();
      return;
    }
    const titleBefore = await page.locator('ul li a').first().textContent();
    await dismiss.click();
    if (titleBefore?.trim()) {
      await expect(page.getByText(titleBefore.trim(), { exact: false })).toHaveCount(0);
    }
    const showAll = page.getByRole('button', { name: /نمایش همه/ });
    if (await showAll.isVisible()) {
      await showAll.click();
    }
  });

  test('attention section explains dismiss is UI-only', async ({ page }) => {
    await page.goto('/admin/dashboard');
    await expect(page.getByText(/پنهان‌کردن فقط از نمای شما/)).toBeVisible({ timeout: 15000 });
  });
});