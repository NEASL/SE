// The drawings of the lesson about kinds of tests.
//
// The idea of "See it": a test finds a bug only in the parts that it runs, and only when it asks for it.
// The reader puts one of six real bugs into the order service, guesses which of three tests turns red, and runs them.
// Each bug gives another answer: one test, two of them, or none at all.
// A green test also says which kind of green it is: it never got to the broken line, or it did and asked for something else.
//
// Nothing here is written by hand. A very small shop in this file really runs, with its functions, its service and its page,
// and the three tests ask it. We made the same six changes in the real files, and the same tests turned red.
// The times are from there too: Node.js 26, and Chromium 159 without a window.

import { html, raw, type Html } from '../../../../site/html.ts';
import { figure, lines, part, parts, seeIt, stack, table, tapBox } from '../../../../site/viz/kit.ts';

// --- A very small shop ------------------------------------------------------------------

type Item = { id: string; cents: number };
type Order = { id: number; drink: string; cents: number };

/** Every place where a bug can be. */
type Shop = {
  euros: (cents: number) => string;
  menu: Item[];
  /** Does the service put a new order on its list? */
  keeps: boolean;
  /** The class of the button for the latte. The script of the page looks for "order". */
  buttonClass: string;
};

const GOOD: Shop = {
  euros: (cents) => (cents / 100).toFixed(2),
  menu: [{ id: 'espresso', cents: 220 }, { id: 'cappuccino', cents: 320 }, { id: 'latte', cents: 350 }, { id: 'tea', cents: 280 }],
  keeps: true,
  buttonClass: 'order',
};

const priceOf = (drink: string, menu: Item[]): number | undefined => menu.find(({ id }) => id === drink)?.cents;
const withPrice = (drink: string, change: Partial<Item>): Item[] => GOOD.menu.map((item) => (item.id === drink ? { ...item, ...change } : item));

/** The service: it takes an order, and gives back a number and the data. */
function startService({ menu, keeps }: Shop) {
  const orders: Order[] = [];
  return {
    orders,
    post(drink: string): { status: number; body: Partial<Order> } {
      const cents = priceOf(drink, menu);
      if (cents === undefined) return { status: 400, body: {} };
      const order = { id: orders.length + 1, drink, cents };
      if (keeps) orders.push(order);
      return { status: 201, body: order };
    },
  };
}

/** The page: a tap on a drink sends the order, and shows the answer. A button with the wrong class does nothing. */
function tapOn(drink: string, shop: Shop, service = startService(shop)): string {
  if (drink === 'latte' && shop.buttonClass !== 'order') return '';
  const { body } = service.post(drink);
  return `Your ${body.drink} is coming: ${shop.euros(body.cents ?? NaN)}`;
}

// --- The three tests ----------------------------------------------------------------------

type Kind = 'unit' | 'integration' | 'end-to-end';
const KINDS: Kind[] = ['unit', 'integration', 'end-to-end'];

function equal(is: unknown, right: unknown): void {
  if (is !== right) throw new Error(`${typeof is === 'string' ? `'${is}'` : is} !== ${typeof right === 'string' ? `'${right}'` : right}`);
}

const LATTE = 'Your latte is coming: 3.50';

const TESTS: Record<Kind, { name: string; asks: string; takes: string; run: (shop: Shop) => void }> = {
  unit: {
    name: 'Unit test',
    asks: 'priceOf and euros, with a menu of its own',
    takes: '1 ms',
    run: ({ euros }) => {
      equal(priceOf('latte', [{ id: 'latte', cents: 350 }]), 350);
      equal(euros(350), '3.50');
      equal(euros(205), '2.05');
    },
  },
  integration: {
    name: 'Integration test',
    asks: 'orders a latte at the service, and reads the list',
    takes: '60 ms',
    run: (shop) => {
      const service = startService(shop);
      equal(service.post('latte').status, 201);
      if (service.orders.length !== 1) throw new Error('the list is []');
    },
  },
  'end-to-end': {
    name: 'End-to-end test',
    asks: 'taps on Latte in a browser, and reads the text',
    takes: '250 ms',
    run: (shop) => {
      if (tapOn('latte', shop) !== LATTE) throw new Error(`Timeout 2000ms exceeded, waiting for '${LATTE}'`);
    },
  },
};

