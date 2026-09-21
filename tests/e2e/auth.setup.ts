import { chromium, FullConfig } from '@playwright/test';
import * as path from 'path';
import * as fs from 'fs';

const bypassPhone = process.env.BYPASS_PHONE || process.env.TEST_BYPASS_PHONE || '09126723365';
const masterOtp = process.env.MASTER_OTP_CODE || process.env.TEST_MASTER_OTP || '0000';
const baseURL = process.env.BASE_URL || 'http://localhost:3000';

async function globalSetup(config: FullConfig) {
  const authDir = path.join(__dirname, '.auth');
  fs.mkdirSync(authDir, { recursive: true });

  const browser = await chromium.launch();
  const context = await browser.newContext({ baseURL, locale: 'fa-IR' });
  const page = await context.newPage();

  try {
    await page.goto('/login');

    await page.getByLabel(/شماره موبایل/).fill(bypassPhone);
    await page.getByRole('button', { name: /ارسال کد تأیید/ }).click();
    await page.waitForTimeout(2000);

    const otpInputs = await page.locator('input[inputmode="numeric"]').all();
    for (let i = 0; i < 4 && i < otpInputs.length; i++) {
      await otpInputs[i].fill(masterOtp[i] || masterOtp[0]);
    }

    await page.getByRole('button', { name: /تأیید و ورود/ }).click();
    await page.waitForURL(/\/(admin|student|parent)\/dashboard/, { timeout: 10000 });

    const storageState = await context.storageState();
    const statePath = path.join(authDir, 'admin.json');
    fs.writeFileSync(statePath, JSON.stringify(storageState, null, 2));

    const parentPath = path.join(authDir, 'parent.json');
    const studentPath = path.join(authDir, 'student.json');
    fs.copyFileSync(statePath, parentPath);
    fs.copyFileSync(statePath, studentPath);
  } finally {
    await browser.close();
  }
}

export default globalSetup;
