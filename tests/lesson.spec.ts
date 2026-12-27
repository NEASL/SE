// Every lesson: its 11 parts, the words with a meaning, the copy buttons, and paper. "See it" has its own tests in see-it.spec.ts.

import { expect } from '@playwright/test';
import { PARTS } from '../site/names.ts';
import { openAllBlocks, test, watchClipboard } from './helpers.ts';
import { LESSONS } from './pages.ts';

for (const id of LESSONS) {
  const address = `lessons/${id}/`;

  test(`${id}: every part has its icon and its line, and "On this page" leads there`, async ({ page }) => {
    await page.goto(address);
    await page.getByText('On this page', { exact: true }).click();
    const links = page.locator('.contents a');
    await expect(links).toHaveText(PARTS.map((part) => part.title));
    const header = (await page.locator('.header').boundingBox())!;
    for (const [index, part] of PARTS.entries()) {
      const section = page.locator(`.lesson > section:nth-of-type(${index + 1})`);
      const title = section.getByRole('heading', { level: 2 });
      await expect(section).toHaveId(part.id);
      await expect(section, `the line of "${part.title}"`).toHaveCSS('border-top-width', index === 0 ? '0px' : '1px');
      await expect(title.locator('.icon'), `the icon of "${part.title}"`).toBeVisible();
      await links.nth(index).click();
      await expect(title).toBeInViewport({ ratio: 1 });
      expect((await title.boundingBox())!.y, `"${part.title}" is not under the header`).toBeGreaterThanOrEqual(header.height);
    }
  });

  test(`${id}: every word opens its meaning on the screen`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(address);
    for (const word of await page.locator('.lesson .term:visible').all()) {
      await word.click();
      const card = page.locator('.term-card:popover-open');
      await expect(card, (await word.textContent())!).toBeInViewport({ ratio: 1 });
      await page.keyboard.press('Escape');
      await expect(card).toHaveCount(0);
    }
  });

  test(`${id}: the copy buttons give the complete text`, async ({ page }) => {
    const copied = await watchClipboard(page);
    await page.goto(address);
    await openAllBlocks(page);
    for (const button of await page.locator('[data-copy]').all()) {
      await button.click();
      await expect(button.locator('[data-copy-word]')).toHaveText('Copied');
      expect(await copied()).toBe(await button.locator('xpath=ancestor::*[@data-copy-box]').locator('pre').textContent());
    }
    // The last block is question 2. It must hold everything that another AI needs.
    const title = await page.locator('h1').textContent();
    expect(await copied()).toMatch(new RegExp(`^I am learning: ${title} \\(level [123] of 3: .+\\)\\.\nStory: .+\n\nQuestion: .+\n\nMy answer: .+\n\nPlease check my answer\\. .+$`));
  });

  test(`${id}: on paper every closed block is open, and the buttons are gone`, async ({ page }) => {
    await page.goto(address);
    await page.emulateMedia({ media: 'print' });
    await page.evaluate(() => dispatchEvent(new Event('beforeprint')));
    for (const block of await page.locator('.lesson section .closed-body').all()) await expect(block).toBeVisible();
    // A box in a drawing that you can tap is a part of the picture, so it stays.
    await expect(page.locator('.lesson button:not([data-tap]):visible, .contents:visible, .header:visible, .footer:visible')).toHaveCount(0);
  });
}
