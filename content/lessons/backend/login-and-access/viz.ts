// The drawings of the lesson about login and access.
//
// The idea of "See it": the reader changes the number in an address, and reads the order of somebody else.
// A very small order service in this file asks up to three questions, and the reader decides how many of them.
// The question of the reader: "we have a login, so are we safe now?" With the login and the role, the answer is still no.
// The warning colour means one thing: somebody reads what is not for them. A "no" of the service is a good answer here.
// We sent the same paths to the real service, with each number of questions and as each person, and both agree.
//
// "login" in "How it works" shows what the browser keeps and what the table keeps, from the password to the next request.
//
// The idea of "copies" in "One level deeper": the service knows a number, and not a person or a phone.
// The reader copies the number, and then tries to get the thief out again.
// The accent colour marks what the last tap changed, and the warning colour a stranger who is in. What the tap took away is struck through once.

import { html, type Html } from '../../../../site/html.ts';
import { arrow, arrowBack, box, column, lines, part, parts, row, seeIt, sequence, table } from '../../../../site/viz/kit.ts';

// --- A very small order service ------------------------------------------------------

type Role = 'nobody' | 'guest' | 'staff' | 'owner';
type Who = 'nobody' | 'guest1' | 'guest2' | 'kitchen' | 'owner';

/** The space in a name never breaks, so a number does not stand alone on the next line. */
const PEOPLE: Record<Who, { name: string; role: Role; id?: number }> = {
  nobody: { name: 'Nobody', role: 'nobody' },
  guest1: { name: 'Guest\u00a01', role: 'guest', id: 1 },
  guest2: { name: 'Guest\u00a02', role: 'guest', id: 2 },
  kitchen: { name: 'Kitchen', role: 'staff', id: 3 },
  owner: { name: 'Owner', role: 'owner', id: 4 },
};

type Order = { id: number; drink: string; cents: number; note: string | null };
const ORDERS: (Order & { user?: number })[] = [
  { id: 1, drink: 'latte', cents: 350, note: null, user: 1 },
  { id: 2, drink: 'tea', cents: 280, note: 'No milk, I am allergic', user: 2 },
  { id: 3, drink: 'espresso', cents: 220, note: null },
];
const shown = ({ id, drink, cents, note }: Order): Order => ({ id, drink, cents, note });

/** The list of rules, like in server.js. */
const ROUTES: { path: string; fits: RegExp; may: Role[] }[] = [
  { path: '/orders', fits: /^\/orders\/?$/i, may: ['staff', 'owner'] },
  { path: '/orders/:id', fits: /^\/orders\/([^/]+)\/?$/i, may: ['guest', 'staff', 'owner'] },
  { path: '/revenue', fits: /^\/revenue\/?$/i, may: ['owner'] },
];

/** How many questions the service asks: none, who, the role, and whose order. */
type Asks = 0 | 1 | 2 | 3;
type Step = { text: string; look?: 'now' | 'quiet' };
type Answer = { steps: [Step, Step, Step]; status: string; body: string; order?: number; route?: string };

const silent: Step = { text: 'does not ask', look: 'quiet' };
const notReached: Step = { text: 'not reached', look: 'quiet' };

/** The browser makes an address out of every text, so a strange sign gets its code. */
const addressOf = (path: string): URL => new URL(`https://coffee.example/${path.trim().replace(/^\/+/, '')}`);

const textOf = (sign: string): string | undefined => {
  try {
    return decodeURIComponent(sign);
  } catch {
    return undefined;
  }
};

