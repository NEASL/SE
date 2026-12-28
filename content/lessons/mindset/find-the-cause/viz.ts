// The drawings of the lesson about finding the cause of a bug.
//
// The idea of "See it": the cause is the first wrong value on the way, and a look in the middle throws half of the way out.
// The way of one order runs for real in this file, with one broken step. So every value in the drawing is calculated.

import { html, raw } from '../../../../site/html.ts';
import { bars, figure, lines, part, parts, seeIt } from '../../../../site/viz/kit.ts';

// --- One latte, from the tap to the report -------------------------------------------

type Order = { drink: string; cents: number; at: string };

/** One step of the way: what it does, how it can break, and why it broke then. */
type Step = { does: string; right: (value: any) => unknown; broken: (value: any) => unknown; why: string };

const MENU: Record<string, number> = { espresso: 220, cappuccino: 320, latte: 350, tea: 280 };
const NEW_YEARS_EVE = { month: 11, day: 31, time: '23:30' }; // a month begins at 0 here, as in JavaScript

const priceOf = (drink: string | undefined): number => MENU[drink ?? ''] ?? 0;
const dateOf = (month: number): string => `2026-${String(month).padStart(2, '0')}-${NEW_YEARS_EVE.day}T${NEW_YEARS_EVE.time}`;

const STEPS: Step[] = [
  {
    does: 'The page writes the request',
    right: (drink: string) => JSON.stringify({ drink }),
    broken: () => JSON.stringify({ drink: 'tea' }),
    why: 'Somebody copied the button for tea, and forgot to change the drink in it.',
  },
  {
    does: 'The service reads the request',
    right: (body: string) => JSON.parse(body).drink,
    broken: () => undefined,
    why: 'The request did not say that it is JSON, so the service never read it.',
  },
  {
    does: 'It looks up the price',
    right: (drink: string) => ({ drink, cents: priceOf(drink) }),
    broken: (drink: string) => ({ drink, cents: Math.floor(priceOf(drink) / 10) }),
    why: 'In the menu, somebody typed 35 cents, and not 350.',
  },
  {
    does: 'It saves the order with the time',
    right: (order: Order) => ({ ...order, at: dateOf(NEW_YEARS_EVE.month + 1) }),
    broken: (order: Order) => ({ ...order, at: dateOf(NEW_YEARS_EVE.month) }),
    why: 'In JavaScript, getMonth() begins at 0. So it gives 11 for December.',
  },
  {
    does: 'The report loads the orders',
    right: (order: Order) => [order],
    broken: () => [],
    why: 'It opened the file of the day before.',
  },
  {
    does: 'It keeps the orders of December',
    right: (orders: Order[]) => orders.filter(({ at }) => at.startsWith('2026-12')),
    broken: (orders: Order[]) => orders.filter(({ at }) => at <= '2026-12-31'),
    why: 'The line says "until 2026-12-31". For a computer, this ends when the last day begins.',
  },
  {
    does: 'It adds up the cents',
    right: (orders: Order[]) => orders.reduce((sum, { cents }) => sum + cents, 0),
    broken: (orders: Order[]) => orders.slice(1).reduce((sum, { cents }) => sum + cents, 0),
    why: 'The loop begins at 1, and the first order has the number 0.',
  },
  {
    does: 'It writes the number',
    right: (cents: number) => (cents / 100).toFixed(2),
    broken: (cents: number) => cents.toFixed(2),
    why: 'It shows cents as if they were whole coins.',
  },
];

/** The value after every step. One step can be broken. */
function run(broken?: number): string[] {
  let value: unknown = 'latte';
  return STEPS.map((step, index) => {
    value = index === broken ? step.broken(value) : step.right(value);
    return typeof value === 'string' ? value : (JSON.stringify(value) ?? 'undefined');
  });
}

const RIGHT = run();

// --- See it: find the first wrong value ------------------------------------------------

/** The broken step of each bug. The first ones show best that the number at the end does not tell you the cause. */
const BUGS = [5, 2, 1, 7, 4, 0, 6, 3];

type Search = { bug: number; looks: number[] };

/** Between which steps the first wrong value must be. Each look makes this part smaller. */
function placesLeft({ bug, looks }: Search): { from: number; to: number } {
  const values = run(BUGS[bug]);
  const isRight = (step: number) => values[step] === RIGHT[step];
  return {
    from: Math.max(-1, ...looks.filter(isRight)) + 1,
    to: Math.min(STEPS.length - 1, ...looks.filter((step) => !isRight(step))),
  };
}

const look = (search: Search, step: number): Search => (search.looks.includes(step) ? search : { ...search, looks: [...search.looks, step] });

const times = (count: number) => (count === 1 ? 'one look' : `${count} looks`);

