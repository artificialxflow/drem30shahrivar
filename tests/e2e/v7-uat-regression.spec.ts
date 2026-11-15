import { test, expect } from '@playwright/test';

/** بازتولید UAT-01..04,06 پس از fixهای v7-1 (نیاز auth ادمین). */
test.describe('v7 UAT regression', () => {
  test('UAT-02: /admin/exams بدون خطای صفحه (hydration)', async ({ page }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (e) => pageErrors.push(e.message));
    await page.goto('/admin/exams', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(2500);
    const hydration = pageErrors.filter((m) => m.includes('418') || /hydrat/i.test(m));
    expect(hydration, hydration.join('\n')).toEqual([]);
  });

  test('UAT-03: breadcrumb settings/ai بدون لینک /admin/settings', async ({ page }) => {
    await page.goto('/admin/settings/ai', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('link', { name: 'تنظیمات AI' })).toBeVisible({ timeout: 15000 });
    await expect(page.locator('a[href="/admin/settings"]')).toHaveCount(0);
  });

  test('UAT-07: چیپ ساعت — دقیقه روی :۰۰', async ({ page }) => {
    await page.goto('/admin/exams', { waitUntil: 'domcontentloaded' });
    await expect(page.getByText(/دقیقه روی :۰۰ تنظیم/)).toBeVisible({ timeout: 15000 });
  });

  test('UAT-04: تنظیمات AI کلید خام در DOM نیست', async ({ page }) => {
    await page.goto('/admin/settings/ai', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(2000);
    const body = await page.locator('body').innerText();
    expect(body).not.toMatch(/sk-[a-zA-Z0-9]{20,}/);
    expect(body).not.toMatch(/AIza[a-zA-Z0-9_-]{20,}/);
  });

  test('UAT-01: تب ریاضی — جدول خالی یا فقط رشته ریاضی', async ({ page }) => {
    await page.goto('/admin/packs', { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: 'تجربی' }).click();
    await page.waitForTimeout(800);
    const mathInExp = page.getByText(/دهم\s*ریاضی|ریاضی\s*دهم/);
    await expect(mathInExp).toHaveCount(0);
    await page.getByRole('button', { name: 'ریاضی' }).click();
    await page.waitForTimeout(1500);
    const emptyMsg = page.getByText(/برای رشته «ریاضی» بسته‌ای/);
    const tableRows = page.locator('table tbody tr');
    const emptyVisible = await emptyMsg.isVisible().catch(() => false);
    const rowCount = await tableRows.count();
    if (emptyVisible) {
      expect(rowCount).toBe(0);
    } else if (rowCount > 0) {
      expect(emptyMsg).not.toBeVisible();
    }
  });
});
