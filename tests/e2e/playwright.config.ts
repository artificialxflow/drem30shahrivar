import { defineConfig, devices } from '@playwright/test';

const baseURL = process.env.BASE_URL || 'http://localhost:3000';

export default defineConfig({
  testDir: './',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: 1,
  reporter: [
    ['list'],
    ['html', { outputFolder: '../results/e2e-report', open: 'never' }],
    ['json', { outputFile: '../results/e2e-results.json' }],
  ],
  timeout: 15000,
  use: {
    baseURL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    locale: 'fa-IR',
  },
  projects: [
    { name: 'login', testMatch: /login\.spec\.ts/ },
    {
      name: 'admin',
      use: { ...devices['Desktop Chrome'], storageState: '.auth/admin.json' },
      dependencies: ['login'],
      testMatch: /(admin|ai-settings|ai-analyze|exam-flow|v6-|v7-uat-|v7-capture-|v11-|v12-|v13-).*\.spec\.ts/,
      testIgnore: /v7-(student|parent|guard)-.*\.spec\.ts/,
    },
    {
      name: 'student',
      use: { ...devices['Desktop Chrome'], storageState: '.auth/student.json' },
      dependencies: ['login'],
      testMatch: /(student|student-advise|exam-flow|v6-capture-student|v7-student-).*\.spec\.ts/,
    },
    {
      name: 'parent',
      use: { ...devices['Desktop Chrome'], storageState: '.auth/parent.json' },
      dependencies: ['login'],
      testMatch: /(parent\.spec|v7-parent-).*\.spec\.ts/,
    },
    {
      name: 'guard-uat',
      use: { ...devices['Desktop Chrome'] },
      testMatch: /v7-guard-.*\.spec\.ts/,
    },
  ],
  globalSetup: './auth.setup.ts',
});
