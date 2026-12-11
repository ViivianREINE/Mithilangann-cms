import { test, expect, type Browser } from '@playwright/test';

const SITE = process.env.SITE_URL ?? 'http://localhost:3000';
const API = process.env.API_URL ?? 'http://localhost:4000';
const slug = `e2e-test-${Date.now().toString(36)}`;
const as = (browser: Browser, role: string) => browser.newContext({ storageState: `tests/e2e/.auth-${role}.json` }).then((c) => c.newPage());

test.describe.configure({ mode: 'serial' });
let entryUrl = '';

test('unauthenticated visitors are sent to the login page', async ({ page }) => {
  await page.goto('/entries');
  await expect(page).toHaveURL(/\/login\?next=/);
  await page.getByLabel('Email').fill('editor@mithilangan.local');
  await page.getByLabel('Password').fill('wrong-password');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.locator('form [role=alert]')).toContainText('Email or password is incorrect');
});

test('dashboard shows real figures from the API', async ({ browser }) => {
  const page = await as(browser, 'editor');
  await page.goto('/');
  const res = await page.request.get(`${API}/api/v1/public/sections`);
  const total = (await res.json()).data.reduce((a: number, s: { total: number }) => a + s.total, 0);
  await expect(page.getByText('Published (live)').locator('..')).toContainText(String(total));
});

test('editor creates a historical entry with a source and submits it for review', async ({ browser }) => {
  const page = await as(browser, 'editor');
  await page.goto('/entries/new?section=origins&kind=event');
  await page.getByLabel('Slug (URL)').fill(slug);
  await page.getByRole('tab', { name: /Languages/ }).click();
  const en = page.locator('details', { hasText: 'English' });
  await en.getByLabel('Title', { exact: true }).fill('E2E test event');
  await en.getByLabel('Summary', { exact: true }).fill('Created by an automated end-to-end test.');
  await en.getByLabel('Full text (Markdown)').fill('A **test** body.');
  const mai = page.locator('details', { hasText: 'Maithili' });
  await mai.locator('summary').click();
  await mai.getByLabel('Title', { exact: true }).fill('परीक्षण घटना');
  await page.getByRole('tab', { name: /Sources/ }).click();
  await page.getByLabel('Add a source from the library').fill('Videha');
  await page.getByRole('button', { name: 'Add' }).first().click();
  await page.getByRole('button', { name: 'Create draft' }).click();
  await expect(page).toHaveURL(/\/entries\/[0-9a-f-]{36}/);
  entryUrl = page.url().split('?')[0];
  await expect(page.locator('aside').getByText('draft', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Approve' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Publish' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Submit for review' }).click();
  await expect(page.locator('aside').getByText('in review', { exact: true })).toBeVisible();
});

test('the draft is not public', async ({ request }) => {
  expect((await request.get(`${API}/api/v1/public/entries/${slug}`)).status()).toBe(404);
});

test('editor cannot open user management', async ({ browser }) => {
  const page = await as(browser, 'editor');
  await page.goto('/users');
  await expect(page.locator('main [role=alert]')).toContainText('Only administrators');
  await expect(page.getByRole('link', { name: 'Users & roles' })).toHaveCount(0);
});

test('reviewer approves; publisher publishes; the public site shows it', async ({ browser }) => {
  const reviewer = await as(browser, 'reviewer');
  await reviewer.goto('/entries?status=in_review');
  await expect(reviewer.getByRole('link', { name: 'E2E test event' })).toBeVisible();
  await reviewer.goto(entryUrl);
  await expect(reviewer.getByRole('button', { name: 'Publish' })).toHaveCount(0);
  await reviewer.getByLabel('Workflow note').fill('Checked against the cited source.');
  await reviewer.getByRole('button', { name: 'Approve' }).click();
  await expect(reviewer.locator('aside').getByText('approved', { exact: true })).toBeVisible();

  const publisher = await as(browser, 'publisher');
  await publisher.goto(entryUrl);
  await publisher.getByRole('button', { name: 'Publish' }).click();
  await publisher.getByRole('dialog').getByRole('button', { name: 'Confirm' }).click();
  await expect(publisher.locator('aside').getByText('published', { exact: true })).toBeVisible();

  const site = await browser.newPage();
  await site.goto(`${SITE}/origins/${slug}`);
  await expect(site.getByRole('heading', { level: 1 })).toHaveText('E2E test event');
  await expect(site.locator('header').getByText('परीक्षण घटना')).toBeVisible();
});

test('editing creates a revision while the live version stays until re-published', async ({ browser, request }) => {
  const page = await as(browser, 'editor');
  await page.goto(entryUrl);
  await page.getByRole('tab', { name: /Languages/ }).click();
  await page.locator('details', { hasText: 'English' }).getByLabel('Title', { exact: true }).fill('E2E test event (edited)');
  await page.getByLabel('Revision note').fill('Title change');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.locator('main [role=status]').first()).toContainText('stays live');
  const pub = await (await request.get(`${API}/api/v1/public/entries/${slug}`)).json();
  expect(pub.data.translations.en.title).toBe('E2E test event');
  await page.goto(`${entryUrl}/revisions`);
  await expect(page.getByText('Title change')).toBeVisible();
  await expect(page.getByText(/Changed: .*en\.title/)).toBeVisible();
});

test('invalid data is rejected with field messages', async ({ browser }) => {
  const page = await as(browser, 'editor');
  await page.goto('/entries/new?section=origins&kind=event');
  await page.getByLabel('Slug (URL)').fill('Bad Slug!');
  await page.getByRole('tab', { name: /Languages/ }).click();
  await page.locator('details', { hasText: 'English' }).getByLabel('Title', { exact: true }).fill('x');
  await page.getByRole('button', { name: 'Create draft' }).click();
  await expect(page.locator('main [role=alert]').first()).toContainText(/invalid|lowercase/i);
});

test('media upload validates and records permission', async ({ browser }) => {
  const page = await as(browser, 'editor');
  await page.goto('/media');
  await page.getByRole('button', { name: 'Upload file' }).click();
  const wav = Buffer.alloc(844); wav.write('RIFF', 0); wav.writeUInt32LE(836, 4); wav.write('WAVEfmt ', 8); wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22); wav.writeUInt32LE(8000, 24); wav.writeUInt32LE(8000, 28); wav.writeUInt16LE(1, 32); wav.writeUInt16LE(8, 34); wav.write('data', 36); wav.writeUInt32LE(800, 40);
  await page.getByLabel('File *').setInputFiles({ name: 'e2e-tone.wav', mimeType: 'audio/wav', buffer: wav });
  await page.getByLabel('Title *').fill('E2E test tone (not cultural content)');
  await page.getByRole('button', { name: 'Upload', exact: true }).click();
  await expect(page.locator('main [role=status]').first()).toContainText('stays hidden');
  await expect(page.getByText('E2E test tone (not cultural content)', { exact: true }).first()).toBeVisible();
});

