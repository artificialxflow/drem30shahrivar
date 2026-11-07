import { test } from '@playwright/test';
import * as path from 'path';

const outDir = path.join(__dirname, '../results/uat-v6');

test('capture ui-student-exam.png', async ({ page }) => {
  await page.goto('/student/exams', { waitUntil: 'networkidle' });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: path.join(outDir, 'ui-student-exam.png'), fullPage: true });
});
