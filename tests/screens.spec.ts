// Every page on every screen: nothing scrolls sideways, nothing is cut off,
// and every control is big enough for a finger.

import { openAllBlocks, Report, setTheme, SIZES, test, THEMES, whatDoesNotFit } from './helpers.ts';
import { PAGES } from './pages.ts';

for (const address of [...PAGES, '404.html']) {
  test(`/${address} fits every screen`, async ({ page }) => {
    await page.goto(address);
    await openAllBlocks(page);
    const report = new Report();
    for (const [width, height] of SIZES) {
      await page.setViewportSize({ width, height });
      for (const theme of THEMES) {
        await setTheme(page, theme);
        report.add(`${width} x ${height} ${theme}`, await whatDoesNotFit(page));
      }
    }
    report.expectNothing();
  });
}
