import { chromium, FullConfig } from '@playwright/test';
import * as path from 'path';
import * as fs from 'fs';

const masterOtp = process.env.MASTER_OTP_CODE || process.env.TEST_MASTER_OTP || '0000';
const baseURL = process.env.BASE_URL || 'http://localhost:3000';

const adminPhone =
  process.env.TEST_ADMIN_PHONE || process.env.BYPASS_PHONE || '09126723365';
const studentPhone = process.env.TEST_STUDENT_PHONE || adminPhone;
const parentPhone = process.env.TEST_PARENT_PHONE || adminPhone;

async function loginAs(page: import('@playwright/test').Page, phone: string) {
  await page.goto('/login');
  await page.getByLabel(/شماره موبایل/).fill(phone);
  await page.getByRole('button', { name: /ارسال کد تأیید/ }).click();
  await page.waitForTimeout(1500);
  const otpInputs = await page.locator('input[inputmode="numeric"]').all();
  for (let i = 0; i < 4 && i < otpInputs.length; i++) {
    await otpInputs[i].fill(masterOtp[i] || masterOtp[0]);
  }
  await page.getByRole('button', { name: /تأیید و ورود/ }).click();
  await page.waitForURL(/\/(admin|student|parent)\/dashboard/, { timeout: 15000 });
}

async function globalSetup(_config: FullConfig) {
  const authDir = path.join(__dirname, '.auth');
  fs.mkdirSync(authDir, { recursive: true });
  const browser = await chromium.launch();

  for (const [name, phone] of [
    ['admin', adminPhone],
    ['student', studentPhone],
    ['parent', parentPhone],
  ] as const) {
    const context = await browser.newContext({ baseURL, locale: 'fa-IR' });
    const page = await context.newPage();
    try {
      await loginAs(page, phone);
      const statePath = path.join(authDir, `${name}.json`);
      fs.writeFileSync(statePath, JSON.stringify(await context.storageState(), null, 2));
    } catch (e) {
      console.warn(`[e2e setup] ${name} login failed for ${phone}`, e);
      const fallback = path.join(authDir, 'admin.json');
      if (fs.existsSync(fallback)) {
        fs.copyFileSync(fallback, path.join(authDir, `${name}.json`));
      }
    } finally {
      await context.close();
    }
  }

  await browser.close();
}

export default globalSetup;
