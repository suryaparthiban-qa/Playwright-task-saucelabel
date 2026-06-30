import fs from 'fs';
import path from 'path';
import { test as base, expect, type Page } from '@playwright/test';

const screenshotsDir = path.resolve(process.cwd(), 'screenshots');

export const test = base.extend({});

base.afterEach(async ({ page }: { page: Page }, testInfo) => {
  await fs.promises.mkdir(screenshotsDir, { recursive: true });
  const statusLabel = testInfo.status === testInfo.expectedStatus ? 'PASS' : 'FAIL';
  const projectLabel = testInfo.project?.name?.replace(/[^a-zA-Z0-9-_]/g, '_') ?? 'default';
  const screenshotFilename = `${projectLabel}_${testInfo.title.replace(/[^a-zA-Z0-9-_]/g, '_')}_${statusLabel}.png`;
  const screenshotPath = path.join(screenshotsDir, screenshotFilename);
  const screenshot = await page.screenshot({ path: screenshotPath, fullPage: true });
  await testInfo.attach('screenshot', { body: screenshot, contentType: 'image/png' });
});

export { expect };