/** Runs a test on a shop. A red one has a message. And "used" says which parts of the shop the test got to, red or green. */
function run(kind: Kind, shop: Shop): { message?: string; used: Set<string> } {
  const used = new Set<string>();
  const watched = new Proxy(shop, {
    get: (parts, name: keyof Shop) => {
      used.add(name);
      return parts[name];
    },
  });
  try {
    TESTS[kind].run(watched);
    return { used };
  } catch (error) {
    return { message: (error as Error).message, used };
  }
}

// --- See it: six bugs -----------------------------------------------------------------------

type BugId = 'capital' | 'digit' | 'rare' | 'lost' | 'button' | 'price';

const BUGS: Record<BugId, { label: string; file: string; was: string; is: string; change: Partial<Shop>; why: string }> = {
  capital: {
    label: 'A capital letter',
    file: 'menu.json',
    was: '{ "id": "latte", "cents": 350 }',
    is: '{ "id": "Latte", "cents": 350 }',
    change: { menu: withPrice('latte', { id: 'Latte' }) },
    why: 'The unit test brings a small menu of its own, so it never opens the broken file.',
  },
  digit: {
    label: 'One digit less',
    file: 'euros.js, for the page',
    was: '(cents / 100).toFixed(2)',
    is: '(cents / 100).toFixed(1)',
    change: { euros: (cents) => (cents / 100).toFixed(1) },
    why: 'The service sends 350, and that is right. Only the page makes a text out of it, so the integration test never runs this line.',
  },
  rare: {
    label: 'A rare price',
    file: 'euros.js, for the page',
    was: '(cents / 100).toFixed(2)',
    is: "Math.floor(cents / 100) + '.' + cents % 100",
    change: { euros: (cents) => `${Math.floor(cents / 100)}.${cents % 100}` },
    why: 'The end-to-end test runs this line too, but only with 350. Today no drink costs 2.05, so no guest sees the bug before the next new price.',
  },
  lost: {
    label: 'A lost order',
    file: 'server.js',
    was: 'orders.push(order);',
    is: '',
    change: { keeps: false },
    why: 'The guest reads "Your latte is coming", and nobody makes it. The end-to-end test believes the page, as the guest does.',
  },
  button: {
    label: 'A dead button',
    file: 'index.html',
    was: '<button class="order">Latte</button>',
    is: '<button class="oder">Latte</button>',
    change: { buttonClass: 'oder' },
    why: 'The service is fine, but nobody asks it any more. Only a test that taps on the button can notice that.',
  },
  price: {
    label: 'A wrong price',
    file: 'menu.json',
    was: '{ "id": "tea", "cents": 280 }',
    is: '{ "id": "tea", "cents": 2800 }',
    change: { menu: withPrice('tea', { cents: 2800 }) },
    why: 'All three are green, and a tea costs 28.00. No test ever asked for the price of a tea.',
  },
};

type State = { bug: BugId; guess: Kind[]; hasRun: boolean };

const shopOf = ({ bug }: State): Shop => ({ ...GOOD, ...BUGS[bug].change });
const isRed = (kind: Kind, state: State): boolean => run(kind, shopOf(state)).message !== undefined;

function drawTest(kind: Kind, state: State): Html {
  const { name, asks, takes } = TESTS[kind];
  if (!state.hasRun) return tapBox({ label: name, note: asks, tap: ['guess', kind], isOn: state.guess.includes(kind) });
  const { message, used } = run(kind, shopOf(state));
  // A red end-to-end test waits to the end of its time limit.
  const time = message && kind === 'end-to-end' ? '2,240 ms' : takes;
  const getsThere = Object.keys(BUGS[state.bug].change).some((name) => used.has(name));
  const look = message ? 'v-red' : getsThere ? 'd-quiet' : 'd-dashed';
  const says = message ? html`<code>${message}</code>` : html`<span class="d-note">${getsThere ? 'gets to this line, but asks for something else' : 'never gets to this line'}</span>`;
  return html`<div class="d-box v-test ${look}"><span class="d-label">${name}: ${message ? 'red' : 'green'}</span><span>${time}</span>${says}</div>`;
}

