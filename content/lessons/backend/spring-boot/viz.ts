// The drawings of the lesson about Spring Boot.
//
// The idea of "See it": a note like @PostMapping calls nothing by itself. Spring Boot reads it at the start, and that decides
// what the service can do. The reader takes a note away, and sees what is left: the objects, the paths and two answers.
// Everything that differs from the complete service is marked, and the old value is struck through next to it.
// A very small Spring Boot in this file works it out. It says the same as the real one for 80 combinations of notes.
//
// The idea of "door" in "Think like a senior": @Transactional works in the object that stands in front of yours.
// The reader sees the way of the call: it goes through the proxy, or it stays inside of one object and never meets it again.
// As long as all goes well, only the lines for the database show the difference.

import { html, type Html } from '../../../../site/html.ts';
import { arrow, box, column, lines, part, parts, row, seeIt, sequence, table } from '../../../../site/viz/kit.ts';

// --- A very small Spring Boot ------------------------------------------------------

type Note = 'controller' | 'get' | 'post' | 'status' | 'body' | 'service';
type Program = { off: Note[]; isSecure: boolean };
type Answer = { status: number; body: string };
type Running = { objects: string[]; paths: { get: boolean; post: boolean }; post: Answer; get: Answer };

const REASONS: Record<number, string> = { 401: 'Unauthorized', 404: 'Not Found', 405: 'Method Not Allowed' };

/** The answer that Spring Boot makes by itself. The real one also has the time and the path in it. Security sends no text. */
const refuse = (status: number): Answer => ({ status, body: status === 401 ? '' : `{"status":${status},"error":"${REASONS[status]}", ...}` });

/** Starts the program with the notes that are left. Without a start, there is no answer at all. */
export function start({ off, isSecure }: Program): Running | undefined {
  const has = (note: Note): boolean => !off.includes(note);
  if (has('controller') && !has('service')) return undefined;

  const paths = { get: has('controller') && has('get'), post: has('controller') && has('post') };
  const missing = paths.get || paths.post ? 405 : 404;
  const order = `{"id":1,"drink":${has('body') ? '"latte"' : 'null'}}`;
  const post = isSecure ? refuse(401) : paths.post ? { status: has('status') ? 201 : 200, body: order } : refuse(missing);
  const get = isSecure ? refuse(401) : paths.get ? { status: 200, body: paths.post ? `[${order}]` : '[]' } : refuse(missing);
  return { objects: [...(has('controller') ? ['OrderController'] : []), ...(has('service') ? ['OrderBook'] : [])], paths, post, get };
}

function explain(program: Program): string {
  const { off, isSecure } = program;
  const running = start(program);
  const isOff = (note: Note): boolean => off.includes(note);
  if (!running) return 'This is the only note that stops the start. The controller needs an OrderBook, and nobody told Spring Boot to make one. This mistake is loud, so it never reaches a guest.';
  if (isSecure && off.length > 0) return 'Every request needs a login first, so none of them reaches your code. What is missing there stays hidden, until the day when you open the paths.';
  if (isSecure) return 'No line of the code is different. One more package is there, so Spring Boot closes every path, until you say who may come in. The shop is closed for all guests.';
  if (isOff('controller')) return 'The service starts, and nothing complains. But no note says that this class takes requests. So Spring Boot never looks at the paths in it, and every guest gets a 404.';
  if (isOff('get') && isOff('post')) return 'Both functions are still there, and they still compile. But no path leads to them, so nobody ever calls them.';
  if (isOff('post')) return 'Now no guest can order. The path exists, but only for GET, so the number is 405 and not 404. The start says nothing about it.';
  if (isOff('body')) return 'No error at the start, a good number for the guest, and an order without a drink. Spring now looks for the drink in the address, like /orders?drink=latte.';
  if (isOff('get')) return 'Guests can order, and the kitchen does not see it. The path exists, but only for POST, so the number is 405.';
  if (isOff('status')) return 'The order is fine, and only the number is another one. Spring Boot sends 200 when you say nothing. A test that waits for 201 is red now.';
  return 'All notes are there, so Spring Boot made two objects and knows two paths. Take one note away. Which one stops the start, and which one ruins every order without an error?';
}

