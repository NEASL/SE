// The drawings of the lesson about HTML and CSS.
//
// The idea of "See it": a selector is a query that finds elements in a tree.
// Finding the button is not enough. When two rules find it, three numbers decide, and only then the order.
// The reader types any selector. A small engine in this file finds the elements, and lets the two rules meet.

import { html, raw, type Html } from '../../../../site/html.ts';
import { arrow, box, figure, group, lines, part, parts, screen, seeIt, sequence } from '../../../../site/viz/kit.ts';

// --- The menu page, as a tree --------------------------------------------------------

type Element = { name: string; kind: string; id: string | undefined; classes: string[]; text: string; inside: Element[] };

/** An element, from a short name like "button.order". The developer tools of the browser write it in the same way. */
const element = (name: string, text = '', ...inside: Element[]): Element => ({
  name,
  kind: /^\w+/.exec(name)![0],
  id: /#(\w+)/.exec(name)?.[1],
  classes: [...name.matchAll(/\.(\w+)/g)].map((found) => found[1]!),
  text,
  inside,
});

const DRINKS = { Espresso: '2.20', Cappuccino: '3.20', Latte: '3.50', Tea: '2.80' };
const BODY = element(
  'body',
  '',
  element('h1', 'Order a drink'),
  element('ul#menu', '', ...Object.entries(DRINKS).map(([drink, price]) => element('li', price, element('button.order', drink)))),
  element('button', 'Help'),
);
/** The part above the body is also in the tree. The drawing does not show it, but "html > body" must find something. */
const PAGE = element('html', '', element('head', '', element('meta'), element('meta'), element('title'), element('link')), BODY);

const parentOf = new Map<Element, Element>();
const withAllInside = (one: Element): Element[] => [
  one,
  ...one.inside.flatMap((child) => {
    parentOf.set(child, one);
    return withAllInside(child);
  }),
];
const ALL = withAllInside(PAGE);
const SHOWN = withAllInside(BODY);

// --- A very small selector engine ------------------------------------------------------

/** How exact a selector is: how many ids, how many classes, how many kinds of elements. */
type Numbers = [ids: number, classes: number, kinds: number];
type Test = { fits: (one: Element) => boolean; numbers: Numbers };
/** "li > button" has two steps. The link says how a step hangs on the one before it. */
type Step = { link: string; tests: Test[] };
type Selector = Step[];

/** Real CSS that this small engine does not have. */
class NotHere extends Error {}
/** Text that is not a selector at all. */
class Broken extends Error {}

/** The first number that is different decides, from left to right. Below 0 means that "a" is weaker. */
const compare = (a: Numbers, b: Numbers): number => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
const add = (all: Numbers[]): Numbers => all.reduce<Numbers>((sum, one) => [sum[0] + one[0], sum[1] + one[1], sum[2] + one[2]], [0, 0, 0]);
const numbersOf = (selector: Selector): Numbers => add(selector.flatMap(({ tests }) => tests.map(({ numbers }) => numbers)));
const strongest = (all: Selector[]): Numbers => all.map(numbersOf).reduce((best, next) => (compare(next, best) > 0 ? next : best), [0, 0, 0]);

const siblings = (one: Element): Element[] => parentOf.get(one)?.inside ?? [one];
const parentsOf = (one: Element): Element[] => { const parent = parentOf.get(one); return parent ? [parent, ...parentsOf(parent)] : []; };
const before = (one: Element): Element[] => siblings(one).slice(0, siblings(one).indexOf(one)).reverse();

const NEAR: Record<string, (one: Element) => Element[]> = {
  ' ': parentsOf,
  '>': (one) => parentsOf(one).slice(0, 1),
  '+': (one) => before(one).slice(0, 1),
  '~': before,
};

/** It reads from right to left, like a browser: first the element itself, and then what is around it. */
const fits = (one: Element, selector: Selector): boolean => {
  const step = selector.at(-1)!;
  const rest = selector.slice(0, -1);
  return step.tests.every((test) => test.fits(one)) && (rest.length === 0 || NEAR[step.link]!(one).some((other) => fits(other, rest)));
};

