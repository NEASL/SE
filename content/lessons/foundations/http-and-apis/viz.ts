// The drawings of the lesson about HTTP and APIs.
//
// The idea of "See it": a request is a text, and it goes through server.js from top to bottom, until a function takes it.
// The reader types a request and sends it. A very small Express in this file works out which line does what,
// which orders are on the list after that, and what comes back. The list stays, so the second latte is a new order.
//
// The idea of "lost" in "Think like a senior": a lost request and a lost answer look the same from the outside.
// The reader loses messages with a tap, and the drawing counts the orders.

import { html, type Html } from '../../../../site/html.ts';
import { box, figure, lines, part, parts, row, seeIt, table, tapBox } from '../../../../site/viz/kit.ts';

// --- A very small order service ---------------------------------------------------

type Order = { id: number; drink?: unknown };
type Step = { text: string; look?: 'now' | 'warn' | 'quiet' };

/** What the service made of one request. */
type Sent = {
  /** The three lines of server.js that look at a request, and what each of them did. */
  steps: [json: Step, get: Step, post: Step];
  status: string;
  type: string;
  /** The page of an error is much longer than this. Here is only the line that matters. */
  body: string;
  orders: Order[];
  why: string;
};

const MENU: unknown[] = ['espresso', 'cappuccino', 'latte', 'tea'];
const JSON_DATA = 'application/json; charset=utf-8';
const PAGE = 'text/html; charset=utf-8';

/** Node.js answers all other methods by itself, before Express sees them. (It also knows CONNECT, but gives no answer to it.) */
const KNOWN = /^(?:GET|HEAD|POST|PUT|PATCH|DELETE|OPTIONS|TRACE|QUERY|ACL|BIND|CHECKOUT|COPY|LINK|LOCK|M-SEARCH|MERGE|MKACTIVITY|MKCALENDAR|MKCOL|MOVE|NOTIFY|PROPFIND|PROPPATCH|PURGE|REBIND|REPORT|SEARCH|SOURCE|SUBSCRIBE|UNBIND|UNLINK|UNLOCK|UNSUBSCRIBE)$/;

const waits: Step = { text: 'waits', look: 'quiet' };
const notReached: Step = { text: 'not reached', look: 'quiet' };
const runs: Step = { text: 'runs', look: 'now' };

/** A long text ends with dots, so the drawing stays quiet. */
const short = (text: string, most = 90): string => (text.length > most ? `${text.slice(0, most)} ...` : text);

/** "POST /orders {}" is a method, a path and a body. */
function read(line: string) {
  const [, method = '', path = '', body = ''] = /^\s*(\S*)\s*(\S*)\s*([\s\S]*?)\s*$/.exec(line)!;
  return { method, path, body };
}

/** The request as it goes over the network, line by line. The length counts bytes, and not letters. */
function wire(line: string, isJson: boolean): string[] {
  const { method, path, body } = read(line);
  const about = [...(isJson ? ['Content-Type: application/json'] : []), `Content-Length: ${new TextEncoder().encode(body).length}`];
  return [`${method} ${path} HTTP/1.1`, 'Host: localhost:3000', ...(body ? about : []), '', ...(body ? [body] : [])];
}

