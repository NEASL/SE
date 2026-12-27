// The drawings of the npm lesson.
//
// The idea of "See it": package.json asks for a range, so the day of the install decides what you get.
// Not even the exact version of Express helps, because Express asks for its own packages with a range too.
// The reader moves the day. A very small npm in this file works out the whole folder node_modules.

import { arrow, box, column, figure, group, lines, part, parts, seeIt, stack, table } from '../../../../site/viz/kit.ts';
import { html, type Html } from '../../../../site/html.ts';

// --- A small calculator for ranges ------------------------------------------------

/** From the first version that fits to the first one that is too new. Three numbers each, like [5, 2, 1]. */
type Span = { from: number[]; before: number[] };

const numbersOf = (version: string): number[] => version.split('.').map(Number);
const compare = (a: number[], b: number[]): number => a[0]! - b[0]! || a[1]! - b[1]! || a[2]! - b[2]!;
const full = (given: number[]): number[] => [...given, 0, 0, 0].slice(0, 3);
/** The first version after everything that begins with these numbers: after 5.2 comes 5.3.0. */
const after = (given: number[]): number[] => (given.length === 0 ? [Infinity, 0, 0] : full([...given.slice(0, -1), given.at(-1)! + 1]));

const ZERO = [0, 0, 0];
const END = [Infinity, 0, 0];
const ONE = /^(\^|~|>=|<=|>|<|=)?v?(0|[1-9]\d{0,9}|[xX*])(?:\.(0|[1-9]\d{0,9}|[xX*]))?(?:\.(0|[1-9]\d{0,9}|[xX*]))?$/;

/** One piece of a range, like ^5.2.1 or >=4. A number that is missing, or an x, means: any number. */
function spanOf(piece: string): Span | undefined {
  const [match, sign = '', ...rest] = ONE.exec(piece) ?? [];
  if (match === undefined) return undefined;
  const open = rest.findIndex((number) => number === undefined || /[xX*]/.test(number));
  const given = rest.slice(0, open < 0 ? 3 : open).map(Number);
  // The sign ^ keeps the first number that is not 0. The sign ~ keeps the first two.
  const main = given.findIndex((number) => number > 0);
  switch (sign) {
    case '^': return { from: full(given), before: after(given.slice(0, main < 0 ? given.length : main + 1)) };
    case '~': return { from: full(given), before: after(given.slice(0, 2)) };
    case '>=': return { from: full(given), before: END };
    case '<': return { from: ZERO, before: full(given) };
    case '>': return { from: after(given), before: END };
    case '<=': return { from: ZERO, before: after(given) };
    default: return { from: full(given), before: after(given) };
  }
}

/** All ways to fit into a range. One way is a list of spans, and a version must be in all of them. No range at all? Then undefined. */
function waysOf(range: string): Span[][] | undefined {
  const ways = range.split('||').map((way) => {
    const [, low, high] = /^\s*([\dxX*v.]+)\s+-\s+([\dxX*v.]+)\s*$/.exec(way) ?? [];
    const pieces = low && high ? [`>=${low}`, `<=${high}`] : way.replace(/(\^|~>?|>=|<=|>|<|=)\s+/g, '$1').replaceAll('~>', '~').split(/\s+/).filter(Boolean);
    return pieces.map(spanOf);
  });
  return ways.flat().includes(undefined) ? undefined : (ways as Span[][]);
}

const fits = (version: string, range: string): boolean =>
  (waysOf(range) ?? []).some((way) => way.every(({ from, before }) => compare(numbersOf(version), from) >= 0 && compare(numbersOf(version), before) < 0));

// --- A very small npm -------------------------------------------------------------

/**
 * A small copy of the npm registry: the 20 packages of Express that got a new version in 2026.
 * A line has the name, the versions with their day, and what these versions need. It is from "npm view".
 * Only versions that npm really takes on the 20th of a month are here.
 */