// --- See it: take a note away -------------------------------------------------------

const code = (text: string): Html => html`<span class="v-code-line">${text}</span>`;

const noteLine = ({ off }: Program, note: Note, text: string): Html =>
  html`<button class="v-note" type="button" data-tap="note" data-value="${note}" aria-pressed="${!off.includes(note)}">${/^ */.exec(text)![0]}<span>${text.trimStart()}</span></button>`;

const drawCode = (program: Program): Html => html`<div class="v-code">${[
  noteLine(program, 'controller', '@RestController'),
  code('class OrderController {'),
  noteLine(program, 'get', '  @GetMapping("/orders")'),
  code('  List<Order> all() { ... }'),
  noteLine(program, 'post', '  @PostMapping("/orders")'),
  noteLine(program, 'status', '  @ResponseStatus(CREATED)'),
  code('  Order take('),
  noteLine(program, 'body', '    @RequestBody'),
  code('    NewOrder wish) { ... }'),
  code('}'),
  noteLine(program, 'service', '@Service'),
  code('class OrderBook { ... }'),
]}</div>`;

/** What the complete service has. Everything else is compared with it. */
const FULL = start({ off: [], isSecure: false })!;

const gone = (text: string): Html => html`<span class="d-line-gone">${text}</span>`;

function drawAnswer({ status, body }: Answer, full: Answer): Html {
  const isGood = status < 300;
  const isBodyNew = isGood && body !== full.body;
  return lines(
    ...(status === full.status ? [] : [{ text: `${full.status}`, look: 'gone' as const }]),
    { text: `${status}`, look: status === full.status ? 'topic' : isGood ? 'now' : 'warn' },
    ...(body ? [isBodyNew ? { text: body, look: body.includes('null') ? ('warn' as const) : ('now' as const) } : body] : []),
  );
}

function drawObjects(objects: string[]): Html {
  const names = FULL.objects.map((name) => (objects.includes(name) ? html`${name}` : gone(name)));
  return html`${names.map((name, index) => html`${index > 0 && ', '}${name}`)}`;
}

/** Who gets a request for this path. Without the right note, nobody does. */
const drawPath = (isThere: boolean, name: string): string | Html => (isThere ? `calls ${name}` : html`${gone(`calls ${name}`)} <span class="d-line-now">nobody</span>`);

export default seeIt<Program>({
  kind: 'Break it',
  title: 'Take a note away from the order service',
  start: { off: [], isSecure: false },
  draw: (program) => {
    const running = start(program);
    return parts(
      part('1. The code. Tap on a note to take it away', drawCode(program)),
      part(
        '2. What Spring Boot makes of it at the start',
        running
          ? table(
              ['It has', ''],
              ['Objects', drawObjects(running.objects)],
              ...(program.isSecure ? [['Every path', { text: 'needs a login first', look: 'now' as const }]] : []),
              ['GET /orders', drawPath(running.paths.get, 'all()')],
              ['POST /orders', drawPath(running.paths.post, 'take()')],
            )
          : lines({ text: 'APPLICATION FAILED TO START', look: 'warn' }, "OrderController required a bean of type 'OrderBook' that could not be found."),
      ),
      part('3. A guest sends POST /orders {"drink":"latte"}', running ? drawAnswer(running.post, FULL.post) : box({ label: 'no answer', look: 'dashed' })),
      part('4. The kitchen sends GET /orders', running ? drawAnswer(running.get, FULL.get) : box({ label: 'no answer', look: 'dashed' })),
    );
  },
  words: explain,
  taps: {
    note: (program, value) => {
      const note = value as Note;
      return { ...program, off: program.off.includes(note) ? program.off.filter((other) => other !== note) : [...program.off, note] };
    },
  },
  controls: [{ label: 'Add the security package', tap: (program) => ({ ...program, isSecure: !program.isSecure }), on: ({ isSecure }) => isSecure }],
});

// --- How it works: from main to the first request ------------------------------------

