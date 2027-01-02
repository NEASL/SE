// The drawings of the lesson about API design.
//
// The idea of "See it": an old program looks for the names that it knows. What is new, it does not see. What is gone, it misses, and mostly without an error.
// The reader changes the answer of the service, and three old programs read it at once. Their code runs for real in this file.
// The question of the reader: "which change does nobody notice?" And then the surprise: a new field can be wrong too, when it changes what the old ones mean.
// In the answer, the old piece is struck through, and the new piece has the accent colour. In the code, each name that the program looks for stands out.
// The warning colour means: this program does something wrong now, or misses this name.
// Here, the report adds up one order, and it does not look at the month. We ran the same three programs next to the real service.
//
// The idea of "move" in "How it works": nobody can update all programs in the same moment.
// The reader brings a new name into the shop, in any order of taps, and the drawing counts the steps in which somebody had a problem.

import { html, type Html } from '../../../../site/html.ts';
import { arrow, box, lines, part, parts, screen, seeIt, tapBox } from '../../../../site/viz/kit.ts';

// --- Three old programs --------------------------------------------------------------------

const OLD = '{"id":7,"drink":"latte","cents":350}';

const euros = (cents: number): string => (cents / 100).toFixed(2);

/** The guest ordered a latte for 3.50, and it is order 7. So we know what each program should show. */
type Program = { name: string; code: string; run: (order: any) => string[]; right: string; draw: (texts: string[], look: string) => Html };

const PROGRAMS: Program[] = [
  {
    name: 'Menu page',
    code: '`Your ${order.drink} is coming: ${euros(order.cents)}`',
    run: (order) => [`Your ${order.drink} is coming: ${euros(order.cents)}`],
    right: 'Your latte is coming: 3.50',
    draw: ([text = ''], look) => screen('coffee.example', html`<span class="v-shows ${look}">${text}</span>`),
  },
  {
    name: 'Kitchen screen',
    code: '`${order.drink}` and `Order ${order.id} is ready`',
    run: (order) => [`${order.drink}`, `Order ${order.id} is ready`],
    right: 'latte, Order 7 is ready',
    draw: ([drink = '', ready], look) => screen('kitchen-screen', html`<span class="v-card"><strong class="v-shows ${look}">${drink}</strong>${ready && html`<span class="v-ready">${ready}</span>`}</span>`),
  },
  {
    name: 'Monthly report',
    code: 'sum += order.cents',
    run: (order) => {
      let sum = 0;
      sum += order.cents;
      return [`Revenue: ${euros(sum)}`];
    },
    right: 'Revenue: 3.50',
    draw: ([text = ''], look) => lines({ text, ...(look !== '' && { look: 'warn' as const }) }),
  },
];

type Result = { shows: string[]; state: 'right' | 'wrong' | 'stops' };

const MOST = 90;
const short = (text: string): string => (text.length > MOST ? `${text.slice(0, MOST)}...` : text);

/** Is it JSON? Each browser has other words for this error, so we take our own. */
function read(answer: string): { order?: any; isJson: boolean } {
  try {
    return { order: JSON.parse(answer), isJson: true };
  } catch {
    return { isJson: false };
  }
}

/** The name "status" is new, so no old program knows it. But it changes what is right for the kitchen and for the report. */
const isCancelled = (order: any): boolean => order?.status === 'cancelled';

export function runOld({ name, run, right }: Program, answer: string): Result {
  const { order, isJson } = read(answer);
  if (!isJson) return { shows: ['SyntaxError'], state: 'stops' };
  try {
    const shows = run(order);
    const isRight = shows.join(', ') === right && !(isCancelled(order) && name !== 'Menu page');
    return { shows: shows.map(short), state: isRight ? 'right' : 'wrong' };
  } catch {
    return { shows: ['TypeError'], state: 'stops' };
  }
}

// --- See it: change the answer -----------------------------------------------------------------

type State = { answer: string };

const CHANGES: [label: string, answer: string][] = [
  ['As it was', OLD],
  ['A better name', '{"id":7,"item":"latte","cents":350}'],
  ['Both names', '{"id":7,"drink":"latte","item":"latte","cents":350}'],
  ['Euros, not cents', '{"id":7,"drink":"latte","cents":3.5}'],
  ['It can be cancelled', '{"id":7,"drink":"latte","cents":350,"status":"cancelled"}'],
];

const keysOf = (answer: string): string[] => {
  const { order } = read(answer);
  return typeof order === 'object' && order !== null && !Array.isArray(order) ? Object.keys(order) : [];
};

