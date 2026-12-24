// "See it", the box where the reader plays. Every button answers, and every drawing fits on a small phone.
// A sequence plays by itself, stops, and goes one step forward and one step back.

import { expect, type Locator, type Page } from '@playwright/test';
import { DEMO } from './demo.ts';
import { openDemo, Report, test, whatDoesNotFit } from './helpers.ts';
import { LESSONS } from './pages.ts';

const BOXES = [
  ...LESSONS.map((id) => ({ name: id, open: (page: Page) => page.goto(`lessons/${id}/`) })),
  { name: 'the demo sequence', open: openDemo },
];

const words = (page: Page): Locator => page.locator('.see-it-words:visible, .step-words:visible');
const drawing = (page: Page): Locator => page.locator('.see-it .d-stage:visible');

/** The buttons for three rounds: forward, back and forward again. So the drawing also comes in unusual states. */
async function threeRounds(page: Page): Promise<Locator[]> {
  const controls = await page.locator('[data-control]').all();
  const ways = Math.max(0, (await page.locator('.step').count()) - 1); // from the first step to the last one
  const forward = [...controls, ...Array<Locator>(ways).fill(page.locator('[data-next]'))];
  const back = [...controls.toReversed(), ...Array<Locator>(ways).fill(page.locator('[data-back]'))];
  return [...forward, ...back, ...forward];
}

for (const { name, open } of BOXES) {
  test(`${name}: every button of "See it" answers`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await open(page);
    const now = async () => `${await drawing(page).innerHTML()} ${await words(page).textContent()}`;
    const first = await now();
    const report = new Report();
    const buttons = await threeRounds(page);
    const silent = new Set(await Promise.all(buttons.map((button) => button.textContent())));

    for (const button of buttons) {
      const label = await button.textContent();
      const before = await now();
      await button.click();
      if ((await now()) !== before) silent.delete(label);
      report.add(`after "${label}"`, await whatDoesNotFit(page));
      await expect(button, 'the button keeps the focus').toBeFocused();
    }
    report.expectNothing();
    expect([...silent], 'buttons that never change anything').toEqual([]);

    await page.locator('[data-again]').click();
    expect(await now(), '"Start again" brings the first drawing back').toBe(first);
  });

  test(`${name}: "See it" also works with movement and with the keyboard`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await open(page);
    const before = await words(page).textContent();
    let after = before;
    for (const button of await page.locator('[data-control], [data-next]').all()) {
      if (after !== before) break; // in a switch, the first button is on already, so only the next one can change something
      await button.focus();
      await page.keyboard.press('Enter');
      after = await words(page).textContent();
    }
    expect(after, 'the words after a key').not.toBe(before);
  });
}