type Scene = { now: 'main' | 'classes' | 'packages' | 'objects' | 'paths' | 'port' | 'request'; found?: boolean; plans?: boolean; objects?: boolean; paths?: boolean; isOpen?: boolean };

function drawStart({ now, found = false, plans = false, objects = false, paths = false, isOpen = false }: Scene): Html {
  const look = (isThere: boolean, isNow: boolean) => (isNow ? 'now' : isThere ? 'topic' : 'dashed');
  const file = (name: string, note: string) => box({ label: name, note: found ? note : 'a class', look: now === 'classes' ? 'now' : 'quiet', key: `class-${name}` });
  const object = (name: string, from?: string) => box({ label: name, note: objects ? 'one object' : 'not there yet', look: look(objects, now === 'objects'), ...(objects && { key: `object-${name}`, from }) });
  const path = (label: string, calls: string) =>
    box({ label, note: paths ? `calls ${calls}` : 'nobody', look: look(paths, now === 'paths' || (now === 'request' && calls === 'take()')) });
  return column(
    box({
      label: 'What you wrote',
      look: now === 'main' ? 'now' : 'quiet',
      inside: row(file('OrderController', '@RestController'), file('OrderBook', '@Service')),
    }),
    html`<div class="v-gap"></div>`,
    box({
      label: 'Spring Boot',
      inside: parts(
        part('Its objects', parts(row(object('OrderController', 'class-OrderController'), object('OrderBook', 'class-OrderBook')), box({ label: '10 connections', note: objects ? 'to the database' : plans ? 'planned' : 'not there yet', look: look(objects, now === 'packages' || now === 'objects') }))),
        part('Its paths', row(path('GET /orders', 'all()'), path('POST /orders', 'take()'))),
        part('Its door', box({ label: 'Port 3000', note: now === 'request' ? 'POST /orders {"drink":"latte"}' : isOpen ? 'open' : plans ? 'planned' : 'closed', look: look(isOpen, now === 'port' || now === 'packages' || now === 'request') })),
      ),
    }),
  );
}

const startUp = sequence({
  title: 'From main to the first request',
  steps: [
    {
      name: 'main gives the control away',
      drawing: drawStart({ now: 'main' }),
      words: 'Your main has one line, SpringApplication.run. From here on, your code waits until somebody calls it.',
    },
    {
      name: 'It finds the classes with a note',
      drawing: drawStart({ now: 'classes', found: true }),
      words: 'It looks into the folder of main, and into everything below it. A class in another place stays invisible, also with a perfect note.',
    },
    {
      name: 'It looks which packages are there',
      drawing: drawStart({ now: 'packages', found: true, plans: true }),
      words: 'The package for the web is there, so it plans a web server. The one for PostgreSQL is there too, so it plans 10 connections.',
    },
    {
      name: 'It makes one object of each class',
      drawing: drawStart({ now: 'objects', found: true, plans: true, objects: true }),
      words: 'The controller asks for an OrderBook in its constructor, so this one comes first. You never write new.',
    },
    {
      name: 'It writes down the paths',
      drawing: drawStart({ now: 'paths', found: true, plans: true, objects: true, paths: true }),
      words: 'It reads the notes of the controller once, and makes a table: this method and this path call this function.',
    },
    {
      name: 'It opens the port',
      drawing: drawStart({ now: 'port', found: true, plans: true, objects: true, paths: true, isOpen: true }),
      words: 'Only now a guest can reach it. A missing object stopped the start before this moment, so no guest ever saw that mistake.',
    },
    {
      name: 'A request comes, and it calls you',
      drawing: drawStart({ now: 'request', found: true, plans: true, objects: true, paths: true, isOpen: true }),
      words: 'It turns the text into a NewOrder, calls take(), and turns your result into JSON. None of these lines are yours.',
    },
  ],
});

// --- Think like a senior: past the door ------------------------------------------------

type Call = { isOwnClass: boolean; hasNumber: boolean };

const CUPS = 10;

