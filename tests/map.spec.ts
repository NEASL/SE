// The map: names never cover each other, and mouse, trackpad, keyboard and fingers all work.

import { expect, type Page } from '@playwright/test';
import { Report, SIZES, test } from './helpers.ts';
import { LESSONS } from './pages.ts';

type Topic = { id: string; title: string; track: string; needs: string[]; area: string; address?: string };

const topicsOn = (page: Page): Promise<Topic[]> => page.evaluate(() => JSON.parse(document.querySelector('#map-data')!.textContent!));

/** Where the map is now: how far it moved, and the zoom. The map draws with the next frame of the screen, so this waits for it. */
const viewOf = (page: Page) =>
  page.evaluate(async () => {
    for (let frame = 0; frame < 2; frame += 1) await new Promise(requestAnimationFrame);
    const [, x, y, zoom] = /translate\(([-\d.]+) ([-\d.]+)\) scale\(([\d.]+)\)/.exec(document.querySelector('[data-map-shapes]')!.getAttribute('transform')!)!.map(Number);
    return { x: x!, y: y!, zoom: zoom! };
  });

/** Waits until the map is drawn and stands still, and says where it is. */
async function stillView(page: Page) {
  await page.locator('[data-map-shapes][transform]').waitFor({ state: 'attached' });
  let last = '';
  await expect.poll(async () => {
    const before = last;
    last = JSON.stringify(await viewOf(page));
    return last === before;
  }, { intervals: [40] }).toBe(true);
  return viewOf(page);
}

/** Opens the map, and goes near enough to see the topics. A big map starts with only the areas. */
async function openTopics(page: Page) {
  await page.goto('map/');
  await stillView(page);
  while (await page.locator('.map-stage.is-far').isVisible()) {
    await page.locator('[data-zoom=in]').click();
    await stillView(page);
  }
  return viewOf(page);
}

const markOf = (page: Page, id: string) =>
  page.evaluate((topic) => {
    const box = document.querySelector(`.map-topic[data-topic="${topic}"] .mark`)!.getBoundingClientRect();
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  }, id);

/** Everything on the map that you can see: names, marks and words. Returns the pairs that cover each other. */
const covered = (page: Page): Promise<string[]> =>
  page.evaluate(() => {
    const textBox = (element: Element) => {
      const range = document.createRange();
      range.selectNodeContents(element);
      return range.getBoundingClientRect();
    };
    const all: { name: string; box: DOMRect }[] = [];
    for (const area of document.querySelectorAll<HTMLElement>('.map-area:not([hidden])')) all.push({ name: `the area "${area.textContent}"`, box: textBox(area) });
    if (!document.querySelector('.map-stage')!.classList.contains('is-far')) {
      for (const topic of document.querySelectorAll<HTMLElement>('.map-topic:not([hidden])')) {
        const name = topic.querySelector('.map-name')!.textContent;
        all.push({ name: `the mark of "${name}"`, box: topic.querySelector('.mark')!.getBoundingClientRect() });
        const label = topic.querySelector('.map-label')!;
        if (!label.classList.contains('has-no-room')) all.push({ name: `the name "${name}"`, box: textBox(label) });
      }
      for (const word of document.querySelectorAll('.map-word:not(.has-no-room)')) all.push({ name: `the word "${word.textContent}"`, box: word.getBoundingClientRect() });
    }
    const touch = (a: DOMRect, b: DOMRect) => a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5;
    return all.flatMap((one, index) => all.slice(index + 1).filter((other) => touch(one.box, other.box)).map((other) => `${one.name} and ${other.name} cover each other`));
  });

