// Every lesson: the part where the reader plays, the words with a meaning, the copy buttons, and paper.

import { expect } from '@playwright/test';
import { openAllBlocks, Report, test, watchClipboard, whatDoesNotFit } from './helpers.ts';
import { LESSONS } from './pages.ts';

for (const id of LESSONS) {
  const address = `lessons/${id}/`;

  test(`${id}: every button of "See it" answers`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await page.goto(address);
    const box = page.locator('.see-it');
    const buttons = box.locator('[data-control]');
    const now = async () => `${await box.locator('.d-stage').innerHTML()} ${await box.locator('.see-it-words').textContent()}`;
    const first = await now();
    const report = new Report();
    const silent = new Set(await buttons.allTextContents());

    // Three rounds, forward and back, so the drawing also comes in unusual states.
    const order = [...Array(await buttons.count()).keys()];
    for (const at of [...order, ...order.toReversed(), ...order]) {
      const button = buttons.nth(at);
      const label = (await button.textContent())!;
      const before = await now();
      await button.click();
      if ((await now()) !== before) silent.delete(label);
      report.add(`after "${label}"`, await whatDoesNotFit(page));
      await expect(button, 'the button keeps the focus').toBeFocused();
    }
    report.expectNothing();
    expect([...silent], 'buttons that never change anything').toEqual([]);

    await box.locator('[data-again]').click();
    expect(await now(), '"Start again" brings the first drawing back').toBe(first);
  });

  test(`${id}: "See it" also works with movement and with the keyboard`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto(address);
    const button = page.locator('[data-control]').first();
    const words = page.locator('.see-it-words');
    const before = await words.textContent();
    await button.focus();
    await page.keyboard.press('Enter');
    await expect(words).not.toHaveText(before!);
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
    await expect(page.locator('.lesson button:visible, .contents:visible, .header:visible, .footer:visible')).toHaveCount(0);
  });
}
