// How the browser tests run. "npm run check" builds the site first, and then starts them.

import { defineConfig, devices } from '@playwright/test';
import { launchOptions } from './scripts/browser.ts';
import { Problems, readConfig } from './scripts/content.ts';

const PORT = 4100;
const { base } = readConfig(new Problems());

export default defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  workers: '100%',
  forbidOnly: true,
  timeout: 20_000,
  expect: { timeout: 4_000 },
  reporter: './tests/reporter.ts',
  webServer: { command: `node scripts/serve.ts ${PORT}`, url: `http://localhost:${PORT}${base}` },
  use: {
    baseURL: `http://localhost:${PORT}${base}`,
    contextOptions: { reducedMotion: 'reduce' }, // so a test never waits for a movement
    actionTimeout: 4_000,
  },
  projects: [
    { name: 'chrome', use: { launchOptions } },
    // Safari is the browser of iPhone and iPad. GitHub installs it, see .github/workflows/publish.yml.
    ...(process.env.SAFARI ? [{ name: 'safari', use: { browserName: devices['iPhone 15'].defaultBrowserType } }] : []),
  ],
});
