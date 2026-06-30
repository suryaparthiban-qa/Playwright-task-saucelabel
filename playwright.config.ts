import { defineConfig, devices } from '@playwright/test';
import type { PlaywrightTestConfig } from '@playwright/test';
import 'dotenv/config';

export default defineConfig({
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 2 : 1,
  fullyParallel: true,
  globalTimeout: 10 * 60 * 1000,
  testDir: 'tests',

  reporter: [
    ['html', { open: 'never' }],
    ['allure-playwright', { outputFolder: 'allure-results', detail: true }]
  ],

  expect: {
    timeout: 3000,
  },

  use: {
    baseURL: process.env.BASE_URL || 'https://www.saucedemo.com',

    headless: false,          // Change to true for CI
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',

    viewport: {
      width: 1280,
      height: 720,
    },

    launchOptions: {
      slowMo: 300,            // Optional: slows execution so you can observe it
    },
  },

  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
      },
    },
    {
      name: 'firefox',
      use: {
        ...devices['Desktop Firefox'],
      },
    },
    {
      name: 'api',
      use: {},
    },
  ],
});