const NAME = '(?:--|-?[a-z_\\u0080-\\u{10ffff}])[\\w\\u0080-\\u{10ffff}-]*';
const PLACES: Record<string, (one: Element) => boolean> = {
  'first-child': (one) => siblings(one)[0] === one,
  'last-child': (one) => siblings(one).at(-1) === one,
  'only-child': (one) => siblings(one).length === 1,
  // Nobody has the mouse or the keyboard on this page, so these are true for no element.
  hover: () => false,
  focus: () => false,
  active: () => false,
};

/** Reads the text of a selector, piece by piece. A comma is between two selectors that share one rule. */
function read(text: string): Selector[] {
  let rest = text.trim();
  const take = (pattern: string): string | undefined => {
    const found = new RegExp(`^(?:${pattern})`, 'iu').exec(rest)?.[0];
    if (found !== undefined) rest = rest.slice(found.length);
    return found;
  };
  const stop = (): never => {
    const known = /^(?:[[&|\\]|::?[a-z-]+|\/\*)/i.exec(rest)?.[0];
    throw known ? new NotHere(known) : new Broken();
  };

  const list = (): Selector[] => {
    const all = [selector()];
    while (take('\\s*,\\s*')) all.push(selector());
    return all;
  };
  const selector = (): Selector => {
    const steps: Selector = [{ link: '', tests: tests() }];
    for (let link = take('\\s*[>+~]\\s*|\\s+(?![\\s,)])'); link; link = take('\\s*[>+~]\\s*|\\s+(?![\\s,)])')) steps.push({ link: link.trim() || ' ', tests: tests() });
    return steps;
  };
  const tests = (): Test[] => {
    const all: Test[] = [];
    const kind = take(`\\*|${NAME}`)?.toLowerCase();
    if (kind) all.push({ fits: (one) => kind === '*' || one.kind === kind, numbers: [0, 0, kind === '*' ? 0 : 1] });
    for (let sign = take('[.#]|:(?=[a-z-])'); sign; sign = take('[.#]|:(?=[a-z-])')) all.push(test(sign));
    return all.length > 0 ? all : stop();
  };
  const test = (sign: string): Test => {
    const name = take(NAME) ?? stop();
    if (sign === '.') return { fits: (one) => one.classes.includes(name), numbers: [0, 1, 0] };
    if (sign === '#') return { fits: (one) => one.id === name, numbers: [1, 0, 0] };
    const pseudo = name.toLowerCase();
    if (PLACES[pseudo]) return rest.startsWith('(') ? stop() : { fits: PLACES[pseudo], numbers: [0, 1, 0] };
    if (pseudo === 'nth-child' && take('\\(')) return { fits: nth(take('[^()]*') ?? ''), numbers: take('\\)') ? [0, 1, 0] : stop() };
    if (pseudo === 'not' && take('\\(\\s*')) {
      const others = list();
      return take('\\s*\\)') ? { fits: (one) => !others.some((other) => fits(one, other)), numbers: strongest(others) } : stop();
    }
    throw new NotHere(`:${pseudo}`);
  };

  const all = list();
  return rest === '' ? all : stop();
}

/** The place in the parent: a number, "odd", "even", or a step like "2n+1". */
function nth(text: string): (one: Element) => boolean {
  const found = /^\s*(?:(odd)|(even)|([+-]?\d+)|([+-]?\d*)n(?:\s*([+-])\s*(\d+))?)\s*$/i.exec(text);
  if (!found) throw /\bof\b/i.test(text) ? new NotHere(':nth-child(... of ...)') : new Broken();
  const [, odd, even, place, every, sign, plus] = found;
  const step = odd || even ? 2 : place ? 0 : Number(/\d/.test(every ?? '') ? every : `${every}1`);
  const start = odd ? 1 : even ? 0 : Number(place ?? `${sign ?? ''}${plus ?? 0}`);
  return (one) => {
    const distance = siblings(one).indexOf(one) + 1 - start;
    return step === 0 ? distance === 0 : distance % step === 0 && distance / step >= 0;
  };
}

// --- Two rules in one file ----------------------------------------------------------------

type Colour = 'saddlebrown' | 'darkgreen';
type Rule = { selector: string; colour: Colour; all: Selector[] };
type State = { selector: string; isFirst: boolean };

/** How exact a rule is for this element. Nothing means that the rule does not find it. */
const numbersFor = (one: Element, rule: Rule): Numbers | undefined => {
  const found = rule.all.filter((selector) => fits(one, selector));
  return found.length > 0 ? strongest(found) : undefined;
};

/** The more exact rule wins. When both are the same, the later one wins. */
const winnerOf = (one: Element, rules: Rule[]): Rule | undefined =>
  rules
    .filter((rule) => numbersFor(one, rule))
    .reduce<Rule | undefined>((best, next) => (best && compare(numbersFor(one, next)!, numbersFor(one, best)!) < 0 ? best : next), undefined);

const SHOP: Rule = { selector: '.order', colour: 'saddlebrown', all: read('.order') };

type Result = {
  rules: Rule[];
  yours: Rule;
  found: Element[];
  /** An element where both rules want a colour. */
  meeting: Element | undefined;
  /** Why your text finds nothing at all. */
  problem?: string;
};

function check({ selector, isFirst }: State): Result {
  const yours: Rule = { selector: selector.trim(), colour: 'darkgreen', all: [] };
  let problem;
  try {
    yours.all = read(selector);
  } catch (error) {
    problem = error instanceof NotHere ? `This small engine does not know ${error.message.slice(0, 20)} yet. Perhaps a real browser does.` : why(selector);
  }
  const found = ALL.filter((one) => numbersFor(one, yours));
  return { rules: isFirst ? [yours, SHOP] : [SHOP, yours], yours, found, meeting: found.find((one) => numbersFor(one, SHOP)), ...(problem && { problem }) };
}

const why = (text: string): string =>
  text.trim() === '' ? 'Without a selector, a rule finds nothing. Type one, or take one of the examples.'
  : text.includes('{') ? 'Type only the selector here. That is the part before the bracket.'
  : 'This is not a selector. The browser skips the whole rule, and it does not tell you.';

const COLUMNS = [['id', 'ids'], ['class', 'classes'], ['kind', 'kinds']] as const;
const count = (many: number, [one, more]: readonly [string, string]): string => `${many} ${many === 1 ? one : more}`;

/** One to three sentences about the most important thing: what your rule finds, and who wins. */
function explain(state: State): string {
  const { rules, yours, found, meeting, problem } = check(state);
  if (problem) return problem;
  const shown = found.filter((one) => SHOWN.includes(one));
  if (found.length === 0) return nothingFound(yours.selector);
  if (shown.length === 0) return 'It finds something above the body, and this drawing does not show that part of the tree.';
  const green = shown.filter((one) => winnerOf(one, rules) === yours);
  const finds = `Your rule finds ${count(shown.length, ['element', 'elements'])}.`;
  if (!meeting) return `${finds} No other rule wants a colour there, so ${shown.length === 1 ? 'it turns' : 'they turn'} green. The order buttons keep their brown.`;

  const [mine, other] = [numbersFor(meeting, yours)!, numbersFor(meeting, SHOP)!];
  const column = mine.findIndex((number, index) => number !== other[index]);
  if (column < 0) return `${finds} The numbers of both rules are the same. So the later rule wins, and that is ${rules[1] === yours ? 'yours' : 'the rule of the shop'}.`;
  if (mine[column]! > other[column]!) {
    const more = `${count(mine[column]!, COLUMNS[column]!)} ${mine[column] === 1 ? 'is' : 'are'} more than ${other[column]}`;
    return `${finds} On the order buttons it wins${column === 2 ? `: the classes are equal, and then ${more}` : `, because ${more}`}. The order in the file does not matter now.`;
  }
  const changed = green.length === 0 ? 'So you see no change at all.' : green.length === 1 ? `Only ${green[0]!.text || green[0]!.name} turns green.` : 'Only the other elements turn green.';
  return `${finds} But on the order buttons it loses, because one class counts more than any number of kinds. ${changed}`;
}

function nothingFound(selector: string): string {
  if (/:(hover|focus|active)/i.test(selector)) return 'A sign like :hover is true only while the mouse or the keyboard is on the element. Nobody is there now, so your rule finds nothing.';
  const name = selector.toLowerCase();
  const sign = ALL.some(({ classes }) => classes.includes(name)) ? 'dot' : ALL.some(({ id }) => id === name) ? 'sign #' : undefined;
  return sign ? `It finds nothing, and there is no error. Without the ${sign}, ${name} means a kind of element, and this page has none.` : 'It finds nothing in this tree, so nothing changes. And there is no error.';
}

// --- How it looks --------------------------------------------------------------------------

/** The page itself, really drawn. The look of each element comes from outside. */
const drawPage = (look: (one: Element) => string, one: Element = BODY): Html => {
  const tag = raw({ body: 'div', h1: 'p', button: 'span' }[one.kind] ?? one.kind);
  return html`<${tag} class="v-${one.kind} ${look(one)}">${one.inside.map((child) => drawPage(look, child))}${one.text}</${tag}>`;
};
const shopLook = ({ classes }: Element): string => (classes.includes('order') ? 'v-shop v-saddlebrown' : '');

const drawTree = (isFound: (one: Element) => boolean, root: Element = BODY): Html => {
  const branch = (all: Element[]): Html => html`<ul class="v-branch">${all.map(leaf)}</ul>`;
  const leaf = (one: Element): Html => html`<li class="v-leaf"><span class="v-node${isFound(one) && ' v-node-found'}">${one.name} <span class="v-text">${one.text}</span></span>${one.inside.length > 0 && branch(one.inside)}</li>`;
  return html`<div class="v-tree">${branch([root])}</div>`;
};

const drawRule = (rule: Rule, { rules, meeting, problem }: Result): Html => {
  const other = rules.find((one) => one !== rule)!;
  const numbers = strongest(rule.all);
  const rival = meeting && numbersFor(meeting, other)!;
  const mine = (meeting && numbersFor(meeting, rule)) ?? numbers;
  const decides = rival ? mine.findIndex((number, index) => number !== rival[index]) : -1;
  const isOut = (problem && rule !== SHOP) || (meeting && winnerOf(meeting, rules) !== rule);
  const text = `${rule.selector} { background: ${rule.colour}; }`;
  return html`<div class="v-rule"><span class="v-rule-text${isOut && ' v-out'}">${text}</span>${rule.all.length === 0 ? html`<span class="v-number v-no-number">no numbers</span>` : mine.map((number, index) => html`<span class="v-number${index === decides && ' v-decides'}">${count(number, COLUMNS[index]!)}</span>`)}</div>`;
};

export default seeIt<State>({
  kind: 'Type it',
  title: 'What does your rule find, and does it win?',
  start: { selector: '.order', isFirst: false },
  draw: (state) => {
    const result = check(state);
    const isFound = (one: Element) => result.found.includes(one);
    const shown = result.found.filter((one) => SHOWN.includes(one)).length;
    const look = (one: Element) => `${one.classes.includes('order') ? 'v-shop' : ''} ${isFound(one) ? 'v-found' : ''} v-${winnerOf(one, result.rules)?.colour ?? 'plain'}`;
    return parts(
      part(result.meeting ? '1. Two rules want an order button, and one wins' : '1. The two rules in menu.css', html`<div class="v-rules">${result.rules.map((rule) => drawRule(rule, result))}</div>`),
      html`<div class="v-two">${[
        part('2. The page', screen('menu-page/index.html', drawPage(look))),
        part(`3. Its tree: your rule finds ${shown}`, drawTree(isFound)),
      ]}</div>`,
    );
  },
  words: explain,
  controls: [
    {
      ask: 'The selector of your rule',
      text: ({ selector }) => selector,
      type: (state, selector) => ({ ...state, selector }),
      tries: ['.order', 'button', 'li > button', 'button.order', '#menu .order', 'order'],
    },
    {
      ask: 'Where in the file is your rule?',
      choose: [
        { label: 'After the other', tap: (state) => ({ ...state, isFirst: false }), on: ({ isFirst }) => !isFirst },
        { label: 'Before it', tap: (state) => ({ ...state, isFirst: true }), on: ({ isFirst }) => isFirst },
      ],
    },
  ],
});

// --- Think like a senior: two buttons with the same look --------------------------------------

type Way = 'div' | 'role' | 'button';
type Guest = {
  way: Way;
  /** Where the Tab key is now. */
  at: 'nowhere' | 'latte' | 'tea' | 'behind';
  orders: string[];
  last: 'start' | 'way' | 'tab' | 'enter' | 'click';
};

const WAYS: Record<Way, { label: string; start: string; end: string; hears: string }> = {
  div: { label: '<div>', start: '<div class="order">', end: '</div>', hears: 'text "Tea"' },
  role: { label: '<div> with a role', start: '<div class="order" role="button" tabindex="0">', end: '</div>', hears: 'button "Tea"' },
  button: { label: '<button>', start: '<button class="order">', end: '</button>', hears: 'button "Tea"' },
};

const order = (guest: Guest, drink: string): string[] => [...guest.orders, drink].slice(-2);

// The two drinks are real elements. So the real Tab key and the real Enter key work here too, or they do not.
const drinkLook = (hasFocus: boolean): string => `v-button v-shop v-saddlebrown${hasFocus ? ' v-focus' : ''}`;

/** A real button. On paper, the page has no buttons, so a picture of it stands in its place. */
const drawButton = (drink: string, hasFocus: boolean): Html =>
  html`<button class="${drinkLook(hasFocus)}" type="button" data-tap="order" data-value="${drink.toLowerCase()}">${drink}</button><span class="${drinkLook(false)} v-paper" aria-hidden="true">${drink}</span>`;

const drawTea = ({ way, at, orders }: Guest): Html => {
  if (way === 'button') return drawButton('Tea', at === 'tea');
  // The number makes each <div> a new one. The page wants to give the focus back after a tap, and a <div> cannot take it.
  return html`<div class="${drinkLook(at === 'tea')}"${way === 'role' && raw(' role="button" tabindex="0"')} data-tap="order" data-value="tea ${way === 'div' ? orders.length : ''}">Tea</div>`;
};

const wordsForGuest = ({ way, at, orders, last }: Guest): string => {
  const isReal = way === 'button';
  if (last === 'click') return orders.at(-1) === 'tea' && !isReal ? 'With the mouse, tea works too. So the person who built the page never sees a problem.' : 'The order is on its way. This works with a mouse, a finger, and the keyboard.';
  if (last === 'tab') {
    if (at === 'latte') return 'The focus is on Latte, so the next key goes there. Now Enter should order it.';
    if (at === 'tea') return isReal ? 'The focus is on Tea. Now Enter should order it.' : 'Now Tab stops at Tea, and a screen reader calls it a button. Try Enter.';
    return way === 'div' ? 'The focus left the drinks, and it never stopped at Tea. For the browser, a <div> is only a box.' : 'The focus left the drinks. It stopped at both of them.';
  }
  if (last === 'enter') {
    if (at === 'nowhere' || at === 'behind') return 'Nothing happens, because no drink has the focus. Press Tab first.';
    return at === 'latte' || isReal ? 'It works, and nobody wrote a line of code for this key. The browser turns Enter into a click.' : 'Nothing happens. The role says "button" to everybody, but only a real button turns Enter into a click.';
  }
  if (last === 'way') return isReal ? 'Now both are real buttons. Try Tab and Enter again.' : way === 'role' ? 'The two new attributes tell everybody that this is a button. Is it one now? Try Tab and Enter.' : 'Tea is a box without a meaning again. Try Tab and Enter.';
  return 'Both have the class order, so they look the same. Order both with a click, and then only with Tab and Enter.';
};

const twoButtons = seeIt<Guest>({
  kind: 'Try it with the keyboard',
  title: 'Which of these two is a button?',
  start: { way: 'div', at: 'nowhere', orders: [], last: 'start' },
  draw: (guest) =>
    parts(
      part('In the file', lines('<button class="order">Latte</button>', { text: `${WAYS[guest.way].start}Tea${WAYS[guest.way].end}`, look: 'topic' })),
      part('What you see', screen('menu-page/index.html', html`<div class="v-drinks">${drawButton('Latte', guest.at === 'latte')}${drawTea(guest)}</div>`)),
      part('What the order service gets', guest.orders.length > 0 ? lines(...guest.orders.map((drink) => `POST /orders {"drink":"${drink}"}`)) : box({ label: 'nothing yet', look: 'dashed' })),
      part('What a screen reader gets', lines('button "Latte"', { text: WAYS[guest.way].hears, look: 'topic' })),
    ),
  words: wordsForGuest,
  taps: { order: (guest, drink) => ({ ...guest, orders: order(guest, drink.split(' ')[0]!), last: 'click' }) },
  controls: [
    {
      label: 'Press Tab',
      tap: (guest) => ({ ...guest, at: guest.at === 'latte' ? (guest.way === 'div' ? 'behind' : 'tea') : guest.at === 'tea' ? 'behind' : 'latte', last: 'tab' }),
    },
    {
      label: 'Press Enter',
      tap: (guest) => ({ ...guest, orders: guest.at === 'latte' || (guest.at === 'tea' && guest.way === 'button') ? order(guest, guest.at) : guest.orders, last: 'enter' }),
    },
    {
      ask: 'Build tea as',
      choose: (Object.keys(WAYS) as Way[]).map((way) => ({ label: WAYS[way].label, tap: (guest): Guest => ({ ...guest, way, at: 'nowhere', orders: [], last: 'way' }), on: (guest) => guest.way === way })),
    },
  ],
});

// --- One level deeper: one button on its way ---------------------------------------------------

/** All numbers come from Chromium 159, in a window that is 390 pixels wide. */
const oneButton = sequence({
  title: 'One button, from the text to the pixels',
  steps: [
    {
      name: 'Text',
      drawing: lines('<ul id="menu">', { text: '<li><button class="order">Latte</button> 3.50</li>', look: 'now' }),
      words: 'This is a piece of index.html, and the whole file has 521 bytes. Until now, it is only a row of letters.',
    },
    {
      name: 'Tree',
      drawing: drawTree(({ kind }) => kind === 'button', element('body', '', element('ul#menu', '', element('li', '3.50', element('button.order', 'Latte'))))),
      words: 'Each start opens an element, and each end closes it. The finished tree has the name DOM.',
    },
    {
      name: 'Rules',
      drawing: parts(
        part('From menu.css', lines({ text: '.order { background: saddlebrown; }', look: 'now' }, { text: '.order { font: inherit; }', look: 'now' })),
        part('From the browser itself', lines({ text: 'button { background: buttonface; }', look: 'gone' }, { text: 'button { margin: 0; }', look: 'now' })),
      ),
      words: 'The browser collects all rules that find this button, also its own. Its grey loses against your brown, but its margin has no rival.',
    },
    {
      name: 'Box',
      drawing: html`<div class="v-sizes"><span>8 above</span><div class="v-size-row"><span>16</span>${box({ label: 'Latte', note: '35.6 wide, 18 high', look: 'now' })}<span>16</span></div><span>8 below</span></div>`,
      words: 'Now it calculates: 16 + 35.6 + 16 makes 67.6 pixels, and 8 + 18 + 8 makes 34. Everything below gets its place from this.',
    },
    {
      name: 'Pixels',
      drawing: screen('menu-page/index.html', drawPage(shopLook, element('ul#menu', '', element('li', '3.50', element('button.order', 'Latte'))))),
      words: 'Only now it paints. A new colour starts again at the rules, and it can skip the boxes, because nothing moves.',
    },
  ],
});

// --- Drawings in the text -------------------------------------------------------------------------

export const drawings = {
  'two-buttons': twoButtons,
  'one-button': oneButton,

  /** The problem: a good answer for a program, in the window of a guest. */
  'raw-answer': () =>
    figure(screen('http://localhost:3000/orders', lines('[{"id":1,"drink":"latte"}]')), 'The answer of the order service, as a guest sees it in the browser.', { textSaysIt: true }),

  /** The page that the guest needs, first only with its meaning, and then with its look. */
  'two-windows': () =>
    figure(
      html`<div class="v-two">${[
        part('Only index.html', screen('menu-page/index.html', drawPage(() => ''))),
        part('With menu.css', screen('menu-page/index.html', drawPage(shopLook))),
      ]}</div>`,
      'The first window works already, because each thing in it has a meaning. The second one has the same HTML, and only the look is new.',
    ),

  /** How it works: one line of each file, with the names of the parts. */
  'two-lines': () =>
    figure(
      parts(
        part(
          'One line of index.html makes one element',
          group(box({ label: '<button', note: 'the kind' }), box({ label: 'class="order">', note: 'an attribute', look: 'topic' }), box({ label: 'Latte', note: 'the text' }), box({ label: '</button>', note: 'the end' })),
        ),
        arrow('the same name, "order"'),
        part('One rule of menu.css finds it', group(box({ label: '.order {', note: 'the selector: which elements', look: 'topic' }), box({ label: 'background: saddlebrown; }', note: 'the property, and its value' }))),
      ),
      'Only the name "order" connects the two lines. Change it in one file, and the rule finds nothing.',
    ),
};
