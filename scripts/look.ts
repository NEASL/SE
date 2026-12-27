// Takes pictures of a page on a phone, a tablet and a computer, dark and light. So you see your work like the reader does.
//
//   npm run look -- lessons/docker/                               the first screen of the page
//   npm run look -- lessons/docker/ "#see-it"                     only one part of the page
//   npm run look -- lessons/docker/ "#see-it" "Build an image"    the same, after a tap on these buttons
//   npm run look -- lessons/docker/ "#see-it" "Copies = 7"        the same, with 7 on the slider "Copies". This also fills a field
//
// Run "npm run build" first. The pictures go to .cache/look/, and never into the repo.

import { mkdirSync, rmSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { KEYS } from '../site/scripts/storage.ts';
import { launchOptions } from './browser.ts';
import { serve } from './serve.ts';

const SIZES = [[320, 640], [820, 1180], [1440, 900]] as const;
const OUT = '.cache/look';

const [address = '', part, ...taps] = process.argv.slice(2);
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });

const site = await serve(4200);
const browser = await chromium.launch(launchOptions);

async function takePicture(width: number, height: number, theme: string): Promise<{ name: string; image: Buffer; isLong: boolean }> {
  const page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce' });
  page.setDefaultTimeout(4000);
  await page.addInitScript(([key, name]) => localStorage.setItem(key!, name!), [KEYS.theme, theme]);
  const answer = await page.goto(site + address);
  if (!answer?.ok()) throw new Error(`There is no page "${address}". Did you build the site?`);
  await page.evaluate(() => document.fonts.ready);
  // A picture cannot play. So without a tap, a sequence shows all its steps below each other, like on paper.
  const isLong = !!part && taps.length === 0 && (await page.locator(part).locator('[data-sequence]').count()) > 0;
  if (isLong) await page.evaluate(() => document.documentElement.classList.remove('js'));
  if (part) await page.evaluate(() => { document.querySelector<HTMLElement>('.header')!.style.visibility = 'hidden'; }); // or it would cover a part of the picture
  for (const tap of taps) {
    const [label, value] = tap.split(' = ');
    await (value === undefined ? page.getByRole('button', { name: tap, exact: true }).click() : page.getByLabel(label!).fill(value));
  }
  await page.waitForTimeout(150);
  const name = `${width}-${theme}.png`;
  const path = `${OUT}/${name}`;
  const image = await (part ? page.locator(part).first().screenshot({ path }) : page.screenshot({ path }));
  await page.close();
  return { name, image, isLong };
}

const pictures = await Promise.all(['dark', 'light'].flatMap((theme) => SIZES.map(([width, height]) => takePicture(width, height, theme)))).catch((error: Error) => {
  console.error(`No picture. ${error.message.startsWith('There') ? error.message : 'This page does not have the part or the button that you named.'}`);
  process.exit(1);
});

// All six in one picture, so one look is enough. Long ones stand next to each other, so their words stay big enough to read.
const columns = pictures.some(({ isLong }) => isLong) ? pictures.length : SIZES.length;
const sheet = await browser.newPage({ viewport: { width: 2700, height: 1000 } });
await sheet.setContent(`<body style="display: inline-grid; grid-template-columns: repeat(${columns}, auto); gap: 12px; margin: 0; padding: 12px; background: gray">
${pictures.map(({ image }) => `<img src="data:image/png;base64,${image.toString('base64')}">`).join('')}</body>`);
await sheet.locator('body').screenshot({ path: `${OUT}/all.png` });
await browser.close();

console.log(`All in one: ${OUT}/all.png\nOne by one: ${pictures.map(({ name }) => name).join(', ')}`);
process.exit(0); // also stops the server
