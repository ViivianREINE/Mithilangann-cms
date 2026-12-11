import { chromium, type FullConfig } from '@playwright/test';

/** Signs each role in once through the real login form and stores the session (httpOnly cookie) for the tests. */
export default async function globalSetup(config: FullConfig) {
  const base = config.projects[0].use.baseURL!;
  const pw = process.env.SEED_DEV_PASSWORD ?? 'MithilaDev#2026';
  const browser = await chromium.launch(config.projects[0].use.launchOptions);
  for (const role of ['admin', 'publisher', 'reviewer', 'editor']) {
    const page = await browser.newPage();
    await page.goto(`${base}/login`);
    await page.getByLabel('Email').fill(`${role}@mithilangan.local`);
    await page.getByLabel('Password').fill(pw);
    await page.getByRole('button', { name: 'Sign in' }).click();
    await page.getByText('Content completeness').waitFor({ timeout: 20_000 });
    await page.context().storageState({ path: `tests/e2e/.auth-${role}.json` });
    await page.close();
  }
  await browser.close();
}
