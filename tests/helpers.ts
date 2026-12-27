// What the tests share: the screen sizes, and a few small helpers.

import { expect, test as plainTest, type Page } from '@playwright/test';
import { build } from 'esbuild';
import { playBox } from '../site/pages/see-it.ts';
import { PLAYGROUND, SEQUENCE } from './demo.ts';
import { MODEL } from './pages.ts';

/** Phones, a split screen, an iPad in both directions, a computer, and a phone on its side. */
export const SIZES: [width: number, height: number][] = [[320, 640], [390, 844], [600, 960], [820, 1180], [1180, 820], [1440, 900], [844, 390]];

export const THEMES = ['dark', 'light'] as const;

/** A test that also fails when the page has an error, or when it loads something from another server. */
export const test = plainTest.extend<{ quietPage: void }>({
  quietPage: [async ({ page, baseURL }, use) => {
    const problems: string[] = [];
    page.on('pageerror', (error) => problems.push(error.message));
    page.on('console', (message) => { if (message.type() === 'error') problems.push(message.text()); });
    page.on('request', (request) => {
      if (/^https?:/.test(request.url()) && !request.url().startsWith(new URL(baseURL!).origin)) problems.push(`loads from another server: ${request.url()}`);
    });
    await use();
    expect(problems, 'errors in the browser').toEqual([]);
  }, { auto: true }],
});

/** Collects problems, so a test names each problem once, with all the places where it happens. */
export class Report {
  readonly #places = new Map<string, string[]>();

  add(place: string, problems: string[]): void {
    for (const problem of problems) this.#places.set(problem, [...(this.#places.get(problem) ?? []), place]);
  }

  expectNothing(): void {
    if (this.#places.size === 0) return;
    throw new Error([...this.#places].map(([problem, places]) => `${problem}. Where: ${places.join(', ')}`).join('\n'));
  }
}

export const setTheme = (page: Page, theme: string): Promise<void> => page.evaluate((name) => { document.documentElement.dataset.theme = name; }, theme);

export const openAllBlocks = (page: Page): Promise<void> => page.evaluate(() => document.querySelectorAll('details').forEach((block) => { block.open = true; }));

/** One box to play with, from its start to the button "Start again" at its end. */
const BOX = /<div class="see-it"[\s\S]*?Start again<\/button>\n<\/div>\n<\/div>/g;

/** Opens the model lesson, but with one drawing from demo.ts in place of its own. So a test does not need a lesson that has one like it. */
export async function openDemo(page: Page, demo: typeof SEQUENCE | typeof PLAYGROUND): Promise<void> {
  const box = playBox(demo, 180).html;
  const { outputFiles } = await build({ entryPoints: ['tests/demo.ts'], bundle: true, format: 'esm', write: false });
  await page.route('**/demo.js', (route) => route.fulfill({ contentType: 'text/javascript', body: outputFiles[0]!.text }));
  await page.route(`**/${MODEL}`, async (route) => {
    const response = await route.fetch();
    let isFirst = true;
    const body = (await response.text())
      .replace(BOX, () => (isFirst ? ((isFirst = false), box) : ''))
      .replace(/data-drawings="[^"]*"/, `data-drawings="${new URL('demo.js', route.request().url()).pathname}"`);
    await route.fulfill({ response, body });
  });
  await page.goto(MODEL);
}

/** Remembers what the page copies. A test may not read the real clipboard in every browser. */
export async function watchClipboard(page: Page): Promise<() => Promise<string>> {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (text: string) => { (window as any).copied = text; } } });
  });
  return () => page.evaluate(() => (window as any).copied as string);
}

/** Looks for things that do not fit on the screen. Returns what is wrong, in words. */
export const whatDoesNotFit = (page: Page): Promise<string[]> =>
  page.evaluate(async () => {
    // After a new screen size, the map needs a moment to draw itself again.
    const frames = document.querySelector('[data-map]') ? 3 : 1;
    for (let frame = 0; frame < frames; frame += 1) await new Promise(requestAnimationFrame);

    const LEAST = 44; // the smallest area for a finger
    const found = new Set<string>();
    const { clientWidth: width, scrollWidth } = document.documentElement;
    const name = (element: Element) => `"${(element.getAttribute('aria-label') ?? element.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 40)}"`;
    const isShown = (element: Element) => element.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && !element.closest('.visually-hidden, .skip');

    if (scrollWidth > width) found.add(`the page scrolls sideways (${scrollWidth - width} px too wide)`);

    for (const text of document.querySelectorAll('main p + p, main .title + *, main p + figure, main figure + p')) {
      const before = text.previousElementSibling!;
      if (!isShown(text) || !isShown(before) || getComputedStyle(text).display === 'inline') continue;
      const room = text.getBoundingClientRect().top - before.getBoundingClientRect().bottom;
      if (room > -1 && room < 4) found.add(`there is no space between ${name(before)} and ${name(text)}`);
    }

    for (const control of document.querySelectorAll('button, summary, input, .button, .tab, .brand, .row-link, .back a, .contents a, .next-lesson a')) {
      if (!isShown(control) || control.matches(':disabled')) continue;
      const box = (control.closest('.field-box') ?? control).getBoundingClientRect(); // a tap on the box goes to its field
      // Some small words have a bigger, invisible area around them.
      const around = getComputedStyle(control, '::before');
      const extra = around.content !== 'none' && around.position === 'absolute' ? -2 * Math.min(0, parseFloat(around.top)) : 0;
      if (box.width + extra < LEAST - 0.5 || box.height + extra < LEAST - 0.5) found.add(`${name(control)} is too small for a finger (${Math.round(box.width + extra)} x ${Math.round(box.height + extra)})`);
    }

    const texts = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (texts.nextNode()) {
      const parent = texts.currentNode.parentElement!;
      if (!texts.currentNode.textContent!.trim() || parent.closest('script, style, noscript, .map-stage') || !isShown(parent)) continue;
      const range = document.createRange();
      range.selectNodeContents(texts.currentNode);
      for (const box of range.getClientRects()) {
        // A text may go outside of a box that scrolls, but not outside of a box that cuts.
        for (let around: Element | null = parent; around; around = around.parentElement) {
          const { overflowX } = getComputedStyle(around);
          if (overflowX === 'auto' || overflowX === 'scroll') break;
          const edge = around === document.documentElement ? { left: 0, right: width } : around.getBoundingClientRect();
          const cuts = around === document.documentElement || overflowX !== 'visible';
          if (cuts && (box.left < edge.left - 1 || box.right > edge.right + 1)) found.add(`the text ${name(parent)} is cut off`);
        }
      }
    }
    return [...found];
  });
