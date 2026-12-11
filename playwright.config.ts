import { defineConfig, devices } from '@playwright/test';

/**
 * End-to-end tests for the CMS. They need a running API (seeded dev database), this CMS, and the public frontend.
 * Development accounts and password come from the backend seed (SEED_DEV_PASSWORD).
 */
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 60_000,
  workers: 1,
  globalSetup: './tests/e2e/global-setup.ts',
  use: {
    baseURL: process.env.CMS_URL ?? 'http://localhost:3001',
    launchOptions: process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : undefined,
    ...devices['Desktop Chrome'],
    viewport: { width: 1440, height: 900 },
  },
});