const search = seeIt<Search>({
  kind: 'Find it',
  title: 'Which step breaks the value first?',
  start: { bug: 0, looks: [] },
  draw: (state) => {
    const values = run(BUGS[state.bug]);
    const { from, to } = placesLeft(state);
    return parts(
      part('A guest ordered one latte for 3.50', lines({ text: `Revenue in December: ${values.at(-1)}`, look: 'warn' })),
      part(
        'The way from the tap to the report',
        html`<div class="v-way">${STEPS.map(({ does }, step) => {
          const isLooked = state.looks.includes(step);
          const isRight = values[step] === RIGHT[step];
          const isPossible = step >= from && step <= to;
          const says = isLooked ? (isRight ? 'right' : 'wrong') : !isPossible ? '' : from === to ? 'here' : 'look';
          // Only the last wrong step says what it should be, so there is one pair of values to compare.
          return html`<button class="v-step${isPossible && raw(' v-possible')}${isLooked && !isRight && raw(' v-wrong')}" type="button" data-tap="look" data-value="${step}"><span class="v-does">${step + 1}. ${does}</span><span class="v-says">${says}</span>${isLooked && html`<span class="v-value">${values[step]}</span>`}${isLooked && !isRight && isPossible && html`<span class="v-expected">should be <span class="v-value">${RIGHT[step]}</span></span>`}</button>`;
        })}</div>`,
      ),
    );
  },
  words: (state) => {
    const { from, to } = placesLeft(state);
    const count = state.looks.length;
    if (from === to) return `Found with ${times(count)}: step ${from + 1}. ${STEPS[from]!.why}${count > 3 ? ' With a look in the middle each time, 3 are always enough.' : ''}`;
    if (count === 0) return 'Eight steps lie between the tap and the number, and one of them is broken. Tap on a step to see the value that comes out of it.';
    const last = state.looks.at(-1)!;
    const isRight = run(BUGS[state.bug])[last] === RIGHT[last];
    return `The value after step ${last + 1} is ${isRight ? 'right, so everything before it is fine' : 'wrong, so it broke here or before'}. After ${times(count)}, ${to - from + 1} places are left.`;
  },
  controls: [
    {
      label: 'Look in the middle',
      tap: (state) => {
        const { from, to } = placesLeft(state);
        return from === to ? state : look(state, Math.floor((from + to) / 2));
      },
    },
    { label: 'Next bug', tap: ({ bug }) => ({ bug: (bug + 1) % BUGS.length, looks: [] }) },
  ],
  taps: { look: (state, step) => look(state, Number(step)) },
});

export default search;

// --- One level deeper: how many looks ----------------------------------------------------

const looksFor = (steps: number): number => Math.ceil(Math.log2(steps));
const inWords = (count: number): string => String(count).replace(/\B(?=(\d{3})+$)/g, ',');

/** How long it takes when each look needs two minutes. */
function duration(looks: number): string {
  const minutes = looks * 2;
  if (minutes < 60) return `${minutes} minutes`;
  const hours = minutes / 60;
  if (hours < 48) return `${Math.round(hours)} hours`;
  return `${inWords(Math.round(hours / 24))} days`;
}

const halving = seeIt<{ power: number }>({
  kind: 'Slider',
  title: 'How many looks do you need?',
  start: { power: 10 },
  draw: ({ power }) => {
    const steps = 2 ** power;
    const all = steps - 1;
    return bars(
      all,
      { label: 'One after the other', value: all, says: `up to ${inWords(all)} looks, ${duration(all)}` },
      { label: 'In the middle each time', value: looksFor(steps), says: `${looksFor(steps)} looks, ${duration(looksFor(steps))}`, look: 'now' },
    );
  },
  words: ({ power }) =>
    power < 6
      ? 'With so few places, both ways are quick. Move the slider to the right, and watch what doubles.'
      : 'Two minutes for each look. When the places double, the first number doubles too, and the second one grows by one.',
  controls: [{ ask: 'Places', from: 3, to: 20, at: ({ power }) => power, says: ({ power }) => inWords(2 ** power), move: (_, power) => ({ power }) }],
});

// --- Drawings in the text ------------------------------------------------------------------

export const drawings = {
  halving,

  /** How it works: the three parts of an error. */
  'the-error': () =>
    figure(
      parts(
        part('What happened', lines({ text: "TypeError: Cannot read properties of undefined (reading 'cents')", look: 'topic' })),
        part('Where the program noticed it: line 17, sign 61', lines({ text: 'at server.js:17:61', look: 'topic' })),
        part('Who called this line. All of it is Express', lines({ text: 'at Layer.handleRequest (router/lib/layer.js:169:33)', look: 'quiet' }, { text: 'at next (router/lib/route.js:163:13)', look: 'quiet' }, { text: '...', look: 'quiet' })),
      ),
      'Read an error from the top. The first line with a file of your own is the place where you begin.',
    ),
};
