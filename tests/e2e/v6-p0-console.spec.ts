import { test, expect } from '@playwright/test';

const ADMIN_P0 = [
  '/admin/packs',
  '/admin/exams',
  '/admin/schedules',
  '/admin/settings/ai',
  '/admin/curriculum',
  '/admin/attendance',
  '/admin/monitoring',
  '/admin/leaderboard',
  '/admin/books',
  '/admin/accounting',
  '/admin/dashboard',
];

function isIgnorableConsoleError(text: string): boolean {
  const ignore = [
    'favicon',
    'Failed to load resource',
    '404',
    'net::ERR',
    'picsum.photos',
    'Content Security Policy',
  ];
  return ignore.some((s) => text.includes(s));
}

for (const path of ADMIN_P0) {
  test(`P0 بدون خطای کنسول: ${path}`, async ({ page }) => {
    const errors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() !== 'error') return;
      const text = msg.text();
      if (!isIgnorableConsoleError(text)) errors.push(text);
    });
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto(path, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(2000);

    expect(errors, errors.join('\n')).toEqual([]);
  });
}
