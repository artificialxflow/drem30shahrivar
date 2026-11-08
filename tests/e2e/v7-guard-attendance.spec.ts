import { test, expect } from '@playwright/test';

const guardPhone = process.env.TEST_GUARD_PHONE;

test('v7 guard only reaches attendance', async ({ page }) => {
  test.skip(!guardPhone, 'TEST_GUARD_PHONE not set');

  const masterOtp = process.env.MASTER_OTP_CODE || process.env.TEST_MASTER_OTP || '0000';
  await page.goto('/login');
  await page.getByLabel(/شماره موبایل/).fill(guardPhone!);
  await page.getByRole('button', { name: /ارسال کد تأیید/ }).click();
  await page.waitForTimeout(1500);
  const otpInputs = await page.locator('input[inputmode="numeric"]').all();
  for (let i = 0; i < 4 && i < otpInputs.length; i++) {
    await otpInputs[i].fill(masterOtp[i] || masterOtp[0]);
  }
  await page.getByRole('button', { name: /تأیید و ورود/ }).click();
  await page.waitForURL(/\/admin\/attendance/, { timeout: 20000 });

  await page.goto('/admin/dashboard');
  await page.waitForURL(/\/admin\/attendance/, { timeout: 10000 });
});