test('publisher can archive (removing from public) and admin can delete with typed confirmation', async ({ browser, request }) => {
  const publisher = await as(browser, 'publisher');
  await publisher.goto(entryUrl);
  await publisher.getByRole('button', { name: 'Archive' }).click();
  await publisher.getByRole('dialog').getByRole('button', { name: 'Confirm' }).click();
  await expect(publisher.locator('aside').getByText('archived', { exact: true })).toBeVisible();
  expect((await request.get(`${API}/api/v1/public/entries/${slug}`)).status()).toBe(404);
  const admin = await as(browser, 'admin');
  await admin.goto(entryUrl);
  await admin.getByRole('button', { name: 'Delete entry' }).click();
  const dlg = admin.getByRole('dialog');
  await expect(dlg.getByRole('button', { name: 'Delete permanently' })).toBeDisabled();
  await dlg.getByRole('textbox').fill(slug);
  await dlg.getByRole('button', { name: 'Delete permanently' }).click();
  await expect(admin).toHaveURL(/\/entries$/);
});

test('audit trail records the workflow', async ({ browser }) => {
  const page = await as(browser, 'reviewer');
  await page.goto('/audit');
  for (const a of ['entry.delete', 'entry.archive', 'entry.publish', 'entry.approve']) await expect(page.locator('table code', { hasText: new RegExp(`^${a.replace('.', '\\.')}$`) }).first()).toBeVisible();
});