for (const [width, height] of SIZES) {
  test(`names never cover each other at ${width} x ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('map/');
    await page.evaluate(() => document.fonts.ready);
    const report = new Report();
    for (let step = 0; step < 24; step += 1) {
      const { zoom } = await stillView(page);
      report.add(`zoom ${zoom.toFixed(2)}`, await covered(page));
      await page.locator('[data-map-stage]').dispatchEvent('wheel', { deltaY: -11, ctrlKey: true, clientX: width / 2, clientY: height / 2 });
    }
    report.expectNothing();
  });
}

test('at the normal size, every topic shows its name', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('map/');
  while ((await stillView(page)).zoom < 1) await page.locator('[data-zoom=in]').click();
  await stillView(page);
  // When this fails, two topics are too close to each other. Move one of them: change "place" in content/topics.yml.
  await expect(page.locator('.map-topic:not([hidden]):has(.has-no-room) .map-name')).toHaveText([]);
});

test('a chosen name keeps its size, so it never covers its own mark', async ({ page }) => {
  await openTopics(page);
  const jumps = await page.evaluate(() =>
    [...document.querySelectorAll('.map-topic:not([hidden])')].flatMap((topic) => {
      const name = topic.querySelector<HTMLElement>('.map-name')!;
      const before = name.offsetHeight;
      topic.setAttribute('aria-pressed', 'true');
      const after = name.offsetHeight;
      topic.setAttribute('aria-pressed', 'false');
      return before === after ? [] : [name.textContent];
    }));
  expect(jumps).toEqual([]);
});

test('the mouse moves the map, and the wheel zooms at the mouse', async ({ page, browserName }) => {
  const start = await openTopics(page);
  await page.mouse.move(700, 480);
  await page.mouse.down();
  await page.mouse.move(800, 530, { steps: 8 });
  await page.waitForTimeout(100); // the hand rests, so the map does not slide on
  await page.mouse.up();
  const moved = await stillView(page);
  expect([moved.x - start.x, moved.y - start.y]).toEqual([100, 50]);
  await expect(page.locator('[data-map-card]')).toBeHidden();

  if (browserName === 'webkit') return; // Safari does not tell a wheel from a trackpad, so there the wheel moves the map
  const id = LESSONS[0]!;
  const before = await markOf(page, id);
  await page.mouse.move(before.x, before.y);
  await page.mouse.wheel(0, -100);
  await expect.poll(async () => (await viewOf(page)).zoom).toBeGreaterThan(moved.zoom);
  await stillView(page);
  const after = await markOf(page, id);
  expect(Math.hypot(after.x - before.x, after.y - before.y)).toBeLessThan(1.5);
});

test('two fingers on a trackpad move the map', async ({ page }) => {
  await page.goto('map/');
  const before = await stillView(page);
  await page.locator('[data-map-stage]').dispatchEvent('wheel', { deltaX: 12, deltaY: 30, clientX: 500, clientY: 500 });
  await expect.poll(() => viewOf(page)).toEqual({ x: before.x - 12, y: before.y - 30, zoom: before.zoom });
});

test('the keyboard moves the map, zooms, and opens and closes a card', async ({ page }) => {
  await page.goto('map/');
  const start = await stillView(page);
  const zoom = async () => (await stillView(page)).zoom;
  await page.keyboard.press('+');
  expect(await zoom()).toBeGreaterThan(start.zoom);
  await page.keyboard.press('-');
  expect(await zoom()).toBeCloseTo(start.zoom, 2);
  await page.keyboard.press('ArrowRight');
  expect((await stillView(page)).x).toBeLessThan(start.x);
  await page.keyboard.press('0');
  expect(await stillView(page)).toEqual(start);

  const id = LESSONS[0]!;
  await openTopics(page);
  await page.locator(`.map-topic[data-topic=${id}]`).focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('[data-map-card] h2')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-map-card]')).toBeHidden();
  await expect(page.locator(`.map-topic[data-topic=${id}]`)).toBeFocused();
});

test('a card leads to the lesson and to other topics, and Back comes back', async ({ page }) => {
  const id = LESSONS[0]!;
  await page.goto(`map/#${id}`);
  const topics = await topicsOn(page);
  const topic = topics.find((one) => one.id === id)!;
  const title = page.locator('[data-map-card] h2');
  await expect(title).toHaveText(topic.title);
  await page.locator('[data-map-card] a.button').click();
  await expect(page).toHaveURL(new RegExp(`/lessons/${id}/$`));
  await page.goBack();
  await expect(title).toHaveText(topic.title);

  const first = topics.find((one) => one.id === topic.needs[0]);
  if (first) {
    await page.locator(`[data-go=${first.id}]`).click();
    await expect(title).toHaveText(first.title);
    await expect(page).toHaveURL(new RegExp(`#${first.id}$`));
  }
});