function explain({ answer }: State): string {
  const { order, isJson } = read(answer);
  if (!isJson) return 'This is no JSON, so all three stop at once. It is a loud mistake, and somebody repairs it in five minutes.';
  const results = PROGRAMS.map((program) => runOld(program, answer));
  const bad = results.filter(({ state }) => state !== 'right').length;
  const gone = ['id', 'drink', 'cents'].filter((key) => !keysOf(answer).includes(key));
  const isNew = keysOf(answer).some((key) => !['id', 'drink', 'cents'].includes(key));

  if (results.some(({ state }) => state === 'stops')) return 'There is no order in this answer, so the old programs stop. They wanted an object with an id, a drink and a price.';
  if (bad === 0 && typeof order.cents === 'string') return 'All three are right today. But the price is a text now. With a latte and a tea, the report adds them up to "0350280".';
  if (bad === 0 && !isNew) return 'All three are right. Soon the shop sells cake too, and a cake is no drink. So give "drink" a better name.';
  if (bad === 0) return 'All three are right. An old program looks only for the names that it knows, so it does not even see the new one.';
  if (isCancelled(order) && gone.length === 0) return 'No name is gone, and two programs are wrong. The kitchen makes a latte that nobody wants, because it does not know the new field.';
  const count = `${bad} of 3 programs ${bad === 1 ? 'is' : 'are'} wrong`;
  if (gone.length > 0) return `${count}, and there is no error. When JavaScript does not find a name, it takes "undefined" and goes on.`;
  if (order.id !== 7 || order.drink !== 'latte') return `${count}, and there is no error. All names are there, but this is not what the guest has ordered. No program can notice that.`;
  return `${count}, and there is no error. All names are there, but the number means something else now. No program can notice that.`;
}

