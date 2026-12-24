// My marks: which lessons I read, and which I know. Only this browser keeps them.
// The key has a version. If the form ever changes, a new version can still read the old one.

import type { Progress } from '../pages/parts.ts';
import type { Marks } from '../pages/start.ts';
import { read, write } from './storage.ts';

const KEY = 'rts-progress-v1';
const ID = /^[a-z0-9-]+$/;

const isProgress = (value: unknown): value is Progress => value === 'read' || value === 'known';

/** Keeps only real marks, so a damaged value can never break the site. */
function clean(value: unknown): Marks {
  if (typeof value !== 'object' || value === null) return {};
  return Object.fromEntries(Object.entries(value).filter(([id, state]) => ID.test(id) && isProgress(state)));
}

export function getMarks(): Marks {
  try {
    return clean(JSON.parse(read(KEY) ?? '{}'));
  } catch {
    return {};
  }
}

const listeners: (() => void)[] = [];

/** Runs now, and again after every change, also when the change comes from another tab. */
export function onMarks(listener: () => void): void {
  listeners.push(listener);
  listener();
}

const tellAll = (): void => listeners.forEach((listener) => listener());

export function setMarks(marks: Marks): void {
  write(KEY, JSON.stringify(clean(marks)));
  tellAll();
}

export function setMark(id: string, state: Progress | undefined): void {
  const marks = getMarks();
  if (state) marks[id] = state;
  else delete marks[id];
  setMarks(marks);
}

addEventListener('storage', (event) => {
  if (event.key === KEY) tellAll();
});
// The Back button can show an old copy of a page. Then the marks may be old too.
addEventListener('pageshow', (event) => {
  if (event.persisted) tellAll();
});

// --- Backup: move the marks to another device --------------------------------
// The code looks like this:  rts1;known=docker,npm;read=zshrc;end
// The word "end" shows that nothing was lost on the way.

export function marksToCode(marks: Marks): string {
  const ids = (state: Progress) => Object.keys(marks).filter((id) => marks[id] === state).sort().join(',');
  return `rts1;known=${ids('known')};read=${ids('read')};end`;
}

/** Returns null when the text is not a complete code. */
export function codeToMarks(text: string): Marks | null {
  const match = /^rts1;known=([a-z0-9,-]*);read=([a-z0-9,-]*);end$/.exec(text.replace(/\s+/g, ''));
  if (!match) return null;
  const marks: Marks = {};
  for (const id of match[2]!.split(',')) if (id) marks[id] = 'read';
  for (const id of match[1]!.split(',')) if (id) marks[id] = 'known';
  return clean(marks);
}
