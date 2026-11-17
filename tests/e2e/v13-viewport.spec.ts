import { test, expect } from '@playwright/test';

const PAGES = ['/admin/dashboard', '/admin/classes', '/admin/exams', '/admin/users'];

const VIEWPORTS = [
  { label: '768', width: 768, height: 1024 },
  { label: '1440', width: 1440, height: 900 },
] as const;

test.describe('v13 viewport regression (D8 extended)', () => {
  for (const vp of VIEWPORTS) {
    for (const path of PAGES) {
      test(`no horizontal overflow ${vp.label}px on ${path}`, async ({ page }) => {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await page.goto(path);
        await page.waitForLoadState('networkidle').catch(() => undefined);
        const overflow = await page.evaluate(() => {
          const doc = document.documentElement;
          return doc.scrollWidth > doc.clientWidth + 2;
        });
        expect(overflow).toBe(false);
      });
    }
  }
});