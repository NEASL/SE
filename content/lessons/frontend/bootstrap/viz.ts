// The drawings of the Bootstrap lesson.
//
// The idea of "See it": each class name has one rule in the file of Bootstrap, and the rule begins at one width.
// All these rules are equally exact, so the last one that counts wins. The reader types names, and moves the screen.
// The names of the widths, the rules and the page have one scale. So the right edge of the page cuts through the rules.

import { html, type Html } from '../../../../site/html.ts';
import { arrow, box, figure, lines, part, parts, row, screen, seeIt, tapBox } from '../../../../site/viz/kit.ts';

// --- The rules of Bootstrap 5.3.9 for the width of an order -----------------------------------

/** The letters in a name, and the width from which they count. */
const STEPS: Record<string, number> = { sm: 576, md: 768, lg: 992, xl: 1200, xxl: 1400 };
const COLUMNS = 12;

type Rule = { selector: string; from: number; columns: number };

/** This rule finds everything in a row, also without a name. */
const ROW: Rule = { selector: '.row > *', from: 0, columns: COLUMNS };

/** The rule behind a name: "col-md-4" begins at the step "md", and takes 4 columns. */
export function ruleOf(name: string): Rule | undefined {
  const [, step, columns] = /^col-(?:(sm|md|lg|xl|xxl)-)?([1-9]|1[0-2])$/.exec(name) ?? [];
  return columns ? { selector: `.${name}`, from: step ? STEPS[step]! : 0, columns: Number(columns) } : undefined;
}

/** All rules that find an order with these names, in the order of the file: first by step, then by number. */
export const rulesFor = (names: string[]): Rule[] =>
  [ROW, ...names.flatMap((name) => ruleOf(name) ?? []).sort((a, b) => a.from - b.from || a.columns - b.columns)];

/** Each selector has one class. So the last one that counts at this width wins. */
export const winnerAt = (width: number, rules: Rule[]): Rule => rules.filter(({ from }) => from <= width).at(-1)!;

const inOneRow = ({ columns }: Rule): number => Math.floor(COLUMNS / columns);

/** The real width of the card, with the spaces of "container-fluid" and "g-3". Its own space inside is 34 px, so it is never smaller. */
export const pixels = (width: number, { columns }: Rule): number => Math.max(34, Math.round(((width - 8) * columns) / COLUMNS - 16));

// --- See it: type the names, and move the screen -------------------------------------------------

type State = { names: string; width: number };

const [NARROWEST, WIDEST] = [320, 1600];
const DRINKS = ['Latte', 'Tea', 'Espresso', 'Latte', 'Cappuccino', 'Tea'];

const namesIn = (text: string): string[] => [...new Set(text.split(/\s+/).filter(Boolean))];
const place = (width: number): string => `${((100 * width) / WIDEST).toFixed(2)}%`;
const likeA = (width: number): string => (width < STEPS.sm! ? 'like a phone' : width < STEPS.lg! ? 'like a tablet' : width < STEPS.xxl! ? 'like a laptop' : 'like a big screen');

const drawSteps = (width: number): Html => {
  const now = Object.keys(STEPS).filter((step) => STEPS[step]! <= width).at(-1);
  return html`<svg class="v-steps" width="100%" aria-hidden="true" focusable="false">${Object.entries(STEPS).map(([step, from]) => html`<text class="v-step${step === now && ' v-step-now'}" x="${place(from)}" y="1em">${step}</text>`)}</svg>`;
};

const drawRule = (rule: Rule, winner: Rule, width: number): Html => {
  const [look, says] =
    rule === winner ? ['wins', `wins: ${rule.columns} of ${COLUMNS}`]
    : rule.from <= width ? ['loses', 'loses']
    : ['waits', `waits for ${rule.from} px`];
  return html`<div class="v-rule v-${look}"><span class="v-selector">${rule.selector}</span><span class="v-says">${says}</span><svg class="v-line" width="100%" height="8" aria-hidden="true" focusable="false"><rect class="v-rail" width="100%" height="8" rx="4"/><rect class="v-counts" x="${place(rule.from)}" width="${place(WIDEST - rule.from)}" height="8" rx="4"/></svg></div>`;
};

/** The page is as wide as the screen, on the same scale as the rules. The empty rest on its right gives it this width. */
const drawPage = (width: number, columns: number): Html =>
  html`<div class="v-width"><div class="v-page" aria-hidden="true">${DRINKS.map((drink, index) => html`<div class="v-of-${columns}"><div class="v-order"><span class="v-number">${index + 1}</span> <span class="v-drink">${drink}</span></div></div>`)}</div><svg class="v-rest" width="${place(WIDEST - width)}" height="1" aria-hidden="true" focusable="false"></svg></div>`;