/** What really happens in the shop, for the comparison with the tests. */
function drawTruth(shop: Shop): Html {
  const service = startService(shop);
  const latte = tapOn('latte', shop, service);
  const kitchen = service.orders.length;
  const cell = (text: string, isRight: boolean) => (isRight ? text : { text, look: 'warn' as const });
  const tea = tapOn('tea', shop);
  return table(
    ['In the shop', ''],
    ['Tap on Latte', cell(latte || 'nothing happens', latte === LATTE)],
    ['The kitchen gets', cell(kitchen === 1 ? '1 latte' : 'nothing', kitchen === 1)],
    ['Tap on Tea', cell(tea, tea === 'Your tea is coming: 2.80')],
  );
}

function explain(state: State): string {
  const { bug, guess, hasRun } = state;
  if (!hasRun) return guess.length === 0 ? 'Which tests turn red? Tap on each one that finds this bug, and then run them. Maybe it is none of them.' : 'Is this your guess? Then run the tests.';
  const wrong = KINDS.filter((kind) => guess.includes(kind) !== isRed(kind, state)).map((kind) => `the ${kind} test`);
  const others = wrong.length === KINDS.length ? 'all three tests' : wrong.join(' and ');
  return `${others ? `Your guess was different for ${others}.` : 'Your guess was right.'} ${BUGS[bug].why}`;
}

const put = (bug: BugId) => ({ label: BUGS[bug].label, on: (state: State) => state.bug === bug, tap: (): State => ({ bug, guess: [], hasRun: false }) });

export default seeIt<State>({
  kind: 'Break it',
  title: 'Six bugs, three tests',
  start: { bug: 'capital', guess: [], hasRun: false },
  draw: (state) => {
    const { file, was, is } = BUGS[state.bug];
    return parts(
      part(`The bug is in ${file}`, lines({ text: was, look: 'gone' }, is ? { text: is, look: 'now' } : { text: '(this line is missing)', look: 'now' })),
      part(state.hasRun ? 'What the tests say' : 'Your guess: which ones turn red?', stack(...KINDS.map((kind) => drawTest(kind, state)))),
      ...(state.hasRun ? [drawTruth(shopOf(state))] : []),
    );
  },
  words: explain,
  taps: {
    guess: (state, name) => ({ ...state, guess: KINDS.filter((kind) => (kind === name) !== state.guess.includes(kind)) }),
  },
  controls: [
    { label: 'Run the tests', on: ({ hasRun }) => hasRun, tap: (state) => ({ ...state, hasRun: !state.hasRun }) },
    { ask: 'Put another bug into the shop', choose: [put('capital'), put('digit'), put('rare'), put('lost'), put('button'), put('price')] },
  ],
});

// --- How it works: what runs in each test ------------------------------------------------------

/** The way of an order through the app, and which tests go through each part of it. */
const WAY: [part: string, runs: Kind[]][] = [
  ['Page, in a browser', ['end-to-end']],
  ['euros, for the page', ['unit', 'end-to-end']],
  ['Request', ['integration', 'end-to-end']],
  ['Service, menu.json', ['integration', 'end-to-end']],
  ['priceOf', ['unit', 'integration', 'end-to-end']],
];

/** One cell. The parts that run one after the other grow together to one bar, so the eye sees how far a test goes. */
function drawCell(kind: Kind, index: number): Html {
  const runs = (at: number): boolean => WAY[at]?.[1].includes(kind) ?? false;
  if (!runs(index)) return html`<td class="v-out">no</td>`;
  return html`<td class="v-runs${!runs(index - 1) && raw(' v-first')}${!runs(index + 1) && raw(' v-last')}">yes</td>`;
}

export const drawings = {
  inside: () =>
    figure(
      html`<table class="d-table v-way"><thead><tr>${['Does it run?', 'Unit', 'Integration', 'End-to-end'].map((name) => html`<th scope="col">${name}</th>`)}</tr></thead><tbody>${WAY.map(
        ([name], index) => html`<tr><th scope="row">${name}</th>${KINDS.map((kind) => drawCell(kind, index))}</tr>`,
      )}<tr><th scope="row">One green test</th>${KINDS.map((kind) => html`<td>${TESTS[kind].takes}</td>`)}</tr></tbody></table>`,
      'The unit test runs two functions, each one alone. The other two run everything from their start down to the price. A part that does not run cannot turn a test red.',
    ),
};
