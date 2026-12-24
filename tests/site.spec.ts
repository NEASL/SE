// What the whole site shares: the theme, the search, the keys, and reading without JavaScript.

import { readFileSync } from 'node:fs';
import { expect, test as plainTest } from '@playwright/test';
import { FILTERS } from '../site/names.ts';
import { KEYS } from '../site/scripts/storage.ts';
import { test } from './helpers.ts';
import { LESSONS, PAGES } from './pages.ts';

const pageColour = () => getComputedStyle(document.body).backgroundColor;

test('dark is the first theme, and the browser remembers my choice', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' }); // the setting of the computer does not count
  await page.goto('');
  const dark = await page.evaluate(pageColour);
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.locator('[data-theme-button]').click();
  const light = await page.evaluate(pageColour);
  expect(light).not.toBe(dark);
  await page.goto('terms/');
  expect(await page.evaluate(pageColour)).toBe(light);
  await expect(page.locator('meta[name=theme-color]')).not.toHaveAttribute('content', '#151412');
});

// This test makes an error in the browser on purpose. So it is a plain test, without our watch for errors.
plainTest('the browser refuses a file from another server', async ({ page }) => {
  await page.goto('');
  const refused = await page.evaluate(() => new Promise((done) => {
    document.addEventListener('securitypolicyviolation', (event) => done(event.blockedURI));
    const picture = new Image();
    picture.src = 'https://example.com/picture.png';
  }));
  expect(refused).toContain('https://example.com');
});

test('the search finds lessons, notes and terms, and Esc brings the list back', async ({ page }) => {
  const entries = JSON.parse(readFileSync('dist/search.json', 'utf8')) as { kind: string; title: string; address: string }[];
  await page.goto('lessons/');
  await page.keyboard.press('/');
  const field = page.locator('[data-search] input');
  await expect(field).toBeFocused();
  for (const kind of new Set(entries.map((entry) => entry.kind))) {
    const { title, address } = entries.find((entry) => entry.kind === kind)!;
    await field.fill(title);
    await expect(page.locator('[data-search-results] a').first(), `${kind}: ${title}`).toHaveAttribute('href', address);
  }
  await field.fill('|');
  await expect(page.locator('[data-search-results] a[href$="/terms/#pipe"]'), 'a sign finds the term that explains it').toBeVisible();
  await field.fill('xyzxyz');
  await expect(page.locator('[data-search-results]')).toContainText('Nothing found');
  await field.press('Escape');
  await expect(field).toHaveValue('');
  await expect(page.locator('[data-search-hides]')).toBeVisible();
});

test('"/" opens the search from every page', async ({ page }) => {
  await page.goto('');
  await page.keyboard.press('/');
  await expect(page).toHaveURL(/\/lessons\/#search$/);
  await expect(page.locator('[data-search] input')).toBeFocused();
});

test('the filter Later hides what is Now, on every list, and the browser remembers it', async ({ page }) => {
  await page.goto('path/');
  await page.locator('[data-show=later]').click();
  for (const address of ['path/', 'lessons/', 'map/']) {
    await page.goto(address);
    await expect(page.locator('[data-show=later]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.row[data-track=now]:visible, .map-topic[data-track=now]:visible')).toHaveCount(0);
  }
});

test(`the filter "${FILTERS.hideKnown}" says so when nothing is left`, async ({ page }) => {
  await page.goto('path/');
  const ids = await page.locator('.row[data-topic]').evaluateAll((rows) => rows.map((row) => (row as HTMLElement).dataset.topic!));
  await page.evaluate(([key, all]) => localStorage.setItem(key, JSON.stringify(Object.fromEntries(all.map((id) => [id, 'known'])))), [KEYS.progress, ids] as const);
  await page.reload();
  await page.locator('[data-hide-known]').click();
  await expect(page.locator('[data-nothing-left]')).toBeVisible();
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  for (const address of PAGES) {
    test(`/${address} can be read`, async ({ page }) => {
      await page.goto(address);
      await expect(page.locator('.needs-js:visible')).toHaveCount(0);
      expect((await page.locator('main').innerText()).length).toBeGreaterThan(200);
    });
  }

  test('a lesson shows its drawing, and the map is a list', async ({ page }) => {
    await page.goto(`lessons/${LESSONS[0]}/`);
    await expect(page.locator('.see-it .d-stage').first()).toBeVisible();
    await expect(page.locator('.see-it-words, .step-words').first()).not.toBeEmpty();
    await page.goto('map/');
    await expect(page.locator('.map-item').first()).toBeVisible();
  });
});
