// Every lesson: its 11 parts, the words with a meaning, the copy buttons, and paper. "See it" has its own tests in see-it.spec.ts.

import { globSync, readFileSync } from 'node:fs';
import { expect } from '@playwright/test';
import { PARTS, STOPS } from '../site/names.ts';
import { openAllBlocks, test, watchClipboard } from './helpers.ts';
import { LESSONS } from './pages.ts';

/** The code boxes in the two questions of a lesson, without those in the answers. */
function codeInQuestions(id: string): string[] {
  const [file] = globSync(`content/lessons/*/${id}/lesson.md`);
  const questions = readFileSync(file!, 'utf8').split('\n## Two questions\n')[1]!.replace(/^::: answer\n[^]*?\n:::$/gm, '');
  return [...questions.matchAll(/^```.*\n([^]*?)\n```$/gm)].map((match) => match[1]!);
}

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

  test(`${id}: the picture of the whole app shows the place of the lesson, in colour and in words`, async ({ page }) => {
    await page.goto(address);
    const picture = page.locator('#how-it-connects .drawing');
    const names = await picture.locator('.d-topic > .d-label, .d-topic > .d-app-name > .d-label').allTextContents();
    const words = (await picture.locator('figcaption strong').textContent())!;
    expect(words.split(/, | and /).sort()).toEqual(names.length === Object.keys(STOPS).length ? ['the whole app'] : names.sort());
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
    // The last two blocks are the questions. They must hold everything that another AI needs, and code keeps its lines.
    const title = await page.locator('h1').textContent();
    const questions = await page.locator('.question [data-copy-box] pre').allTextContents();
    expect(questions).toHaveLength(2);
    for (const question of questions) {
      expect(question).toMatch(new RegExp(`^I am learning: ${title} \\(level [123] of 3: .+\\)\\.\nStory: .+\n\nQuestion: .[^]+\n\nMy answer: .+\n\nPlease check my answer\\. .+$`));
      expect(question, 'the signs around a code box are not for the reader').not.toContain('```');
    }
    for (const code of codeInQuestions(id)) expect(questions.join('\n'), 'code in a question keeps its lines').toContain(code);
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