/** One GET goes through the service. */
export function serve(path: string, who: Who, asks: Asks): Answer {
  const { pathname } = addressOf(path);
  const { name, role, id: user } = PEOPLE[who];
  /** A question that comes after the end: the service would ask it, or it does not know this question at all. */
  const after = (number: 1 | 2 | 3): Step => (asks < number ? silent : notReached);
  const route = ROUTES.find(({ fits }) => fits.test(pathname));
  if (!route) return { steps: [after(1), after(2), after(3)], status: '404 Not Found', body: `Cannot GET ${pathname.replace(/%(?![0-9a-f]{2})/gi, '%25')}` };

  const sign = route.fits.exec(pathname)![1];
  const wanted = sign === undefined ? '' : textOf(sign);
  if (wanted === undefined) return { steps: [after(1), after(2), after(3)], status: '400 Bad Request', body: 'Failed to decode param', route: route.path };

  const known: Step = asks === 0 ? silent : role === 'nobody' ? { text: 'I do not know you', look: 'now' } : { text: `${name}, role ${role}` };
  if (asks > 0 && role === 'nobody') return { steps: [known, after(2), after(3)], status: '401 Unauthorized', body: '{"error":"Please log in"}', route: route.path };

  const mayUse = route.may.includes(role);
  const rule: Step = asks < 2 ? silent : { text: `${mayUse ? 'yes' : 'no'}, it is for ${route.may.join(', ')}`, ...(!mayUse && { look: 'now' }) };
  if (asks >= 2 && !mayUse) return { steps: [known, rule, after(3)], status: '403 Forbidden', body: '{"error":"Not for your role"}', route: route.path };

  const single: Step = asks < 3 ? silent : { text: 'this path has no single order', look: 'quiet' };
  if (route.path === '/orders') return { steps: [known, rule, single], status: '200 OK', body: JSON.stringify(ORDERS.map(shown)), route: route.path };
  if (route.path === '/revenue') return { steps: [known, rule, single], status: '200 OK', body: JSON.stringify({ cents: ORDERS.reduce((sum, { cents }) => sum + cents, 0) }), route: route.path };

  const id = /^\d{1,9}$/.test(wanted) ? Number(wanted) : 0;
  const order = ORDERS.find((one) => one.id === id);
  const isOwn = order !== undefined && order.user === user;
  const question = `WHERE id = ${id} AND user_id = ${user}`;
  const whose: Step =
    asks < 3 ? silent
    : role !== 'guest' ? { text: `the role ${role} may read all` }
    : isOwn ? { text: `yes: ${question}` }
    : { text: `0 rows: ${question}`, look: 'now' };
  if (!order || (asks === 3 && role === 'guest' && !isOwn)) return { steps: [known, rule, whose], status: '404 Not Found', body: '{"error":"No such order"}', route: route.path };
  return { steps: [known, rule, whose], status: '200 OK', body: JSON.stringify(shown(order)), order: id, route: route.path };
}

// --- See it: change the number ----------------------------------------------------------

type State = { path: string; who: Who; asks: Asks };

const isGood = ({ status }: Answer): boolean => status.startsWith('200');
/** Does this person get something that the complete service would not give? */
const isLeak = ({ path, who, asks }: State): boolean => isGood(serve(path, who, asks)) && !isGood(serve(path, who, 3));

function explain(state: State): string {
  const { path, who, asks } = state;
  const answer = serve(path, who, asks);
  const { name, role } = PEOPLE[who];
  const order = ORDERS.find(({ id }) => id === answer.order);

  if (!answer.route) return 'The service has no such path. Try the number of another order, like /orders/2.';
  if (answer.status.startsWith('400')) return 'Express cannot read this number, so none of our code sees the request.';
  if (isLeak(state)) {
    if (asks === 0) return `The service asks nothing, so ${role === 'nobody' ? 'anybody on the internet' : name} can read this. This is our shop today.`;
    if (answer.route !== '/orders/:id') return `${name} is logged in, and that is all the service wants to know. A login says who somebody is, and not what this person may do.`;
    if (asks === 1) return `${name} is logged in, and reads the order of somebody else. The service knows who is asking, and does nothing with it. Does the role help?`;
    return `The login is right, and the role is right: guests may use this path. But order ${order!.id} is not the order of ${name}, and nobody asked. Which question is missing?`;
  }
  if (answer.status.startsWith('401')) return 'No cookie, so the service does not know who this is. The answer says: log in, and then ask again.';
  if (answer.status.startsWith('403')) return `The service knows who this is, and says no. ${name} can log in again, and the answer stays the same.`;
  if (answer.status.startsWith('404')) {
    const isThere = ORDERS.some(({ id }) => id === Number(/(\d+)\/?$/.exec(addressOf(path).pathname)?.[1]));
    return isThere
      ? 'The order is there, but the answer is the same as for order 99. So this guest does not even learn that it exists.'
      : 'There is no such order. Now look for the order of somebody else, and compare the two answers.';
  }
  if (answer.route === '/orders/:id' && role === 'guest') return asks === 3 ? `This is the order of ${name}, so everything is right. Now change the number.` : `This is the order of ${name}, so this answer is right. Now change the number in the address.`;
  return asks === 0 ? `${name} may see this. But the service did not ask, so everybody else gets it too.` : `${name} may see this, and gets it. Who else does? The numbers in the row above show it.`;
}