/** One tea. What the database gets, and what is left after it. */
function save({ isOwnClass, hasNumber }: Call) {
  const isTogether = isOwnClass;
  const takes = hasNumber || !isTogether;
  return { isTogether, cups: takes ? CUPS - 1 : CUPS, orders: hasNumber ? 1 : 0, status: hasNumber ? 201 : 500 };
}

/** The way of the call, from the top down. The proxy stands in front of the object that has the note in its class. */
function drawWay({ isOwnClass, hasNumber }: Call): Html {
  const take = (call: string) => ['take(drink) {', '  no = taxes.next();', { text: `  ${call}`, look: 'now' as const }, '}'];
  const save = [{ text: '@Transactional', look: isOwnClass ? ('topic' as const) : ('quiet' as const) }, 'save(...) { ... }'];
  const object = (label: string, ...code: Parameters<typeof lines>) => box({ label, note: 'your object', inside: lines(...code) });
  const comesIn = arrow('take("tea")');
  return isOwnClass
    ? column(
        comesIn,
        object('OrderBook', ...take('store.save(drink, no);')),
        arrow('', 'now'),
        box({ label: 'Proxy of OrderStore', note: `save() has a note, so it sends BEGIN and ${hasNumber ? 'COMMIT' : 'ROLLBACK'}`, look: 'topic' }),
        arrow(),
        object('OrderStore', ...save),
      )
    : column(
        comesIn,
        box({ label: 'Proxy of OrderBook', note: 'take() has no note, so it sends nothing' }),
        arrow(),
        object('OrderBook', ...take('save(drink, no);'), ...save),
      );
}

const door = seeIt<Call>({
  kind: 'Switch',
  title: 'One tea, and one number from the tax tool',
  start: { isOwnClass: false, hasNumber: true },
  draw: (call) => {
    const { isTogether, cups, orders, status } = save(call);
    const isLost = cups + orders !== CUPS;
    return parts(
      part('The way of the call', drawWay(call)),
      part(
        'What the database gets',
        lines(
          ...(isTogether ? [{ text: 'BEGIN', look: 'topic' as const }] : []),
          'UPDATE drinks SET cups ...',
          'INSERT INTO orders ...',
          ...(call.hasNumber ? [] : [{ text: 'ERROR: null value in column "tax_number"', look: 'warn' as const }]),
          ...(isTogether ? [{ text: call.hasNumber ? 'COMMIT' : 'ROLLBACK', look: 'topic' as const }] : []),
        ),
      ),
      row(
        box({ label: `${cups} cups`, note: `${CUPS} before`, look: isLost ? 'now' : 'quiet' }),
        box({ label: `${orders} ${orders === 1 ? 'order' : 'orders'}`, note: '0 before', look: isLost ? 'now' : 'quiet' }),
        box({ label: `${status}`, note: 'for the guest' }),
      ),
    );
  },
  words: ({ isOwnClass, hasNumber }) =>
    isOwnClass && hasNumber ? 'The call goes from one object to another, so it goes through the proxy. BEGIN and COMMIT are there.'
    : isOwnClass ? 'The order fails, and the cup is back. This is what the note promised.'
    : hasNumber ? 'One cup less, one order more, and 201 for the guest. All tests are green. But look at the lines for the database: where is BEGIN?'
    : 'One cup is gone, and there is no order for it. The call to save() never left the object, so the proxy did not see it.',
  controls: [
    {
      ask: 'Where is save()?',
      choose: [
        { label: 'In the same class', tap: (call) => ({ ...call, isOwnClass: false }), on: ({ isOwnClass }) => !isOwnClass },
        { label: 'In a class of its own', tap: (call) => ({ ...call, isOwnClass: true }), on: ({ isOwnClass }) => isOwnClass },
      ],
    },
    {
      ask: 'What does the tax tool answer?',
      choose: [
        { label: 'A number', tap: (call) => ({ ...call, hasNumber: true }), on: ({ hasNumber }) => hasNumber },
        { label: 'Nothing', tap: (call) => ({ ...call, hasNumber: false }), on: ({ hasNumber }) => !hasNumber },
      ],
    },
  ],
});

export const drawings = { start: startUp, door };