test.describe('a sequence', () => {
  const last = DEMO.steps.length;
  const button = (page: Page, name: 'play' | 'back' | 'next' | 'again') => page.locator(`[data-${name}]`);
  const isAt = (page: Page, step: number) => expect(words(page)).toContainText(DEMO.steps[step - 1]!.name);
  const minute = 60_000;

  test('goes one step forward and one step back, and stops at both ends', async ({ page }) => {
    await openDemo(page);
    await isAt(page, 1);
    await expect(button(page, 'back')).toHaveAttribute('aria-disabled', 'true');
    await button(page, 'back').click({ force: true });
    await isAt(page, 1);
    for (let step = 2; step <= last; step += 1) {
      await button(page, 'next').click();
      await isAt(page, step);
    }
    await expect(button(page, 'next')).toHaveAttribute('aria-disabled', 'true');
    await button(page, 'next').click({ force: true });
    await isAt(page, last);
    await button(page, 'back').click();
    await isAt(page, last - 1);
    await expect(button(page, 'next')).toHaveAttribute('aria-disabled', 'false');
  });

  test('plays by itself, gives time to read, stops for me, and ends at the last step', async ({ page }) => {
    await page.clock.install();
    await openDemo(page);
    const play = button(page, 'play');
    await play.click();
    await isAt(page, 2);
    await expect(play).toHaveAccessibleName('Pause');

    const timeToRead = Number(await page.locator('.step').nth(1).getAttribute('data-seconds')) * 1000;
    expect(timeToRead, 'enough time for two sentences').toBeGreaterThan(5000);
    await page.clock.runFor(timeToRead - 100);
    await isAt(page, 2);
    await page.clock.runFor(200);
    await isAt(page, 3);

    await play.click();
    await expect(play).toHaveAccessibleName('Play');
    await page.clock.runFor(5 * minute);
    await isAt(page, 3);

    await play.click();
    await isAt(page, 4);
    await page.clock.runFor(5 * minute);
    await isAt(page, last);
    await expect(play).toHaveAccessibleName('Play');

    await play.click();
    await isAt(page, 1);
    await page.clock.runFor(5 * minute);
    await isAt(page, last);
  });

  test('stops to play when I go to a step by hand, and when I look at another page', async ({ page }) => {
    await page.clock.install();
    await openDemo(page);
    for (const [name, step] of [['back', 1], ['next', 3], ['again', 1]] as const) {
      await button(page, 'again').click();
      await button(page, 'play').click();
      await button(page, name).click();
      await page.clock.runFor(5 * minute);
      await isAt(page, step);
    }
    await button(page, 'play').click();
    await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { value: true });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await page.clock.runFor(5 * minute);
    await isAt(page, 2);
  });

  test('keeps its buttons at the same place, and a screen reader hears each step', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await openDemo(page);
    const place = () => page.locator('.see-it-controls').evaluate((box) => Math.round(box.getBoundingClientRect().top + scrollY));
    const atFirst = await place();
    for (let step = 2; step <= last; step += 1) {
      await button(page, 'next').click();
      expect(await place(), `the buttons in step ${step}`).toBe(atFirst);
      await expect(page.locator('[data-spoken]')).toHaveText((await words(page).textContent())!);
    }
  });

  test('lets a box travel to its new place, and never outside of the drawing', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.setViewportSize({ width: 320, height: 700 });
    await openDemo(page);
    await page.evaluate(() => document.documentElement.style.setProperty('--motion-drawing', '60000ms')); // so a slow computer sees it too
    const travellers = new Set<string>();
    for (let step = 2; step <= last; step += 1) {
      await button(page, 'next').click();
      const boxes = await page.evaluate(() => {
        const edge = document.querySelector('.steps')!.getBoundingClientRect();
        return document.getAnimations().flatMap((animation) => {
          const box = (animation.effect as KeyframeEffect).target as HTMLElement;
          if (!box.dataset.key) return [];
          animation.pause();
          animation.currentTime = 0;
          const { left, right } = box.getBoundingClientRect();
          animation.finish();
          return [{ key: box.dataset.key, isInside: left > edge.left - 1 && right < edge.right + 1 }];
        });
      });
      for (const { key, isInside } of boxes) {
        travellers.add(key);
        expect(isInside, `"${key}" stays inside the drawing`).toBe(true);
      }
    }
    expect([...travellers]).toEqual(['line', 'answer']);
  });

  test('is complete on paper', async ({ page }) => {
    await openDemo(page);
    await page.emulateMedia({ media: 'print' });
    await expect(words(page)).toHaveCount(last);
    await expect(drawing(page)).toHaveCount(last);
    await expect(page.locator('.see-it-controls')).toBeHidden();
  });

  test.describe('without JavaScript', () => {
    test.use({ javaScriptEnabled: false });

    test('is complete too', async ({ page }) => {
      await openDemo(page);
      await expect(words(page)).toHaveCount(last);
      await expect(drawing(page)).toHaveCount(last);
      await expect(page.locator('.see-it-controls')).toBeHidden();
    });
  });
});