/** The answer of the service never says whose order it is. So the drawing says it. */
function whoseIs({ route, status, order }: Answer): string {
  if (!status.startsWith('200')) return '';
  if (route !== '/orders/:id') return route === '/orders' ? ': the orders of everybody' : ': what the shop earns';
  const owner = Object.values(PEOPLE).find(({ id }) => id !== undefined && id === ORDERS.find(({ id: number }) => number === order)?.user);
  return `: the order of ${owner?.name ?? 'somebody without a login'}`;
}

const ASKS = ['Who are you?', 'May your role use this path?', 'Is this order yours?'];

/** Everybody sends the same request, and who reads too much is marked. A tap shows the way of this one. */
const everybody = (state: State): Html =>
  html`<div class="v-people">${(Object.keys(PEOPLE) as Who[]).map((who) => {
    const [status] = serve(state.path, who, state.asks).status.split(' ');
    return html`<button class="d-box d-tap d-quiet" type="button" data-tap="who" data-value="${who}" aria-pressed="${who === state.who}"><span class="d-label">${PEOPLE[who].name}</span><span class="d-note">${status}${isLeak({ ...state, who }) && html` <span class="d-line-warn">wrong</span>`}</span></button>`;
  })}</div>`;

const short = (text: string, most = 200): string => (text.length > most ? `${text.slice(0, most)} ...` : text);

export default seeIt<State>({
  kind: 'Break it',
  title: 'Change the number in the address',
  start: { path: '/orders/1', who: 'guest1', asks: 2 },
  draw: (state) => {
    const { path, who, asks } = state;
    const answer = serve(path, who, asks);
    const { pathname, search } = addressOf(path);
    const look = isLeak(state) ? 'warn' : 'now';
    return parts(
      part(
        `1. ${who === 'nobody' ? 'Somebody without a login' : PEOPLE[who].name} sends this`,
        lines(short(`GET ${pathname}${search} HTTP/1.1`), 'Host: coffee.example', who === 'nobody' ? { text: 'no cookie', look: 'quiet' } : `Cookie: session=${{ guest1: 'pHfQ', guest2: 'UVRA', kitchen: 'Wb7x', owner: 'kuGJ' }[who]}...`),
      ),
      part('2. The service asks', table(['Question', 'Answer'], ...ASKS.map((ask, index) => [ask, answer.steps[index]!]))),
      part(`3. What comes back${whoseIs(answer)}`, lines({ text: `HTTP/1.1 ${answer.status}`, look }, '', { text: short(answer.body), ...(isLeak(state) && { look: 'warn' }) })),
      part('The same request from everybody. Tap on one', everybody(state)),
    );
  },
  words: explain,
  taps: { who: (state, who) => ({ ...state, who: who as Who }) },
  controls: [
    {
      ask: 'The address, after https://coffee.example',
      text: ({ path }) => path,
      type: (state, path) => ({ ...state, path }),
      tries: ['/orders/1', '/orders/2', '/orders/99', '/orders', '/revenue'],
    },
    {
      ask: 'What does the service ask?',
      choose: (['Nothing', 'Who', 'Who and role', 'All three'] as const).map((label, index) => ({
        label,
        on: ({ asks }: State) => asks === index,
        tap: (state: State) => ({ ...state, asks: index as Asks }),
      })),
    },
  ],
});

// --- How it works: from the password to the next request -----------------------------------

type Moment = {
  browser: string;
  sends: string;
  /** The message goes back to the browser. */
  isAnswer?: boolean;
  service: string;
  hasRow?: boolean;
  isGone?: boolean;
  now: 'browser' | 'service' | 'users' | 'sessions';
};

function drawMoment({ browser, sends, isAnswer, service, hasRow, isGone, now }: Moment): Html {
  const look = (name: Moment['now']) => (now === name ? 'now' : 'quiet');
  return column(
    box({ label: 'Browser of guest 1', note: browser, look: look('browser') }),
    (isAnswer ? arrowBack : arrow)(sends, now === 'browser' ? 'now' : 'quiet'),
    box({ label: 'Order service', note: service, look: look('service') }),
    arrow(),
    row(
      box({ label: 'Table users', note: 'guest1, role guest, hash of the password', look: look('users') }),
      hasRow
        ? box({ label: 'Table sessions', note: 'hash of pHfQ..., user 1, until 15:37', look: look('sessions') })
        : box({ label: 'Table sessions', note: isGone ? 'the row is gone' : 'no row for guest 1', look: now === 'sessions' ? 'now' : 'dashed' }),
    ),
  );
}

