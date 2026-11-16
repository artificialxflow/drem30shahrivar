import { test, expect } from '@playwright/test';

test.describe('Admin dashboard', () => {
  test('shows admin dashboard', async ({ page }) => {
    await page.goto('/admin/dashboard');
    await expect(page.getByRole('heading', { name: /داشبورد مدیریت/ })).toBeVisible({ timeout: 10000 });
  });

  test('navigates to classes page', async ({ page }) => {
    await page.goto('/admin/classes');
    await expect(page.getByText(/کلاس‌های آنلاین|افزودن کلاس/)).toBeVisible({ timeout: 10000 });
  });

  test('sidebar groups without duplicate top nav', async ({ page }) => {
    await page.goto('/admin/dashboard');
    await expect(page.getByText('آموزش', { exact: true }).first()).toBeVisible({ timeout: 10000 });
    await expect(page.getByRole('link', { name: 'کاربران' }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: 'حضور و غیاب' })).toHaveCount(1);
  });

  test('Add User button opens modal', async ({ page }) => {
    await page.goto('/admin/users');
    await expect(page.getByRole('button', { name: /افزودن کاربر جدید/ })).toBeVisible({ timeout: 10000 });
    await page.getByRole('button', { name: /افزودن کاربر جدید/ }).click();
    await expect(page.getByText(/افزودن کاربر جدید/).first()).toBeVisible();
    await expect(page.getByLabel(/شماره موبایل/)).toBeVisible();
  });

  test('Create class form is visible', async ({ page }) => {
    await page.goto('/admin/classes/new');
    await expect(page.getByRole('heading', { name: /ایجاد کلاس|کلاس جدید/ })).toBeVisible({ timeout: 10000 });
    await expect(page.getByLabel(/نام کلاس|عنوان/)).toBeVisible();
  });
});