const REGISTRY = `
express | 5.2.1 2025-12-01 | body-parser@^2.2.1 content-disposition@^1.0.0 content-type@^1.0.5 encodeurl@^2.0.0 on-finished@^2.4.1 proxy-addr@^2.0.7 qs@^6.14.0 range-parser@^1.2.1 router@^2.2.0 type-is@^2.0.1
express | 5.3.0 2026-10-09 | body-parser@^2.3.0 content-disposition@^2.0.1 content-type@^2.0.0 encodeurl@^2.0.0 on-finished@^2.4.1 proxy-addr@^2.0.8 qs@^6.16.0 range-parser@^1.2.1 router@^2.2.0 type-is@^2.1.0
body-parser | 2.2.2 2026-01-07 | content-type@^1.0.5 iconv-lite@^0.7.0 on-finished@^2.4.1 qs@^6.14.1 type-is@^2.0.1
body-parser | 2.3.0 2026-06-15 | content-type@^2.0.0 iconv-lite@^0.7.2 on-finished@^2.4.1 qs@^6.15.2 type-is@^2.1.0
body-parser | 2.4.0 2026-10-22 | content-type@^2.1.0 iconv-lite@^0.7.3 on-finished@^2.4.1 qs@^6.16.1 type-is@^2.1.0
type-is | 2.0.1 2025-03-27 | content-type@^1.0.5 media-typer@^1.1.0
type-is | 2.1.0 2026-05-13 | content-type@^2.0.0 media-typer@^1.1.0
negotiator | 1.0.0 2024-08-31 |
negotiator | 1.1.0 2026-08-20 | content-type@^2.1.0
qs | 6.14.1 2025-12-29, 6.15.0 2026-02-15, 6.15.1 2026-04-08, 6.15.2 2026-05-16 | side-channel@^1.1.0
qs | 6.15.3 2026-06-24, 6.16.0 2026-08-29, 6.16.1 2026-10-14, 6.17.1 2026-10-28, 6.17.2 2026-12-10 | side-channel@^1.1.1
side-channel | 1.1.0 2024-12-11 | object-inspect@^1.13.3 side-channel-list@^1.0.0
side-channel | 1.1.1 2026-06-08 | object-inspect@^1.13.4 side-channel-list@^1.0.1
side-channel-list | 1.0.0 2024-12-10, 1.0.1 2026-04-08 | object-inspect@^1.13.3
router | 2.2.0 2025-03-27, 2.3.0 2026-11-17 | path-to-regexp@^8.0.0
content-disposition | 1.0.1 2025-11-18, 1.1.0 2026-04-07, 2.0.1 2026-05-28 |
content-type | 1.0.5 2023-01-29, 2.0.0 2026-05-11, 2.1.0 2026-08-13 |
encodeurl | 2.0.0 2024-03-29, 2.0.3 2026-11-12 |
es-object-atoms | 1.1.1 2025-01-15, 1.1.2 2026-05-22 |
hasown | 2.0.2 2024-03-10, 2.0.3 2026-04-17, 2.0.4 2026-05-28 |
iconv-lite | 0.7.2 2026-01-08, 0.7.3 2026-07-03 |
media-typer | 1.1.0 2019-04-25, 1.1.1 2026-07-23 |
object-inspect | 1.13.4 2025-02-05, 1.14.0 2026-11-18 |
on-finished | 2.4.1 2022-02-22, 2.4.2 2026-10-22 |
path-to-regexp | 8.3.0 2025-09-02, 8.4.2 2026-04-01 |
proxy-addr | 2.0.7 2021-06-01, 2.0.8 2026-09-15 |
range-parser | 1.2.1 2019-05-11, 1.3.0 2026-06-25 |`;

/** The 45 other packages had no new version in 2026 that fits. They always come along too, and they need some of the 20. */
const OTHERS = `
accepts bytes call-bind-apply-helpers call-bound cookie cookie-signature debug depd dunder-proto
ee-first es-define-property es-errors escape-html etag finalhandler forwarded fresh function-bind
get-intrinsic get-proto gopd has-symbols http-errors inherits ipaddr.js is-promise math-intrinsics
merge-descriptors mime-db mime-types ms once parseurl raw-body safer-buffer send
serve-static setprototypeof side-channel-map side-channel-weakmap statuses toidentifier unpipe vary wrappy`.trim().split(/\s+/);
const OTHERS_NEED = 'encodeurl@^2.0.0 es-object-atoms@^1.1.1 hasown@^2.0.2 iconv-lite@~0.7.0 negotiator@^1.0.0 object-inspect@^1.13.3 on-finished@^2.4.1 range-parser@^1.2.1';

type Need = { name: string; range: string };
type Release = { name: string; version: string; day: string; needs: Need[] };

const needsOf = (text: string): Need[] => text.split(' ').filter(Boolean).map((need) => ({ name: need.split('@')[0]!, range: need.split('@')[1]! }));
const RELEASES: Release[] = REGISTRY.trim().split('\n').flatMap((line) => {
  const [name, versions, needs] = line.split('|').map((piece) => piece.trim()) as [string, string, string];
  return versions.split(', ').map((one) => ({ name, version: one.split(' ')[0]!, day: one.split(' ')[1]!, needs: needsOf(needs) }));
});

/** The newest version that is out on this day and fits. */
const newest = (name: string, range: string, day: string): Release | undefined =>
  RELEASES.filter((release) => release.name === name && release.day < day && fits(release.version, range)).sort((a, b) => compare(numbersOf(b.version), numbersOf(a.version)))[0];