const login = sequence({
  title: 'One login, and then a request',
  steps: [
    {
      name: 'The guest sends the password',
      drawing: drawMoment({ browser: 'keeps nothing yet', sends: 'POST /login, name and password', service: 'waits', now: 'browser' }),
      words: 'This is the only time today that the password travels. Every later request goes without it.',
    },
    {
      name: 'The service compares two hashes',
      drawing: drawMoment({ browser: 'waits', sends: 'POST /login, name and password', service: 'calculates the hash, 19 ms', now: 'users' }),
      words: 'The table has only the hash of the password. So the service calculates the hash of the typed password, and looks if both are the same.',
    },
    {
      name: 'It writes a row into sessions',
      drawing: drawMoment({ browser: 'waits', sends: 'POST /login, name and password', service: 'makes a random number: pHfQ...', hasRow: true, now: 'sessions' }),
      words: 'This row is the session. For twelve hours, it remembers who this is.',
    },
    {
      name: 'The browser keeps the number',
      drawing: drawMoment({ browser: 'keeps session=pHfQ...', sends: '204, Set-Cookie: session=pHfQ...', isAnswer: true, service: 'has forgotten the guest', hasRow: true, now: 'browser' }),
      words: 'The number is in a cookie now. The page does nothing for it, because the browser does this by itself.',
    },
    {
      name: 'The next request brings it along',
      drawing: drawMoment({ browser: 'keeps session=pHfQ...', sends: 'GET /orders/1, Cookie: session=pHfQ...', service: 'finds the row: user 1, role guest', hasRow: true, now: 'service' }),
      words: 'Now the service knows who is asking, and can ask the second question. It does this again for every request.',
    },
    {
      name: 'The guest logs out',
      drawing: drawMoment({ browser: 'keeps nothing', sends: 'POST /logout', service: 'deletes the row', isGone: true, now: 'sessions' }),
      words: 'Without the row, the number means nothing. Whoever still has a copy of it gets a 401.',
    },
  ],
});

// --- One level deeper: a copy of the number ---------------------------------------------------

/** Who has which number, and what the service keeps about guest 2. */
type Kept = {
  /** The number in the browser of each side. */
  phone?: number | undefined;
  thief?: number | undefined;
  /** The rows in the table sessions: one number for each login that did not end yet. */
  rows: number[];
  /** The first password, the second one, and so on. */
  password: number;
};

type Copies = Kept & {
  /** How it was before the last tap. So the drawing knows what is new, and what is gone. */
  before: Kept;
  /** How many logins there were. */
  logins: number;
  did: 'start' | 'copy' | 'password' | 'forget' | 'logout' | 'login' | 'everywhere' | 'nothing';
};

/** One tap: what it changes goes in, and the drawing can compare. */
const after = ({ before: _, ...state }: Copies, did: Copies['did'], change: Partial<Copies> = {}): Copies => {
  const { phone, thief, rows, password } = state;
  return { ...state, ...change, did, before: { phone, thief, rows, password } };
};

/** The first signs of a number. Each login gets other ones. */
const SIGNS = 'pHfQVt3kUVRAWb7xkuGJR9sdMz2LcY8eTn5hGq4vXa6jKr1wBf7uDs3mZp9oEi2y';
const signs = (number: number): string => `${SIGNS.slice((number * 4) % SIGNS.length, ((number * 4) % SIGNS.length) + 4)}...`;

const isIn = (rows: number[], number: number | undefined): boolean => number !== undefined && rows.includes(number);

const LAST = 3;
/** Both tables. A row that the last tap deleted is there once more, struck through. So the reader sees which one it took, and which one it left. */
function drawTables({ rows, password, before }: Copies): Html {
  const all = [...new Set([...before.rows, ...rows])];
  const older = all.slice(0, -LAST);
  const look = (number: number) => (!rows.includes(number) ? 'gone' : !before.rows.includes(number) ? 'now' : undefined);
  const session = (text: string, how: 'now' | 'gone' | 'quiet' | undefined) => ({ text: `sessions  ${text}`, ...(how && { look: how }) });
  return lines(
    { text: `users     hash of password ${password}`, ...(password !== before.password && { look: 'now' }) },
    ...(older.length > 0 ? [session(`${older.length} more`, older.some((number) => rows.includes(number)) ? 'quiet' : 'gone')] : []),
    ...all.slice(-LAST).map((number) => session(`hash of ${signs(number)}`, look(number))),
    ...(all.length === 0 ? [session('no row', 'quiet')] : []),
  );
}

