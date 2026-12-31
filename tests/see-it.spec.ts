// The boxes where the reader plays. Every control answers, and every drawing fits on a small phone.
// A sequence plays by itself, stops, and goes one step forward and one step back.

import { expect, type Locator, type Page } from '@playwright/test';
import { placesOn, play, STRANGE_TEXTS } from '../scripts/play.ts';
import { seeIt } from '../site/viz/kit.ts';
import { html } from '../site/html.ts';
import { PLAYGROUND, SEQUENCE } from './demo.ts';
import { openAllBlocks, openDemo, Report, test, whatDoesNotFit } from './helpers.ts';
import { LESSONS } from './pages.ts';

const PAGES = [
  ...LESSONS.map((id) => ({ name: id, open: (page: Page) => page.goto(`lessons/${id}/`) })),
  { name: 'the demo sequence', open: (page: Page) => openDemo(page, SEQUENCE) },
  { name: 'the demo with every control', open: (page: Page) => openDemo(page, PLAYGROUND) },
];

/** What the reader sees in one box now: the drawing and its words. */
const contentOf = (box: Locator): Promise<string> =>
  box.evaluate((element) => [...element.querySelectorAll('.d-stage, .see-it-words, .step-words')].filter((piece) => piece.checkVisibility({ visibilityProperty: true })).map((piece) => piece.innerHTML).join(' '));

/** One thing that a reader can do. "of" is the control that it belongs to. */
type Move = { of: string; does: string; control: Locator; act: () => Promise<unknown> };

async function movesIn(box: Locator): Promise<{ forward: Move[]; back: Move[] }> {
  const click = async (control: Locator): Promise<Move> => {
    const name = `the button "${(await control.textContent())!.trim()}"`;
    return { of: name, does: name, control, act: () => control.click() };
  };
  const buttons = await Promise.all((await box.locator('[data-control]').all()).map(click));
  const sliders = await Promise.all((await box.locator('[data-slider] input').all()).map(async (control) => {
    const [from, to] = await control.evaluate((input: HTMLInputElement) => [Number(input.min), Number(input.max)]);
    return placesOn(from!, to!).map((place): Move => ({ of: 'the slider', does: `the slider at ${place}`, control, act: () => control.fill(String(place)) }));
  }));
  const fields = (await box.locator('[data-field] input').all()).flatMap((control) =>
    STRANGE_TEXTS.map((text): Move => ({ of: 'the field', does: `typing "${text.slice(0, 20)}"`, control, act: () => control.fill(text) })));
  const all = [...buttons, ...sliders.flat(), ...fields];

  const steps = Math.max(0, (await box.locator('.step').count()) - 1); // from the first step to the last one
  const walk = async (name: string) => (steps > 0 ? Array<Move>(steps).fill(await click(box.locator(name))) : []);
  return { forward: [...all, ...(await walk('[data-next]'))], back: [...all.toReversed(), ...(await walk('[data-back]'))] };
}

for (const { name, open } of PAGES) {
  test(`${name}: everything that a reader can do gets an answer`, async ({ page }) => {
    test.slow(); // it plays with everything, so a big lesson on a slow computer needs more time than other tests
    await page.setViewportSize({ width: 320, height: 700 });
    await open(page);
    await openAllBlocks(page);
    const report = new Report();

    for (const box of await page.locator('.see-it').all()) {
      const first = await contentOf(box);
      const { forward, back } = await movesIn(box);
      const silent = new Set(forward.map(({ of }) => of));
      const make = async ({ of, does, control, act }: Move) => {
        const before = await contentOf(box);
        await act();
        if ((await contentOf(box)) !== before) silent.delete(of);
        report.add(`after ${does}`, await whatDoesNotFit(page));
        await expect(control, `${does} keeps the focus`).toBeFocused();
      };

      // Three rounds: forward, back and forward again. So the drawing also comes in unusual states.
      const taps = box.locator('[data-tap]');
      let tapped = 0;
      for (const round of [forward, back, forward]) {
        for (const move of round) await make(move);
        for (let at = 0; at < Math.min(await taps.count(), 12); at += 1) {
          const [tap, value] = await taps.nth(at).evaluate((element: HTMLElement) => [element.dataset.tap, element.dataset.value]);
          const before = await contentOf(box);
          await taps.nth(at).click();
          if ((await contentOf(box)) !== before) tapped += 1;
          report.add(`after a tap on "${tap} ${value}"`, await whatDoesNotFit(page));
          const same = box.locator(`[data-tap="${tap}"][data-value="${value}"]`);
          if ((await same.count()) > 0) await expect(same.first(), 'the box keeps the focus').toBeFocused();
        }
      }
      if ((await taps.count()) > 0) expect(tapped, 'taps that change something').toBeGreaterThan(0);
      expect([...silent], 'controls that never change anything').toEqual([]);

      await box.locator('[data-again]').click();
      expect(await contentOf(box), '"Start again" brings the first drawing back').toBe(first);
    }
    report.expectNothing();
  });

  test(`${name}: also works with movement and with the keyboard`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await open(page);
    await openAllBlocks(page);
    for (const box of await page.locator('.see-it').all()) {
      const before = await contentOf(box);
      let after = before;
      for (const control of await box.locator('[data-control], [data-next], [data-tap], [data-slider] input, [data-field] input').all()) {
        if (after !== before) break; // in a switch, the first button is on already, so only the next one can change something
        await control.focus();
        const type = await control.getAttribute('type');
        for (const key of type === 'range' ? ['ArrowRight', 'ArrowLeft', 'ArrowLeft'] : type === 'text' ? ['x'] : ['Enter']) await page.keyboard.press(key);
        after = await contentOf(box);
      }
      expect(after, 'the drawing after a key').not.toBe(before);
    }
  });
}

