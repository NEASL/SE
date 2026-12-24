// Runs on every page. It starts only the things that this page has.

import { setUpCopyButtons } from './copy.ts';
import { setUpLesson, setUpSeeIt, setUpTerms } from './lesson.ts';
import { setUpLists } from './lists.ts';
import { setUpStart } from './start.ts';
import { KEYS, write } from './storage.ts';

const root = document.documentElement;
const base = document.body.dataset.base!;

function setUpTheme(): void {
  const button = document.querySelector<HTMLElement>('[data-theme-button]')!;
  const describe = () => button.setAttribute('aria-label', root.dataset.theme === 'dark' ? 'Switch to light' : 'Switch to dark');
  describe();
  button.addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    write(KEYS.theme, root.dataset.theme);
    const colour = getComputedStyle(root).getPropertyValue('--bg').trim();
    document.querySelector<HTMLMetaElement>('meta[name=theme-color]')!.content = colour;
    describe();
  });
}

/** After a tap on a link inside the site, the focus goes to the new title, so a screen reader reads it. */
function focusTitle(): void {
  const [visit] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
  const cameFromHere = document.referrer.startsWith(location.origin + base);
  if (cameFromHere && visit?.type === 'navigate' && !location.hash) {
    document.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true });
  }
}

function setUpKeys(): void {
  addEventListener('keydown', (event) => {
    const isTyping = (event.target as Element).closest?.('input, textarea, select');
    if (event.key !== '/' || isTyping || event.ctrlKey || event.metaKey || event.altKey) return;
    event.preventDefault();
    const search = document.querySelector<HTMLInputElement>('[data-search] input');
    if (search) search.focus();
    else location.href = `${base}lessons/#search`;
  });
}

/** On paper every closed block is open. */
function setUpPrint(): void {
  let opened: HTMLDetailsElement[] = [];
  addEventListener('beforeprint', () => {
    opened = [...document.querySelectorAll<HTMLDetailsElement>('main details:not([open])')];
    opened.forEach((block) => { block.open = true; });
  });
  addEventListener('afterprint', () => opened.forEach((block) => { block.open = false; }));
}

setUpTheme();
setUpKeys();
setUpPrint();
setUpCopyButtons();
setUpTerms();
focusTitle();

const progressView = document.querySelector<HTMLElement>('[data-progress-view]');
if (progressView) setUpStart(progressView);

const lesson = document.querySelector<HTMLElement>('[data-lesson]');
if (lesson) setUpLesson(lesson);
setUpLists();

const seeIt = document.querySelector<HTMLElement>('[data-see-it]');
if (seeIt) void setUpSeeIt(seeIt);