function explainCopies({ phone, thief, rows, did }: Copies): string {
  const [phoneIn, thiefIn] = [isIn(rows, phone), isIn(rows, thief)];
  if (did === 'start') return 'The service gets a number and finds a row. So what happens when somebody else has the same number?';
  if (did === 'nothing') return phoneIn ? 'Guest 2 is logged in already, so there is nothing to do.' : 'There is no number on the phone, so there is nothing to do. Log in first.';
  if (did === 'copy') return thiefIn ? 'The stranger typed no password, and reads the order of guest 2. For the service, both are the same. Can you get the stranger out?' : 'The stranger has a number without a row, so it is worth nothing.';
  if (did === 'password') {
    if (thiefIn) return 'The password is new, and the stranger is still in. The number has nothing to do with the password, because the row was written at the login.';
    return 'The password is new, and the rows are the same as before. Nobody had to log in again.';
  }
  if (did === 'forget') return thiefIn ? 'Guest 2 sees the login page, and believes that it is over. But the row is still there, so the copy works.' : 'The number is gone from the phone, but its row is still there. Nobody can use it, unless there is a copy.';
  if (did === 'logout') return thiefIn ? 'The row of the phone is gone. But the stranger has the number of another login, and its row is still there.' : 'The row is gone, so every copy of this number is worth nothing. This is why a logout must reach the service.';
  if (did === 'login') return thiefIn ? 'A new login makes a new number and a new row. The old row stays, and the stranger with it.' : 'A new login makes a new number and a new row.';
  return 'All rows of guest 2 are gone, so every browser must log in again. A good service does this when the password changes.';
}

/** One row: who it is, which number this side sends, and what comes back. */
function side(name: string, who: 'phone' | 'thief', { before, ...state }: Copies) {
  const [number, old] = [state[who], before[who]];
  const [gets, got] = [isIn(state.rows, number), isIn(before.rows, old)];
  return [
    name,
    number !== undefined ? { text: signs(number), ...(number !== old && { look: 'now' as const }) }
    : old !== undefined ? { text: signs(old), look: 'gone' as const }
    : { text: 'none', look: 'quiet' as const },
    gets && who === 'thief' ? { text: '200', look: 'warn' as const }
    : gets !== got ? { text: gets ? '200' : '401', look: 'now' as const }
    : gets ? '200'
    : { text: '401', look: 'quiet' as const },
  ];
}

const copies = seeIt<Copies>({
  kind: 'Break it',
  title: 'Get the thief out again',
  start: { phone: 0, rows: [0], password: 1, before: { phone: 0, rows: [0], password: 1 }, logins: 1, did: 'start' },
  draw: (state) =>
    parts(
      table(['', 'Cookie', 'GET /orders/2'], side('Phone of guest 2', 'phone', state), side('A stranger', 'thief', state)),
      part('What the service keeps about guest 2', drawTables(state)),
    ),
  words: explainCopies,
  controls: [
    { label: 'Copy the number', tap: (state) => (state.phone === undefined ? after(state, 'nothing') : after(state, 'copy', { thief: state.phone })) },
    { label: 'New password', tap: (state) => after(state, 'password', { password: state.password + 1 }) },
    { label: 'Delete the cookie', tap: (state) => (state.phone === undefined ? after(state, 'nothing') : after(state, 'forget', { phone: undefined })) },
    { label: 'Log in', tap: (state) => (isIn(state.rows, state.phone) ? after(state, 'nothing') : after(state, 'login', { phone: state.logins, rows: [...state.rows, state.logins], logins: state.logins + 1 })) },
    { label: 'Log out', tap: (state) => (state.phone === undefined ? after(state, 'nothing') : after(state, 'logout', { phone: undefined, rows: state.rows.filter((number) => number !== state.phone) })) },
    { label: 'Delete all rows', tap: (state) => after(state, 'everywhere', { rows: [] }) },
  ],
});

export const drawings = { login, copies };