test('the list shows the same topics, and Back closes it', async ({ page }) => {
  await page.goto('map/');
  const topics = await topicsOn(page);
  const withNeeds = topics.find((topic) => topic.needs.length > 0)!;
  await page.locator('[data-map-list-button]').click();
  await expect(page.locator('[data-map]')).toBeHidden();
  await expect(page.locator('.map-item:visible')).toHaveCount(topics.length);
  await page.locator(`.map-item[data-topic=${withNeeds.id}] dl a`).first().click();
  await expect(page).toHaveURL(new RegExp(`#${withNeeds.needs[0]}$`));
  await expect(page.locator('[data-map-list]')).toBeVisible();
  await page.goBack();
  await page.goBack();
  await expect(page.locator('[data-map]')).toBeVisible();
  await expect(page.locator('[data-map-list]')).toBeHidden();
});

test('the filter Now hides later topics, and an area without topics', async ({ page }) => {
  await page.goto('map/');
  const topics = await topicsOn(page);
  const now = topics.filter((topic) => topic.track === 'now');
  const areasOf = (list: Topic[]) => new Set(list.map((topic) => topic.area)).size;
  await expect(page.locator('.map-topic:not([hidden])')).toHaveCount(topics.length);
  await page.locator('[data-show=now]').click();
  await expect(page.locator('.map-topic:not([hidden])')).toHaveCount(now.length);
  await expect(page.locator('.map-area:not([hidden])')).toHaveCount(areasOf(now));
  await stillView(page);
  expect(await covered(page)).toEqual([]);
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test('fingers move the map, zoom it, and open a card', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'only Chrome can play real fingers in a test');
    await page.goto('map/');
    const client = await page.context().newCDPSession(page);
    const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', points: [number, number][]) => client.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y], id) => ({ x, y, id })) });

    const start = await openTopics(page);
    await touch('touchStart', [[150, 400], [250, 400]]);
    for (let step = 1; step <= 10; step += 1) await touch('touchMove', [[150 - step * 6, 400], [250 + step * 6, 400]]);
    await touch('touchEnd', []);
    const pinched = await stillView(page);
    expect(pinched.zoom / start.zoom, 'the fingers moved 2.2 times as far apart').toBeCloseTo(2.2, 1);

    await touch('touchStart', [[200, 500]]);
    for (let step = 1; step <= 8; step += 1) await touch('touchMove', [[200 - step * 5, 500 - step * 10]]);
    await page.waitForTimeout(120); // the finger rests, so the map does not slide on
    await touch('touchEnd', []);
    const moved = await stillView(page);
    expect([moved.x - pinched.x, moved.y - pinched.y]).toEqual([-40, -80]);
    expect(await page.evaluate(() => scrollY), 'the page itself does not scroll').toBe(0);

    // A topic low on the screen: its card opens right under the finger.
    const spot = await page.evaluate(() => {
      for (const topic of document.querySelectorAll<HTMLElement>('.map-topic')) {
        const { x, y } = topic.querySelector('.mark')!.getBoundingClientRect();
        if (x > 40 && x < 340 && y > 500 && y < 700) return { x: x + 5, y: y + 5, title: topic.querySelector('.map-name')!.textContent! };
      }
      return undefined;
    });
    expect(spot, 'a topic low on the screen').toBeDefined();
    const card = page.locator('[data-map-card]');
    await page.touchscreen.tap(spot!.x, spot!.y);
    await page.touchscreen.tap(spot!.x, spot!.y);
    await expect.poll(async () => (await viewOf(page)).zoom / moved.zoom, 'a double tap zooms in').toBeCloseTo(1.6, 1);
    await expect(card).toBeHidden();
    await page.waitForTimeout(350); // longer than a double tap
    await page.touchscreen.tap(spot!.x, spot!.y);
    await expect(card.locator('h2')).toHaveText(spot!.title);
    await expect.poll(() => page.evaluate(() => document.querySelector('.map-topic[aria-pressed=true] .mark')!.getBoundingClientRect().bottom < document.querySelector('.map-card')!.getBoundingClientRect().top), 'the card does not cover the topic').toBe(true);

    await page.locator('[data-close]').tap();
    await page.locator('[data-zoom=all]').tap();
    await expect(page.locator('.map-stage')).toHaveClass(/is-far/);
  });
});
