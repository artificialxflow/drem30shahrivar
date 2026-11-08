import { test } from '@playwright/test';
import * as path from 'path';

const outDir = path.join(__dirname, '../results/uat-v7');

const shots = [
  { file: 'ui-packs-math-tab.png', url: '/admin/packs', action: async (page: import('@playwright/test').Page) => {
    await page.getByRole('button', { name: 'ریاضی' }).click();
    await page.waitForTimeout(800);
  }},
  { file: 'ui-exams.png', url: '/admin/exams' },
  { file: 'ui-settings-ai.png', url: '/admin/settings/ai' },
  { file: 'ui-schedules.png', url: '/admin/schedules' },
  { file: 'ui-accounting.png', url: '/admin/accounting' },
];

for (const { file, url, action } of shots) {
  test(`capture v7 ${file}`, async ({ page }) => {
    await page.goto(url, { waitUntil: 'networkidle' });
    if (action) await action(page);
    await page.waitForTimeout(1200);
    await page.screenshot({ path: path.join(outDir, file), fullPage: true });
  });
}