/**
 * What stands in node_modules after an install on this day: each folder with its version.
 * A package goes into the top folder. Is there another version already that does not fit? Then it goes inside the one that needs it.
 */
function install(express: string, day: string): Map<string, string> {
  const folders = new Map<string, string>();
  const waiting = [{ name: 'express', range: express, by: '' }, ...needsOf(OTHERS_NEED).map((need) => ({ ...need, by: '' }))];
  for (const { name, range, by } of waiting) {
    const atTop = folders.get(name);
    if (atTop && fits(atTop, range)) continue;
    const release = newest(name, range, day);
    if (!release) continue;
    const folder = atTop ? `${by}/${name}` : name;
    folders.set(folder, release.version);
    waiting.push(...release.needs.map((need) => ({ ...need, by: folder })));
  }
  return folders;
}

// --- See it: the same files, on another day ----------------------------------------

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const dayIn = (month: number): string => `2026-${String(month + 1).padStart(2, '0')}-20`;
const PACKAGES = [...OTHERS, ...new Set(RELEASES.map(({ name }) => name))].sort();

type State = { month: number; express: '^5.2.1' | '5.2.1'; withLock: boolean };

/** What your colleague has, and how it is different from what you installed in January. */
function compareLaptops({ month, express, withLock }: State) {
  const yours = install('^5.2.1', dayIn(0));
  const theirs = withLock ? yours : install(express, dayIn(month));
  const folders = [...PACKAGES, ...[...theirs.keys()].filter((folder) => folder.includes('/'))];
  const different = folders.filter((folder) => theirs.get(folder) !== yours.get(folder));
  const bodyParser = theirs.get('body-parser')!;
  // Since 2.3.0, body-parser does not accept the size "none" from our server.js any more.
  return { yours, theirs, folders, different, bodyParser, starts: !fits(bodyParser, '>=2.3.0') };
}

const squares = (folders: string[], different: string[]): Html =>
  html`<div class="v-folders" aria-hidden="true">${folders.map((folder) => html`<span class="v-folder${different.includes(folder) && ' v-different'}"></span>`)}</div>`;

export default seeIt<State>({
  kind: 'Find it',
  title: 'The same files, on another day',
  start: { month: 11, express: '^5.2.1', withLock: false },
  draw: (state) => {
    const { yours, theirs, folders, different, starts } = compareLaptops(state);
    const row = (name: string, label = name) => [label, yours.get(name)!, { text: theirs.get(name)!, look: theirs.get(name) === yours.get(name) ? 'quiet' as const : 'now' as const }];
    return parts(
      part(`The other laptop has ${folders.length} packages, and ${different.length === 0 ? 'all are' : `${different.length} are not`} the same as yours`, squares(folders, different)),
      table(['Installed in', MONTHS[0]!, MONTHS[state.month]!], row('express', `express ${state.express}`), row('body-parser')),
      part('npm start on the other laptop', lines(starts ? { text: 'Order service listens on port 3000', look: 'topic' } : { text: 'TypeError: option limit "none" is invalid', look: 'warn' })),
    );
  },
  words: (state) => {
    const { theirs, different, bodyParser, starts } = compareLaptops(state);
    if (state.withLock) return 'The lock file names the exact version of all 65 packages, and npm takes these. So the day does not matter any more, and the service starts.';
    if (different.length === 0) return 'You both installed on the same day, so you have the same 65 packages. That is luck, and not a rule.';
    if (starts) return `Express is still 5.2.1. But Express asks for its own packages with the sign ^ too, so npm takes newer versions. ${different.length === 1 ? 'Only one is' : `${different.length} are`} different so far, and the service still starts.`;
    if (state.express === '5.2.1') return `Your exact number is only for Express. Express itself asks for body-parser ^2.2.1, and so npm takes ${bodyParser}. The service does not start.`;
    if (theirs.get('express') === '5.2.1') return 'On 15 June, body-parser 2.3.0 came out, and Express allows it. It does not accept the size "none", so the service does not start.';
    return `The sign ^ also allows Express ${theirs.get('express')}, so npm takes it. ${different.length} packages are not the same as yours, and with one of them, the service does not start.`;
  },
  controls: [
    { ask: 'Day of the install', from: 0, to: 11, at: ({ month }) => month, says: ({ month }) => `20 ${MONTHS[month]}`, move: (state, month) => ({ ...state, month }) },
    {
      ask: 'In package.json, behind "express"',
      choose: (['^5.2.1', '5.2.1'] as const).map((express) => ({ label: express, tap: (state) => ({ ...state, express }), on: (state) => state.express === express })),
    },
    {
      ask: 'You also send package-lock.json',
      choose: [
        { label: 'No', tap: (state) => ({ ...state, withLock: false }), on: ({ withLock }) => !withLock },
        { label: 'Yes', tap: (state) => ({ ...state, withLock: true }), on: ({ withLock }) => withLock },
      ],
    },
  ],
});

