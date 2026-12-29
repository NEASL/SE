// An automatic accessibility test (axe) of every page, in both themes.
// The pages that change after a tap are tested in those states too.

import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { expect, type Page } from '@playwright/test';
import { PLAYGROUND, SEQUENCE } from './demo.ts';
import { openAllBlocks, openDemo, Report, setTheme, test, THEMES } from './helpers.ts';
import { LESSONS, MODEL, PAGES } from './pages.ts';

const axe = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');

async function problemsOn(page: Page): Promise<string[]> {
  await page.evaluate(axe);
  return page.evaluate(async () => {
    const { violations } = await (window as any).axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] });
    // axe does not know "overflow: clip". So it also measures the buttons of the map that are outside of the screen, where nobody can see them or tap on them.
    const isCutOff = (element: Element): boolean => {
      const own = element.getBoundingClientRect();
      for (let around = element.parentElement; around; around = around.parentElement) {
        const { left, top, right, bottom } = around.getBoundingClientRect();
        if (getComputedStyle(around).overflow === 'clip' && (own.right <= left || own.left >= right || own.bottom <= top || own.top >= bottom)) return true;
      }
      return false;
    };
    const isReal = (rule: any, node: any): boolean => rule.id !== 'target-size' || !isCutOff(document.querySelector(node.target.at(-1))!);
    return violations.flatMap((rule: any) => rule.nodes.filter((node: any) => isReal(rule, node)).slice(0, 3).map((node: any) => `${rule.help}: ${node.target.join(' ')}`));
  });
}

type State = { name: string; address: string; act?: (page: Page) => Promise<unknown> };

const search = (words: string) => async (page: Page) => {
  await page.locator('[data-search] input').fill(words);
  await expect(page.locator('[data-search-results]')).toBeVisible();
};

const STATES: State[] = [
  ...[...PAGES, '404.html'].map((address) => ({ name: `/${address}`, address, act: openAllBlocks })),
  { name: 'search with results', address: 'lessons/', act: search('a') },
  { name: 'search without results', address: 'terms/', act: search('xyzxyz') },
  { name: 'map with a card', address: `map/#${LESSONS[0]}` },
  { name: 'map from close by', address: 'map/', act: async (page) => { for (let i = 0; i < 4; i += 1) await page.locator('[data-zoom=in]').click(); } },
  { name: 'map as a list', address: 'map/#list' },
  { name: 'a word with its meaning', address: `lessons/${LESSONS[0]}/`, act: (page) => page.locator('.term').first().click() },
  { name: 'a sequence', address: MODEL, act: (page) => openDemo(page, SEQUENCE) },
  { name: 'a sequence that plays', address: MODEL, act: async (page) => { await openDemo(page, SEQUENCE); await page.locator('[data-play]').click(); } },
  { name: 'every kind of control', address: MODEL, act: (page) => openDemo(page, PLAYGROUND) },
  { name: 'a lesson that I know', address: `lessons/${LESSONS[0]}/`, act: (page) => page.locator('[data-set=known]').click() },
];

for (const [width, height] of [[390, 844], [1180, 820]] as const) {
  for (const { name, address, act } of STATES) {
    test(`everyone can use: ${name} (${width} px)`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.goto(address);
      await act?.(page);
      const report = new Report();
      for (const theme of THEMES) {
        await setTheme(page, theme);
        report.add(theme, await problemsOn(page));
      }
      report.expectNothing();
    });
  }
}

test('the test finds buttons without enough room, but only those that somebody can see', async ({ page }) => {
  const problemsAt = async (top: number): Promise<string> => {
    const button = (name: string, left: number) => `<button style="position: absolute; top: ${top}px; left: ${left}px; width: 12px; height: 12px; padding: 0">${name}</button>`;
    await page.setContent(`<!doctype html><html lang="en"><title>Demo</title><main><h1>Demo</h1><div style="position: relative; height: 100px; overflow: clip">${button('a', 0)}${button('b', 13)}</div></main></html>`);
    return (await problemsOn(page)).join();
  };
  expect(await problemsAt(40), 'in the middle').toContain('touch targets');
  expect(await problemsAt(-6), 'half cut off').toContain('touch targets');
  expect(await problemsAt(-20), 'completely cut off').toBe('');
});
