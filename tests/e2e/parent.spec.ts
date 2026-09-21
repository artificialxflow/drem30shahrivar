import { test, expect } from '@playwright/test';

test.describe('Parent dashboard', () => {
  test('shows parent dashboard', async ({ page }) => {
    await page.goto('/parent/dashboard');
    await expect(page.getByText(/داشبورد|والدین|فرزندان/)).toBeVisible({ timeout: 10000 });
  });

  test('Add Child button opens modal', async ({ page }) => {
    await page.goto('/parent/dashboard');
    const addBtn = page.getByRole('button', { name: /افزودن فرزند/ });
    await expect(addBtn.first()).toBeVisible({ timeout: 10000 });
    await addBtn.first().click();
    await expect(page.getByText(/افزودن فرزند|شماره موبایل/)).toBeVisible();
  });

  test('Filter buttons (monthly/quarterly/yearly) are visible', async ({ page }) => {
    await page.goto('/parent/dashboard');
    await expect(page.getByRole('button', { name: /ماهانه/ })).toBeVisible({ timeout: 10000 });
    await expect(page.getByRole('button', { name: /فصلی/ })).toBeVisible();
    await expect(page.getByRole('button', { name: /سالانه/ })).toBeVisible();
  });
});
