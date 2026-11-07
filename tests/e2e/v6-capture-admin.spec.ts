import { test } from '@playwright/test';
import * as path from 'path';

const outDir = path.join(__dirname, '../results/uat-v6');

const shots = [
  { file: 'ui-packs.png', url: '/admin/packs' },
  { file: 'ui-exams.png', url: '/admin/exams' },
  { file: 'ui-schedules.png', url: '/admin/schedules' },
  { file: 'ui-attendance.png', url: '/admin/attendance' },
];

for (const { file, url } of shots) {
  test(`capture ${file}`, async ({ page }) => {
    await page.goto(url, { waitUntil: 'networkidle' });
    await page.waitForTimeout(1500);
    await page.screenshot({ path: path.join(outDir, file), fullPage: true });
  });
}
