import { test, expect } from '@playwright/test';

test.describe('v12 role smoke (authenticated default)', () => {
  test('admin dashboard loads', async ({ page }) => {
    await page.goto('/admin/dashboard');
    await expect(page.getByRole('heading', { name: /داشبورد مدیریت/ })).toBeVisible({ timeout: 15000 });
  });

  test('global search accepts input', async ({ page }) => {
    await page.goto('/admin/dashboard');
    await page.setViewportSize({ width: 1280, height: 800 });
    const search = page.getByRole('searchbox', { name: /جستجوی سراسری/ });
    await expect(search).toBeEnabled({ timeout: 15000 });
    await search.fill('آزمون');
    await expect(page.getByText('صفحه').first()).toBeVisible({ timeout: 5000 });
  });

  test('schedule jalali month view', async ({ page }) => {
    await page.goto('/admin/schedule');
    await expect(page.getByRole('button', { name: /نمای ماه/ })).toBeVisible({ timeout: 15000 });
    await expect(page.getByText(/ماه قبل/)).toBeVisible();
  });

  test('users page loads for role admin', async ({ page }) => {
    await page.goto('/admin/users');
    await expect(page.getByRole('heading', { name: /کاربران و سطح دسترسی/ })).toBeVisible({ timeout: 15000 });
  });
});

test.describe('v12 public role entry smoke', () => {
  test('login page reachable', async ({ page }) => {
    await page.goto('/login');
    await expect(page).toHaveURL(/login/);
  });
});