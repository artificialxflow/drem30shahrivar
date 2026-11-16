import { test, expect } from '@playwright/test';

const PAGES = ['/admin/dashboard', '/admin/progress', '/admin/schedule', '/admin/classes', '/admin/exams'];

test.describe('v12 mobile 390px (D8)', () => {
  for (const path of PAGES) {
    test(`no horizontal overflow on ${path}`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(path);
      await page.waitForLoadState('networkidle').catch(() => undefined);
      const overflow = await page.evaluate(() => {
        const doc = document.documentElement;
        return doc.scrollWidth > doc.clientWidth + 2;
      });
      expect(overflow).toBe(false);
    });
  }
});