test('the build finds a drawing that breaks', () => {
  type State = { list: string[] };
  const broken = (tap: (state: State) => State, words = 'One sentence.') =>
    play(seeIt<State>({ kind: 'Try it', title: 'Broken', start: { list: [] }, draw: ({ list }) => html`${list.map((name) => name.toUpperCase())}`, words: () => words, controls: [{ label: 'Add', tap }] })).problems.join();
  expect(broken(({ list }) => ({ list: [...list, 'latte'].slice(-3) }))).toBe('');
  expect(broken((state) => state)).toContain('the button "Add" never changes anything');
  expect(broken((state) => { state.list.push('latte'); return state; })).toContain('it stops with an error');
  expect(broken(() => ({ list: [undefined as unknown as string] }))).toContain('it stops with an error');
  expect(broken(({ list }) => ({ list: [...list, 'latte'].slice(-3) }), 'One. Two. Three. Four.')).toContain('need 1 to 3 sentences');
});

test('typing keeps the place of the cursor, and a good example fills the field', async ({ page }) => {
  await openDemo(page, PLAYGROUND);
  const field = page.locator('[data-field] input');
  await field.fill('oders');
  await field.press('Home');
  await field.press('ArrowRight');
  await field.press('r');
  await field.press('X');
  await expect(field).toHaveValue('orXders');
  await page.getByRole('button', { name: '*.log "a b"' }).click();
  await expect(field).toHaveValue('*.log "a b"');
});

test('Enter runs the line that I typed, and the field keeps the focus', async ({ page }) => {
  await openDemo(page, PLAYGROUND);
  const field = page.locator('[data-field] input');
  await field.fill('menu');
  await expect(page.locator('.see-it .d-stage')).toContainText('0 taps');
  await field.press('Enter');
  await expect(page.locator('.see-it .d-stage')).toContainText('1 taps');
  await expect(field).toHaveValue('menu');
  await expect(field).toBeFocused();
});

test.describe('a sequence', () => {
  const words = (page: Page): Locator => page.locator('.step-words:visible');
  const drawing = (page: Page): Locator => page.locator('.see-it .d-stage:visible');
  const last = SEQUENCE.steps.length;
  const button = (page: Page, name: 'play' | 'back' | 'next' | 'again') => page.locator(`[data-${name}]`);
  const isAt = (page: Page, step: number) => expect(words(page)).toContainText(SEQUENCE.steps[step - 1]!.name);
  const minute = 60_000;

  /** Here the clock stands still, and only the test moves it. So a slow computer gets the same answer as a fast one. */
  const openWithClock = async (page: Page): Promise<void> => {
    await page.clock.install({ time: 0 });
    await openDemo(page, SEQUENCE);
    await page.clock.pauseAt(minute);
  };

  test('goes one step forward and one step back, and stops at both ends', async ({ page }) => {
    await openDemo(page, SEQUENCE);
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
    await openWithClock(page);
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
    await openWithClock(page);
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
    await openDemo(page, SEQUENCE);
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
    await openDemo(page, SEQUENCE);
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
    await openDemo(page, SEQUENCE);
    await page.emulateMedia({ media: 'print' });
    await expect(words(page)).toHaveCount(last);
    await expect(drawing(page)).toHaveCount(last);
    await expect(page.locator('.see-it-controls')).toBeHidden();
  });

  test.describe('without JavaScript', () => {
    test.use({ javaScriptEnabled: false });

    test('is complete too', async ({ page }) => {
      await openDemo(page, SEQUENCE);
      await expect(words(page)).toHaveCount(last);
      await expect(drawing(page)).toHaveCount(last);
      await expect(page.locator('.see-it-controls')).toBeHidden();
    });
  });
});