/** Why a name does nothing here. */
export function strange(name: string): string {
  const short = name.length > 24 ? `${name.slice(0, 24)}...` : name;
  if (/["'<>={}]/.test(name)) return 'Type only the names, with spaces between them.';
  if (ruleOf(name.replace(/^\./, ''))) return `In your HTML, write ${short.slice(1)} without the dot, because the dot belongs to CSS.`;
  if (/^(?:sm|md|lg|xl|2xl):col-(?:[1-9]|1[0-2])$/.test(name)) return `Version 6 will write it like ${short}, but in 5.3 no rule has this name.`;
  if (/^col(?:-(?:sm|md|lg|xl|xxl))?(?:-auto)?$/.test(name)) return `This drawing needs a number, so it leaves out ${short}.`;
  if (/col/i.test(name) && /\d/.test(name) && !/^(?:row|column)-/.test(name)) return `No rule of Bootstrap has the name ${short}, and the browser does not tell you.`;
  return `This drawing knows only names like col-4 and col-md-4, so it leaves out ${short}.`;
}

/** One to three sentences: which rule wins, why, and what this means for the page. */
function explain({ names, width }: State): string {
  const list = namesIn(names);
  const known = list.filter(ruleOf);
  const unknown = list.find((name) => !ruleOf(name));
  const rules = rulesFor(known);
  const winner = winnerAt(width, rules);
  const count = rules.filter(({ from }) => from <= width).length;
  const share = inOneRow(winner) === 1 ? 'One order fills the row' : `${inOneRow(winner)} orders share one row`;
  const last = unknown ? ` ${strange(unknown)}` : '';

  if (list.length === 0) return 'Without a name, only the rule of the row finds the orders. It gives each one the whole width, on every screen.';
  if (known.length === 0) return `${strange(unknown!)} So only the rule of the row counts, and each order has the whole width.`;
  if (winner === ROW) return `${rules[1]!.selector} is in your HTML, but it waits for ${rules[1]!.from} px. Until then, the rule of the row gives each order the whole width.${last}`;
  if (count > 2) {
    const isLastName = `.${known.at(-1)}` === winner.selector;
    return `${count} rules count, and they are equally exact. So the last one in the file wins.${last || (isLastName ? ` ${share}.` : ' The order in your HTML does not matter.')}`;
  }
  if (winner.from === 0) return `${winner.selector} has no letters in the middle, so it counts on every screen. ${share}, and each is ${pixels(width, winner)} px wide.${last}`;
  return `From ${winner.from} px on, ${winner.selector} counts. It stands later in the file than the rule of the row, so it wins. ${unknown ? strange(unknown) : `${share}.`}`;
}

export default seeIt<State>({
  kind: 'Type it',
  title: 'Which rule gives an order its width?',
  start: { names: 'col-md-4', width: 390 },
  draw: ({ names, width }) => {
    const rules = rulesFor(namesIn(names));
    const winner = winnerAt(width, rules);
    return html`<span class="v-heading">The rules, in the order of the file</span><div class="v-scale">
<svg class="v-edge" width="100%" height="100%" aria-hidden="true" focusable="false"><line class="v-edge-line" x1="${place(width)}" x2="${place(width)}" y1="0" y2="100%"/></svg>
${drawSteps(width)}
<div class="v-rules">${rules.map((rule) => drawRule(rule, winner, width))}</div>
<span class="v-title">The page at ${width} px, ${likeA(width)}</span>
${drawPage(width, winner.columns)}
</div>`;
  },
  words: explain,
  controls: [
    {
      ask: 'The class names of each order',
      text: ({ names }) => names,
      type: (state, names) => ({ ...state, names }),
      tries: ['col-md-4', 'col-4', 'col-md-6 col-lg-4', 'col-lg-4 col-md-6', 'col-4-md'],
    },
    { ask: 'Width of the screen', from: NARROWEST, to: WIDEST, at: ({ width }) => width, says: ({ width }) => `${width} px`, move: (state, width) => ({ ...state, width }) },
  ],
});

// --- One level deeper: which lines make all five looks brown? ---------------------------------------

type Look = {
  name: string;
  /** What this look tells a person. */
  tells: string;
  /** The rule of Bootstrap that paints it, and the name of the value that this rule reads. */
  rule: string;
  reads: string;
  style: string;
};

export const LOOKS: Look[] = [
  { name: 'At rest', tells: 'this is a button', rule: '.btn', reads: '--bs-btn-bg', style: 'rest' },
  { name: 'Under the mouse', tells: 'you can press here', rule: '.btn:hover', reads: '--bs-btn-hover-bg', style: 'mouse' },
  { name: 'Pressed', tells: 'the press arrived', rule: '.btn:active', reads: '--bs-btn-active-bg', style: 'pressed' },
  { name: 'Reached with Tab', tells: 'Enter works here', rule: '.btn:focus-visible', reads: '--bs-btn-hover-bg', style: 'tab' },
  { name: 'Switched off', tells: 'not now', rule: '.btn:disabled', reads: '--bs-btn-disabled-bg', style: 'off' },
];

/** What the reader can write into kitchen.css. The first one stands in ":root", and the others in ".btn-primary". */
export const LINES = ['--bs-primary', 'background', '--bs-btn-bg', '--bs-btn-hover-bg', '--bs-btn-active-bg', '--bs-btn-disabled-bg'];

/** How exact a selector is. Here it is enough to count classes, and moments like ":hover". */
const strength = (selector: string): number => selector.match(/[.:]/g)!.length;

/** Your own background beats a rule that is not more exact. In every other look, the rule of Bootstrap asks for its value. */
export const isBrown = ({ rule, reads }: Look, written: string[]): boolean =>
  written.includes(reads) || (written.includes('background') && strength('.btn-primary') >= strength(rule));

const paint = (style: string, colour: 'blue' | 'brown', text: string): Html => html`<span class="v-btn v-${style} v-${colour}">${text}</span>`;
const readersOf = (line: string): Look[] => LOOKS.filter(({ reads }) => reads === line);

type File = { written: string[]; last: string };

/** Each line has a note from the start, so no box grows under the finger. */
const noteFor = (line: string, written: string[]): string => {
  if (!written.includes(line)) return 'not in your file';
  if (line === 'background') return 'in your file, a rule of your own';
  const readers = readersOf(line).length;
  return `in your file, and ${readers === 0 ? 'no rule reads it' : readers === 1 ? '1 rule reads it' : `${readers} rules read it`}`;
};

function aboutLines({ written, last }: File): string {
  const brown = LOOKS.filter((look) => isBrown(look, written)).length;
  const count = `${brown} of 5 looks ${brown === 1 ? 'is' : 'are'} brown now.`;
  if (last === '') return 'All five looks are blue. Tap on a line to write it into your file, and see what turns brown.';
  if (!written.includes(last)) return `You took the line out again. ${count}`;
  if (last === '--bs-primary') return 'It has the perfect name, and nothing happens. No rule in the whole file reads it.';
  if (brown === 5 && !written.includes('background')) return 'All five looks are brown, with four values. You wrote no rule against Bootstrap, and its own rules did the work.';
  if (brown === 5) return written.includes('--bs-btn-bg') ? 'All five looks are brown, and the four values do all the work. So you can take your own rule out again.' : 'All five looks are brown. But now your own rule and three values share one job.';
  if (last === 'background') return `Your rule wins only at rest. For every other look, Bootstrap has a more exact rule. ${count}`;
  const readers = readersOf(last);
  return `${readers.length === 2 ? `Two rules read this value: ${readers[0]!.rule} and ${readers[1]!.rule}` : `The rule ${readers[0]!.rule} reads this value`}. ${count}`;
}

const paintIt = seeIt<File>({
  kind: 'Build it',
  title: 'Which lines make every look brown?',
  start: { written: [], last: '' },
  draw: ({ written }) =>
    html`<div class="v-two">${[
      part(
        'The five looks, and the rule that paints each one',
        html`<div class="v-looks">${LOOKS.map((look) => {
          const colour = isBrown(look, written) ? 'brown' : 'blue';
          return html`${paint(look.style, colour, colour)}<span class="v-look"><span class="d-label">${look.name}</span><span class="v-code">${look.rule}</span></span>`;
        })}</div>`,
      ),
      part('Lines for kitchen.css, each one with a brown', html`<div class="v-lines">${LINES.map((line) => tapBox({ label: line, note: noteFor(line, written), tap: ['line', line], isOn: written.includes(line) }))}</div>`),
    ]}</div>`,
  words: aboutLines,
  taps: { line: ({ written }, line) => ({ written: written.includes(line) ? written.filter((one) => one !== line) : [...written, line], last: line }) },
  controls: [],
});

// --- Drawings in the text -------------------------------------------------------------------------------

export const drawings = {
  paint: paintIt,

  /** The problem: one button has five looks, and each one tells something. */
  'five-looks': () =>
    figure(
      html`<div class="v-looks">${LOOKS.map(({ name, tells, style }) => html`${paint(style, 'brown', 'Ready')}<span class="v-look"><span class="d-label">${name}</span><span class="d-note">${tells}</span></span>`)}</div>`,
      'Most people think only of the first look. The other four tell the kitchen what is happening.',
    ),

  /** How it works: two names, two rules, one button. */
  'one-button': () =>
    figure(
      parts(
        part('One line of index.html, with two names', lines('<button class="btn btn-primary">')),
        arrow('each name has its rules'),
        part('Rules of bootstrap.css', row(box({ label: '.btn', note: 'shape, space, letters', look: 'topic' }), box({ label: '.btn-primary', note: 'only the colours', look: 'topic' }))),
        arrow(),
        part('What you see', screen('kitchen-screen/index.html', html`<div>${paint('rest', 'blue', 'Order 1 is ready')}</div>`)),
      ),
      'You wrote no CSS for this button. Only the two names connect it with the file of Bootstrap.',
    ),

  /** The example: the finished page. The drawing has one column on a phone, and three when there is room, like the page. */
  'kitchen-screen': () =>
    figure(
      screen(
        'kitchen-screen/index.html',
        html`<span class="v-big">Kitchen</span><div class="v-cards">${['Latte', 'Tea', 'Espresso'].map((drink, index) => html`<div class="v-card"><span class="v-big">${drink}</span>${paint('rest', 'brown', `Order ${index + 1} is ready`)}</div>`)}</div>`,
      ),
      'The finished page. This drawing follows your screen too: a phone shows one order in a row, and a laptop three.',
    ),
};
