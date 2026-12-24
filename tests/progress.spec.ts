// My marks stay in my browser: after a reload, after a new version of the site, and on another device.

import { expect, type Page } from '@playwright/test';
import { STATES } from '../site/names.ts';
import { KEYS } from '../site/scripts/storage.ts';
import { test, watchClipboard } from './helpers.ts';
import { LESSONS } from './pages.ts';

const id = LESSONS[0]!;
const lesson = `lessons/${id}/`;
const known = (page: Page) => page.locator('.big-number .display');

/** Every list shows my state behind the first word, like "Now · known". */
const says = (state: 'read' | 'known') => new RegExp(` · ${STATES[state].toLowerCase()}$`);

test('the marks stay after a reload, and every page shows them', async ({ page }) => {
  await page.goto(lesson);
  await page.locator('[data-set=known]').click();
  await page.reload();
  await expect(page.locator('.lesson-state [data-state-word]')).toHaveText(says('known'));
  await expect(page.locator('[data-set=known]')).toHaveAttribute('aria-pressed', 'true');

  await page.goto('');
  await expect(known(page)).toHaveText('1');
  for (const address of ['path/', 'lessons/', 'map/#list']) {
    await page.goto(address);
    await expect(page.locator(`.row[data-topic=${id}]:visible, .map-item[data-topic=${id}]:visible`).locator('[data-state-word]')).toHaveText(says('known'));
    await expect(page.locator(`[data-topic=${id}] .mark use`).first()).toHaveAttribute('href', '#mark-known');
  }
  await page.locator('[data-map-back]').click();
  await page.locator('[data-hide-known]').click();
  await expect(page.locator(`.map-topic[data-topic=${id}]`)).toBeHidden();
});

test('marks from an earlier version of the site still work', async ({ page }) => {
  // This is exactly what version 1 saved. It must stay readable forever, so never change this text.
  await page.addInitScript((value) => { localStorage.getItem('rts-progress-v1') ?? localStorage.setItem('rts-progress-v1', value); }, `{"${id}":"known","a-lesson-from-long-ago":"read"}`);
  await page.goto(lesson);
  await expect(page.locator('.lesson-state [data-state-word]')).toHaveText(says('known'));
  await page.locator('[data-set=known]').click();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('rts-progress-v1')!))).toEqual({ [id]: 'read', 'a-lesson-from-long-ago': 'read' });
});

test('the end of a lesson marks it as read, and undo stays undone', async ({ page }) => {
  await page.goto(lesson);
  const state = page.locator('.lesson-state [data-state-word]');
  await expect(state).not.toHaveText(says('read'));
  await page.locator('[data-lesson-end]').scrollIntoViewIfNeeded();
  await expect(state).toHaveText(says('read'));
  await page.locator('[data-set=read]').click();
  await page.locator('h1').scrollIntoViewIfNeeded();
  await page.locator('[data-lesson-end]').scrollIntoViewIfNeeded();
  await expect(state).not.toHaveText(says('read'));
});

test('Backup gives the same marks back on another device', async ({ page, browser, baseURL }) => {
  const copied = await watchClipboard(page);
  await page.goto(lesson);
  await page.locator('[data-set=known]').click();
  await page.goto('');
  await page.locator('details.closed summary').click();
  await page.locator('[data-backup-copy]').click();
  await expect(page.locator('[data-backup-copy]')).toContainText('Copied');
  const code = await copied();

  const other = await browser.newPage({ baseURL: baseURL! });
  await other.goto('');
  await other.locator('details.closed summary').click();
  const load = async (text: string) => {
    await other.locator('input[name=code]').fill(text);
    await other.locator('[data-backup-form] [type=submit]').click();
  };
  await load(code.slice(0, -4)); // the end is missing
  await expect(other.locator('[data-backup-message]')).toContainText('not a complete code');
  await expect(known(other)).toHaveText('0');
  await load(`  ${code}\n`);
  await expect(known(other)).toHaveText('1');
  const saved = (where: Page) => where.evaluate((key) => localStorage.getItem(key), KEYS.progress);
  expect(await saved(other)).toBe(await saved(page));
  await other.locator('[data-backup-undo]').click();
  await expect(known(other)).toHaveText('0');
  await other.close();
});

test('a browser that keeps nothing says so, and the site still works', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('blocked', 'SecurityError'); } }));
  await page.goto('');
  await expect(page.locator('[data-storage-note]')).toBeVisible();
  await page.goto(lesson);
  await page.locator('[data-set=known]').click();
  await expect(page.locator('[data-set=known]')).toHaveAttribute('aria-pressed', 'true');
});