/** A text, a number or a sign: the pieces that JSON is made of. */
const piecesOf = (answer: string): string[] => answer.match(/"[^"]*"|[\w.]+|[^\w."]|["]/g) ?? [];

/** The answer, with the old piece that is gone and the new piece that came in its place. Everything before and after them is the same. */
function compare(answer: string): Html {
  const [old, now] = [piecesOf(OLD), piecesOf(answer)];
  const most = Math.min(old.length, now.length);
  let start = 0;
  while (start < most && old[start] === now[start]) start += 1;
  let end = 0;
  while (end < most - start && old.at(-1 - end) === now.at(-1 - end)) end += 1;
  const middle = (pieces: string[]): string => pieces.slice(start, pieces.length - end).join('');
  const [gone, came] = [middle(old), middle(now)];
  return html`${now.slice(0, start).join('')}${gone && html`<span class="d-line-gone">${gone}</span>`}${gone && came && ' '}${came && html`<span class="d-line-now">${came}</span>`}${now.slice(now.length - end).join('')}`;
}

/** The code of a program. Each name that it looks for stands out, and a name that is not in the answer has the colour of a warning. */
const drawCode = (code: string, answer: string): Html[] =>
  code.split(/(?<=order\.)(\w+)/).map((piece, index) => (index % 2 === 0 ? html`${piece}` : html`<span class="${keysOf(answer).includes(piece) ? 'v-name' : 'd-line-warn'}">${piece}</span>`));

const VERDICT = { right: 'right', wrong: 'wrong, and no error', stops: 'stops with an error' };

function drawProgram(program: Program, answer: string): Html {
  const { shows, state } = runOld(program, answer);
  const isBad = state !== 'right';
  return html`<div class="v-program"><span class="v-program-name"><span class="d-label">${program.name}</span><span class="${isBad ? 'd-line-warn' : 'd-line-quiet'}">${VERDICT[state]}</span></span><code>${drawCode(program.code, answer)}</code>${program.draw(shows, isBad ? 'd-line-warn' : '')}</div>`;
}

export default seeIt<State>({
  kind: 'Type it',
  title: 'Change the answer, and nobody may notice',
  start: { answer: OLD },
  draw: ({ answer }) =>
    parts(
      part('The service answers now. The guest ordered a latte for 3.50', html`<pre class="d-lines"><span class="d-line">HTTP/1.1 200 OK</span><span class="d-line"></span><span class="d-line d-line-topic">${compare(answer)}</span></pre>`),
      part('Three old programs read this', html`<div class="v-programs">${PROGRAMS.map((program) => drawProgram(program, answer))}</div>`),
    ),
  words: explain,
  controls: [
    { ask: 'The answer for order 7. Change it as you like', text: ({ answer }) => answer, type: (_, answer) => ({ answer }), tries: [] },
    {
      ask: 'Or take one of these changes',
      choose: CHANGES.map(([label, answer]) => ({ label, on: (state: State) => state.answer === answer, tap: () => ({ answer }) })),
    },
  ],
});

// --- How it works: a new name, step by step -----------------------------------------------------------

type Speaks = 'drink' | 'both' | 'item';
type Name = 'drink' | 'item';
type Who = 'tablet' | 'phones' | 'script';
type Move = { service: Speaks; callers: Record<Who, Name>; steps: number; bad: number };

/** What a program does when its name is not in the answer. */
const CALLERS: Record<Who, { name: string; note: string; reads: (name: Name) => string; missing: (name: Name) => string }> = {
  tablet: { name: 'Kitchen screen', note: 'a tablet in our shop', reads: (name) => `order.${name}`, missing: () => 'undefined' },
  phones: { name: 'Menu page', note: 'open on the phones of guests', reads: (name) => `order.${name}`, missing: () => 'undefined' },
  script: { name: 'Script of the owner', note: 'counts each drink, in Python', reads: (name) => `order['${name}']`, missing: (name) => `KeyError: '${name}'` },
};
const ALL = Object.keys(CALLERS) as Who[];

const isFine = (service: Speaks, name: Name): boolean => service === 'both' || service === name;
const broken = ({ service, callers }: Pick<Move, 'service' | 'callers'>): Who[] => ALL.filter((who) => !isFine(service, callers[who]));

/** Each change is one step. When somebody has a problem after it, the drawing counts it. */
function step(state: Move, change: Partial<Pick<Move, 'service' | 'callers'>>): Move {
  const next = { ...state, ...change };
  if (next.service === state.service && next.callers === state.callers) return state;
  return { ...next, steps: state.steps + 1, bad: state.bad + (broken(next).length > 0 ? 1 : 0) };
}

const ANSWERS: Record<Speaks, string> = {
  drink: '{"id":7,"drink":"latte"}',
  both: '{"id":7,"drink":"latte","item":"latte"}',
  item: '{"id":7,"item":"latte"}',
};

const drawCaller = (who: Who, { service, callers }: Move): Html => {
  const name = callers[who];
  const { name: label, note, reads, missing } = CALLERS[who];
  return html`<div class="v-caller">${tapBox({ label, note, tap: ['update', who], isOn: name === 'item' })}${lines(reads(name), isFine(service, name) ? 'latte' : { text: missing(name), look: 'warn' })}</div>`;
};

function explainMove(state: Move): string {
  const { service, callers, steps, bad } = state;
  const hurt = broken(state);
  const isDone = service === 'item' && ALL.every((who) => callers[who] === 'item');
  if (steps === 0) return 'Everybody says "drink", and everything works. Bring the service and all three programs to "item". Nobody may have a problem, not even for one step.';
  if (isDone && bad === 0) return `Done in ${steps} steps, and nobody noticed. First add the new name, then move the callers one by one, and take the old name away at the very end.`;
  if (isDone) return `Everybody says "item" now. But on the way, somebody had a problem in ${bad} of ${steps} steps. Start again, and find the way without one.`;
  if (hurt.length > 0) return `${hurt.length} of 3 programs ${hurt.length === 1 ? 'does' : 'do'} not find the name in the answer. The service and ${hurt.length === 1 ? 'this program' : 'these programs'} do not speak the same language now.`;
  if (service === 'both') {
    const old = ALL.filter((who) => callers[who] === 'drink').length;
    return old === 0 ? 'Nobody asks for the old name any more. Now, and not one day earlier, you can take it away.' : `The service gives both names, so each program can move on its own day. ${old} of 3 still need${old === 1 ? 's' : ''} the old one.`;
  }
  return 'The service and all programs use the same name, so everything works.';
}

const move = seeIt<Move>({
  kind: 'Build it',
  title: 'Bring in the new name, and nobody notices',
  start: { service: 'drink', callers: { tablet: 'drink', phones: 'drink', script: 'drink' }, steps: 0, bad: 0 },
  draw: (state) =>
    parts(
      part('The order service answers', lines({ text: ANSWERS[state.service], look: 'topic' })),
      arrow(),
      part('Three programs read it. Tap on one to update it', html`<div class="v-callers">${ALL.map((who) => drawCaller(who, state))}</div>`),
      box({ label: `Steps with a problem: ${state.bad} of ${state.steps}`, look: state.bad > 0 ? 'now' : 'quiet' }),
    ),
  words: explainMove,
  taps: { update: (state, who) => step(state, { callers: { ...state.callers, [who]: state.callers[who as Who] === 'drink' ? 'item' : 'drink' } }) },
  controls: [
    {
      ask: 'The service gives',
      choose: (
        [
          ['Only drink', 'drink'],
          ['Both', 'both'],
          ['Only item', 'item'],
        ] as const
      ).map(([label, service]) => ({ label, on: (state: Move) => state.service === service, tap: (state: Move) => step(state, { service }) })),
    },
  ],
});

export const drawings = { move };