/** One request goes through server.js. */
function serve(line: string, isJson: boolean, orders: Order[]): Sent {
  const { method, path, body } = read(line);
  // The answer to HEAD never has a body.
  const answer = (steps: Sent['steps'], status: string, type: string, text: string, why: string, after = orders): Sent =>
    ({ steps, status, type, body: method === 'HEAD' ? '' : text, orders: after, why });

  if (!KNOWN.test(method) || !/^(?:\/|https?:\/\/|\*$)[!-~]*$/.test(path)) {
    return answer([notReached, notReached, notReached], '400 Bad Request', '', '', 'Node.js cannot read this as HTTP, so it does not even ask Express. A request begins with a method and a path, like GET /orders.');
  }

  // app.use(express.json()) reads the body, but only when a header says that it is JSON.
  let json: Step = { text: body ? 'skips it, request.body is undefined' : 'finds no body', look: 'quiet' };
  let data: { drink?: unknown } | undefined;
  if (body && isJson) {
    try {
      if (!/^[[{]/.test(body)) throw new SyntaxError();
      data = JSON.parse(body) as { drink?: unknown };
      json = { text: `request.body = ${short(JSON.stringify(data))}` };
    } catch {
      const quotes = body.includes("'") ? ' JSON knows only double quotes.' : '';
      return answer([{ text: 'stops: this is not JSON', look: 'warn' }, notReached, notReached], '400 Bad Request', PAGE, 'SyntaxError: ...', `express.json() cannot read this text, so it answers at once. Your function never sees the request.${quotes}`);
    }
  }

  // Then the first function that fits the path and the method runs. Without one, Express answers by itself.
  const place = path.replace(/^https?:\/\/[^/?#]*/, '').replace(/[?#].*$/, '');
  const isOrders = place.replace(/\/$/, '').toLowerCase() === '/orders';
  const no: Step = { text: `not for ${isOrders ? method : short(place, 40)}`, look: 'quiet' };

  if (!isOrders || !['GET', 'HEAD', 'POST', 'OPTIONS'].includes(method)) {
    const message = `Cannot ${method} ${place.replace(/["<>`{}]|%(?![0-9a-f]{2})/gi, encodeURI)}`;
    const why = isOrders
      ? `There are functions for this path, but none for the method ${method}. So Express answers by itself, with 404.`
      : 'The service runs, but it has no function for this path. In Python, this would be a NameError. Here Express answers by itself, with 404.';
    return answer([json, no, no], '404 Not Found', PAGE, message, why);
  }
  if (method === 'OPTIONS') return answer([json, no, no], '200 OK', 'text/plain', 'GET, HEAD, POST', 'OPTIONS asks what is possible here. Express answers by itself, with the methods that have a function.');
  if (method === 'HEAD') return answer([json, runs, notReached], '200 OK', JSON_DATA, '', 'HEAD is a GET without the body of the answer. So you only see if it would work.');
  if (method === 'GET') return answer([json, runs, notReached], '200 OK', JSON_DATA, JSON.stringify(orders), 'GET only reads, so the list stays as it is. You can send this request as often as you like.');

  if (data === undefined) {
    const why = body
      ? 'Nobody said that the data is JSON, so express.json() skipped it. Then your function asked undefined for its drink, and broke. The 5 blames the service, but the request was wrong.'
      : 'This order has no data, so request.body is undefined. Your function asks it for the drink, and breaks.';
    return answer([json, no, { text: 'breaks', look: 'warn' }], '500 Internal Server Error', PAGE, "TypeError: Cannot read properties of undefined (reading 'drink')", why);
  }
  const order = JSON.parse(JSON.stringify({ id: orders.length + 1, drink: data.drink })) as Order;
  const why =
    order.drink === undefined ? 'In Python, a call without the right argument is an error. Here nobody checks, so the list has an order without a drink now, and 201 says that all is well.'
    : !MENU.includes(order.drink) ? 'This is not on the menu, and the service takes it. No line of its code checks the drink.'
    : orders.length === 0 ? 'The function ran, and the order is on the list. Press "Send" once more, and count the orders.'
    : `The function ran again, so the list has ${orders.length + 1} orders. For the service, every request is a new one.`;
  return answer([json, no, runs], '201 Created', JSON_DATA, JSON.stringify(order), why, [...orders, order]);
}

// --- See it: send a request ---------------------------------------------------------

type State = { line: string; isJson: boolean; orders: Order[]; sent?: Sent | undefined };

const send = (state: State): State => {
  const sent = serve(state.line, state.isJson, state.orders);
  return { ...state, sent, orders: sent.orders };
};

const count = (orders: Order[]): string => `${orders.length} ${orders.length === 1 ? 'order' : 'orders'}`;

/** A long list stays short on the screen: the newest orders, and how many came before them. */
const SHOWN = 3;
function listOf(orders: Order[], isNew: boolean): Html {
  if (orders.length === 0) return box({ label: 'empty', look: 'dashed' });
  const older = orders.length - SHOWN;
  const newest = orders.slice(-SHOWN).map((order) => short(JSON.stringify(order)));
  const last = newest.pop()!;
  return lines(...(older > 0 ? [{ text: `${older} more`, look: 'quiet' as const }] : []), ...newest, isNew ? { text: last, look: 'now' } : last);
}

export default seeIt<State>({
  kind: 'Type it',
  title: 'Send a request, and follow it',
  start: send({ line: 'POST /orders {"drink":"latte"}', isJson: true, orders: [] }),
  draw: ({ line, isJson, orders, sent }) => {
    const [json, get, post] = sent?.steps ?? [waits, waits, waits];
    const isGood = sent?.status.startsWith('2');
    return parts(
      part('1. What goes over the network', lines(...wire(line, isJson).map((text) => short(text, 200)))),
      row(
        ...(read(line).body ? [tapBox({ label: 'Content-Type', note: isJson ? 'sent' : 'left out', look: isJson ? 'quiet' : 'dashed', tap: ['json', 'switch'] })] : []),
        tapBox({ label: 'Send', note: 'one request', look: 'now', tap: ['send', 'one'] }),
      ),
      part('2. The request goes through server.js', table(['Line', 'Your request'], ['express.json()', json], ["app.get('/orders')", get], ["app.post('/orders')", post])),
      part(`Its list in memory: ${count(orders)}`, listOf(orders, sent?.status === '201 Created')),
      part(
        '3. What comes back',
        sent
          ? lines({ text: `HTTP/1.1 ${sent.status}`, look: isGood ? 'now' : 'warn' }, ...(sent.type ? [`Content-Type: ${sent.type}`] : []), ...(sent.body ? ['', short(sent.body)] : []))
          : box({ label: 'nothing yet', look: 'dashed' }),
      ),
    );
  },
  words: ({ line, isJson, sent }) =>
    sent ? sent.why
    : !isJson && read(line).body ? 'Now no line says that the data is JSON. Which line of the service has a problem with that? Guess, and then press "Send".'
    : 'Guess first: which line of the service runs, and which number comes back? Then press "Send".',
  taps: {
    json: (state) => ({ ...state, isJson: !state.isJson, sent: undefined }),
    send,
  },
  controls: [
    {
      ask: 'Your request',
      text: ({ line }) => line,
      type: (state, line) => ({ ...state, line, sent: undefined }),
      enter: send,
      tries: ['GET /orders', 'GET /order', 'DELETE /orders', 'POST /orders {"drnk":"tea"}', "POST /orders {'drink':'tea'}"],
    },
  ],
});

// --- Think like a senior: the answer gets lost -----------------------------------------

type Network = {
  /** The messages that get lost, like "answer 1". */
  lost: string[];
  /** Does the page try again when no answer comes? */
  again: boolean;
  /** Does every try carry the same key? */
  key: boolean;
};

/** The page gives up after three tries. */
const MOST_TRIES = 3;
const KEY = '7f3a';

/** Sends one latte over a bad network. The service is the one from "See it", and it also remembers keys. */
function deliver({ lost, again, key }: Network) {
  const orders: Order[] = [];
  const answers = new Map<string, Order>();
  const tries: { arrives: boolean; answer?: Order; comesBack: boolean }[] = [];
  while (tries.length < (again ? MOST_TRIES : 1) && !tries.at(-1)?.comesBack) {
    const at = tries.length + 1;
    const arrives = !lost.includes(`request ${at}`);
    let answer = arrives && key ? answers.get(KEY) : undefined;
    if (arrives && !answer) {
      answer = { id: orders.length + 1, drink: 'latte' };
      orders.push(answer);
      if (key) answers.set(KEY, answer);
    }
    tries.push({ arrives, ...(answer && { answer }), comesBack: arrives && !lost.includes(`answer ${at}`) });
  }
  const last = tries.at(-1)!;
  return { orders, tries, sees: last.comesBack ? last.answer : undefined };
}

function explain(state: Network): string {
  const { orders, tries, sees } = deliver(state);
  if (orders.length > 1) return `The guest wants one latte, and the list has ${orders.length}. The page tried again, because it could not know that an earlier request had arrived.`;
  if (!state.again && state.key) return 'A key alone does not help the guest. It makes the next try safe, so let the page try again.';
  if (!state.again && sees) return 'Everything arrived. Tap on the request or on the answer to lose it.';
  if (!state.again && orders.length === 1) return 'The latte is on the list, but the guest sees no answer. Now lose the request too. What changes for the guest, and what for the service?';
  if (!state.again) return 'Nothing arrived, so there is no latte. But the guest sees the same as after a lost answer.';
  if (!sees) return `Three tries and no answer, so the page gives up. The list has ${count(orders)}, and the guest does not know it.`;
  if (tries.length === 1) return 'The first answer came back, so the page does not try again.';
  if (state.key && tries.slice(0, -1).some(({ arrives }) => arrives)) return `One latte, and the guest knows it. The service has seen the key ${KEY} before, so it makes no new order, and sends the first answer once more.`;
  return 'This time it was right to try again, because nothing had arrived before. But the page cannot know that.';
}

const lost = seeIt<Network>({
  kind: 'Break it',
  title: 'One latte over a bad network',
  start: { lost: ['answer 1'], again: false, key: false },
  draw: (state) => {
    const { orders, tries, sees } = deliver(state);
    const message = (name: string, label: string, arrives: boolean) =>
      tapBox({ label, note: arrives ? 'arrives' : 'gets lost', look: arrives ? 'quiet' : 'dashed', tap: ['lose', name] });
    return parts(
      ...tries.map(({ arrives, answer, comesBack }, index) =>
        part(
          index === 0 ? 'Try 1. Tap on a message to lose it' : `Try ${index + 1}`,
          row(
            message(`request ${index + 1}`, state.key ? `Request, key ${KEY}` : 'Request', arrives),
            answer ? message(`answer ${index + 1}`, `Answer: order ${answer.id}`, comesBack) : box({ label: 'No answer', look: 'dashed' }),
          ),
        ),
      ),
      row(
        part('The guest sees', box({ label: sees ? `Order ${sees.id}` : 'No answer', note: sees ? 'Your latte is coming' : 'Did it work?', look: sees ? 'topic' : 'dashed' })),
        part('The service has', box({ label: count(orders), note: orders.map(({ drink }) => drink).join(', ') || 'nothing arrived', look: orders.length > 1 ? 'now' : 'topic' })),
      ),
    );
  },
  words: explain,
  taps: {
    lose: (state, name) => ({ ...state, lost: state.lost.includes(name) ? state.lost.filter((other) => other !== name) : [...state.lost, name] }),
  },
  controls: [
    { label: 'Try again', tap: (state) => ({ ...state, again: !state.again }), on: ({ again }) => again },
    { label: 'With a key', tap: (state) => ({ ...state, key: !state.key }), on: ({ key }) => key },
  ],
});

// --- Drawings in the text ------------------------------------------------------------

/** One message as the text that it is, and the names of its parts next to it. */
const message = (title: string, first: string, headers: string[], body: string): Html =>
  part(
    title,
    html`<dl class="v-message">
      <dt>First line</dt><dd>${first}</dd>
      <dt>Headers</dt><dd>${headers.join('\n')}</dd>
      <dt>Empty line</dt><dd>&nbsp;</dd>
      <dt>Body</dt><dd>${body}</dd>
    </dl>`,
  );

export const drawings = {
  lost,

  /** How it works: a request and its answer, with the names of their parts. */
  messages: () =>
    figure(
      parts(
        message('The request', 'POST /orders HTTP/1.1', ['Host: localhost:3000', 'Content-Type: application/json', 'Content-Length: 17'], '{"drink":"latte"}'),
        message('The answer', 'HTTP/1.1 201 Created', ['Content-Type: application/json; charset=utf-8', 'Content-Length: 24'], '{"id":1,"drink":"latte"}'),
      ),
      'In the request, the first line is like the name of a function, and the body is like its arguments. The answer has the same four parts.',
    ),
};