// --- How it works: which versions does a range allow? ------------------------------

/** All versions of Express since 4.21.0. */
const EXPRESS = ['4.21.0', '4.21.1', '4.21.2', '4.22.0', '4.22.1', '4.22.2', '4.22.3', '5.0.0', '5.0.1', '5.1.0', '5.2.0', '5.2.1', '5.3.0'];

/** What a range means, in words. */
function meaningOf(range: string): string {
  if (range.includes('||')) return 'The sign || means "or", so it is enough when one side fits.';
  if (/^\s*[xX*]?\s*$/.test(range)) return 'This allows every version, also the next one that breaks your code.';
  const [, sign, main, middle, last] = /^\s*([~^]|>=|)\s*(\d+)(?:\.(\d+))?(?:\.(\d+))?(?:\.[xX*])*\s*$/.exec(range) ?? [];
  const version = [main, middle, last].filter((number) => number !== undefined).join('.');
  if (main === undefined) return 'Every rule in your line must be true.';
  if (sign === '>=') return `This allows ${version} and every newer version, also the next one that breaks your code.`;
  if (middle === undefined || (last === undefined && sign === '')) return `The rest can be any number, so every version that begins with ${version} fits.`;
  if (sign === '') return 'Without a sign, you allow this version and no other one.';
  if (sign === '~') return `The sign ~ keeps the first two numbers, so only repairs of ${main}.${middle} fit.`;
  if (main === '0') return 'With a 0 in front, the sign ^ is stricter, because the package is not finished yet.';
  return `The sign ^ keeps the first number: ${version} or newer, but not ${Number(main) + 1}.`;
}

const range = seeIt<{ range: string }>({
  kind: 'Type it',
  title: 'How far may npm go?',
  start: { range: '^5.0.1' },
  draw: ({ range }) => {
    const fitting = EXPRESS.filter((version) => fits(version, range));
    return group(...EXPRESS.map((version) => {
      if (version === fitting.at(-1)) return box({ label: version, note: 'npm takes it', look: 'now' });
      return fitting.includes(version) ? box({ label: version, note: 'fits', look: 'topic' }) : box({ label: version, look: 'dashed' });
    }));
  },
  words: ({ range }) => {
    if (!waysOf(range)) return 'This is not a range. npm would look for a version with this name, like latest.';
    const fitting = EXPRESS.filter((version) => fits(version, range));
    if (fitting.length === 0) return `${meaningOf(range)} None of these versions fits.`;
    return `${meaningOf(range)} npm takes ${fitting.at(-1)}${fitting.length > 1 ? ', the newest one that fits' : ''}.`;
  },
  controls: [
    { ask: 'In package.json, behind "express"', text: ({ range }) => range, type: (_, range) => ({ range }), tries: ['^5.0.1', '~5.0.1', '5.0.1', '4.x', '>=4.22', '>=4.22 <5.2'] },
  ],
});

// --- Still drawings in the text ----------------------------------------------------

export const drawings = {
  range,

  /** How it works: two files and one folder. */
  files: () => {
    const all = (...names: string[]) => group(...names.map((label) => box({ label })), box({ label: '62 more', look: 'dashed' }));
    return figure(
      column(
        box({ label: 'package.json', note: 'what you ask for', inside: group(box({ label: 'express ^5.3.0', look: 'topic' })) }),
        arrow('npm chooses'),
        box({ label: 'package-lock.json', note: 'what you got', inside: all('express 5.3.0', 'body-parser 2.4.0', 'qs 6.17.2') }),
        arrow('npm gets the code'),
        box({ label: 'node_modules', note: 'the code itself', inside: all('express/', 'body-parser/', 'qs/') }),
      ),
      'You ask for one package. The lock file has 65 exact versions, and there are 65 folders with code.',
    );
  },

  /** One level deeper: a second version goes inside the package that needs it. */
  folders: () =>
    figure(
      box({
        label: 'node_modules',
        inside: stack(
          box({ label: 'express 5.2.1', note: 'needs content-type ^1.0.5' }),
          box({ label: 'content-type 1.0.5', note: 'for express', look: 'topic' }),
          box({ label: 'body-parser 2.4.0', note: 'needs content-type ^2.1.0', inside: box({ label: 'node_modules', inside: box({ label: 'content-type 2.1.0', note: 'only for body-parser', look: 'now' }) }) }),
        ),
      }),
      'Both versions are there. Express finds the one at the top, and body-parser finds its own one first.',
    ),
};
