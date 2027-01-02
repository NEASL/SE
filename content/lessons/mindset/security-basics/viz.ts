// The drawings of the lesson about security basics.
//
// The idea of "See it": the loud lines of a log got a "no", and the attack looks like every good request.
// The reader finds it, and then chooses a repair. A very small order service runs the same evening again with this repair,
// and the stranger in this file does not give up after one try. So most repairs cost the stranger a minute, and not more.
// The question of the reader: "which repair would have stopped it, and who else notices that repair?"
// Only what the repair changed has the accent colour, with the old number struck through next to it. So no change at all is easy to see too.
// We sent the same requests to the real service, once with each repair that changes its code, and both logs are the same.
//
// "way" in "How it works" shows what HTTPS hides, and from whom. The bytes are real, from a connection with TLS 1.3.
// The warning colour means the same in both: somebody gets what is not for them.

import { html, raw, type Html } from '../../../../site/html.ts';
import { chevron } from '../../../../site/icons/icons.ts';
import { lines, part, parts, seeIt, table } from '../../../../site/viz/kit.ts';

// --- A very small order service, with the hole ---------------------------------------------

type Repair = 'none' | 'https' | 'packages' | 'login' | 'folder' | 'check';
type Call = { method: 'GET' | 'POST'; path: string; /** Who is logged in: nobody, or a guest. */ isGuest?: boolean; /** Does the password fit? */ isRight?: boolean };
type Answer = { status: number; body: string };

const KEY = 'all 241 bytes of private.pem';
const TEA = 'Black tea and water';

/** The files of the service. Names begin in the folder "order-service", where the program runs. */
const filesWith = (repair: Repair): Record<string, string> => ({
  'info/tea.txt': TEA,
  'token.js': repair === 'folder' ? "readFileSync('../keys/private.pem')" : "readFileSync('private.pem')",
  [repair === 'folder' ? '../keys/private.pem' : 'private.pem']: KEY,
});

/** What the operating system makes of a path like info/../private.pem. */
function resolve(path: string): string {
  const way: string[] = [];
  for (const step of path.split('/')) {
    if (step === '..' && way.length > 0 && way.at(-1) !== '..') way.pop();
    else if (step !== '.' && step !== '') way.push(step);
  }
  return way.join('/');
}

export function serve({ method, path, isGuest = false, isRight = false }: Call, repair: Repair): Answer {
  const pleaseLogIn = { status: 401, body: '{"error":"Please log in"}' };
  if (path === '/login' && method === 'POST') return isRight ? { status: 204, body: '' } : { status: 401, body: '{"error":"Wrong name or password"}' };
  if (path === '/orders' && method === 'POST') return { status: 201, body: '{"id":3,"drink":"tea","cents":280,"note":null}' };
  if (path === '/orders/2') return isGuest ? { status: 404, body: '{"error":"No such order"}' } : pleaseLogIn; // guest 1 asks for the order of guest 2
  if (path === '/revenue') return isGuest ? { status: 403, body: '{"error":"Not for your role"}' } : pleaseLogIn;

  const [, name] = /^\/info\/([^/]+)$/.exec(path) ?? [];
  if (!name) return { status: 404, body: `Cannot GET ${path}` };
  if (repair === 'login' && !isGuest) return pleaseLogIn;
  const file = `info/${decodeURIComponent(name)}`;
  if (repair === 'check' && !resolve(file).startsWith('info/')) return { status: 403, body: 'Forbidden' };
  const text = filesWith(repair)[resolve(file)];
  return text === undefined ? { status: 500, body: `Error: ENOENT: no such file or directory, open '${file}'` } : { status: 200, body: text };
}

// --- The evening ------------------------------------------------------------------------------

type Line = { id: string; time: string; call: Call; isThief?: boolean };

const BEFORE: Line[] = [
  { id: 'tea', time: '21:40', call: { method: 'GET', path: '/info/tea.txt' } },
  { id: 'order', time: '21:41', call: { method: 'POST', path: '/orders' } },
  { id: 'env', time: '21:43', call: { method: 'GET', path: '/.env' } },
  { id: 'wordpress', time: '21:43', call: { method: 'GET', path: '/wp-login.php' } },
  { id: 'password', time: '21:44', call: { method: 'POST', path: '/login' } },
  { id: 'other', time: '21:46', call: { method: 'GET', path: '/orders/2', isGuest: true } },
];
const AFTER: Line[] = [{ id: 'revenue', time: '21:49', call: { method: 'GET', path: '/revenue', isGuest: true } }];

/** The stranger reads each answer, and then thinks about the next try. */
function thief(repair: Repair): Line[] {
  const tries: Line[] = [];
  const send = (time: string, call: Call): Answer => {
    tries.push({ id: `try-${tries.length + 1}`, time, call, isThief: true });
    return serve(call, repair);
  };
  const first: Call = { method: 'GET', path: '/info/..%2Fprivate.pem' };
  const { status } = send('21:47', first);
  if (status === 401) {
    send('21:48', { method: 'POST', path: '/login', isRight: true });
    send('21:48', { ...first, isGuest: true });
  }
  if (status === 500) {
    const code = send('21:48', { method: 'GET', path: '/info/..%2Ftoken.js' }).body;
    const place = /'(.+)'/.exec(code)![1]!;
    send('21:48', { method: 'GET', path: `/info/${`../${place}`.replaceAll('/', '%2F')}` });
  }
  return tries;
}

export const evening = (repair: Repair): Line[] => [...BEFORE, ...thief(repair), ...AFTER];

const hasKey = (repair: Repair): boolean => thief(repair).some(({ call }) => serve(call, repair).body === KEY);

// --- See it: find the line, and then the repair --------------------------------------------------

type State = { line?: string; repair: Repair; /** What the reader did last. The words are about this. */ did: 'line' | 'repair' };

const ABOUT_LINE: Record<string, string> = {
  tea: 'A guest wants to know what is in the tea. This text is for everybody, so 200 is right.',
  order: 'A guest orders a tea, without a login. We wanted it like this.',
  env: 'A program tries this address on every server that it finds. It looks dangerous, but the service said no.',
  wordpress: 'This is the login page of a program that we do not even have. The same search, and the same no.',
  password: 'A wrong password. One such line is a typing mistake, and 500 of them are an attack.',
  other: 'Guest 1 tries the order of guest 2, and gets a no. Somebody is curious, but nothing got out.',
  revenue: 'A guest asks for the revenue, and the service knows the role. A no is a good line in a log.',
};

const ABOUT_REPAIR: Record<Repair, string> = {
  none: 'This is the evening as it was. One line gave our key away.',
  https: 'Our shop had it on this evening too, so not one line is different. HTTPS hides the attack from everybody on the way, and then hands it to our service.',
  packages: 'Not one line is different. The hole is in our own code, and no update of a package repairs that.',
  login: 'The stranger logs in, as every guest can, and tries again. And the first line is a no now: a guest with an allergy cannot read what is in the tea.',
  folder: 'This cost the stranger one minute. Our own code says where the key is now, and our program may read it there too.',
  check: 'The name leads out of the folder, so the service says no. And the guest still gets the text about the tea.',
};

function explain({ line, repair, did }: State): string {
  if (did === 'repair') return ABOUT_REPAIR[repair];
  const chosen = evening(repair).find(({ id }) => id === line);
  if (!chosen) return 'Eight requests, and one of them took our private key along. Tap on a line to see what came back.';
  const { status, body } = serve(chosen.call, repair);
  if (chosen.id === 'tea' && status === 401) return 'A guest wants to know what is in the tea, and must open an account first. This is the price of this repair.';
  if (!chosen.isThief) return ABOUT_LINE[chosen.id]!;
  if (body === KEY) return 'Here it is. The name leads out of the folder "info", and the service hands out our key. The loud lines all got a no, and this one says 200, like every good request.';
  if (status === 200) return 'The stranger reads our own code. It says where the key is, so the next line is clear.';
  if (status === 204) return 'The stranger has an account, like every other guest. For the service, this is a good login.';
  if (status === 500) return 'The key is not there any more. The stranger learns this from our error, and goes on.';
  return 'The service says no. The stranger gets nothing, and the line in the log is still worth a look.';
}

/** The number that this line had on the evening as it was. A new try of the stranger had none. */
function oldStatus(id: string): number | undefined {
  const old = evening('none').find((line) => line.id === id);
  return old && serve(old.call, 'none').status;
}

/** What the service sent back, right under the line of the log. */
function drawAnswer({ call }: Line, repair: Repair): Html {
  const { status, body } = serve(call, repair);
  return lines(`HTTP/1.1 ${status}`, body === KEY ? { text: body, look: 'warn' } : body || 'no text');
}

/** A long address may only break after a folder. */
const drawPath = (path: string): Html[] => path.split(/(?<=\/|%2F)/).map((piece, index) => html`${index > 0 && raw('<wbr>')}${piece}`);

/** One line of the log. It opens and closes like the closed blocks of a lesson. */
const drawLine = ({ line: chosen, repair }: State, line: Line): Html => {
  const { status } = serve(line.call, repair);
  const old = oldStatus(line.id);
  const isOpen = line.id === chosen;
  const now = raw(' class="d-line-now"');
  return html`<div class="v-line"><button class="v-request" type="button" data-tap="line" data-value="${line.id}" aria-expanded="${isOpen}"><span class="v-time">${line.time}</span><span${old === undefined && now}>${line.call.method} ${drawPath(line.call.path)}${old === undefined && html`<span class="v-more">one more try</span>`}</span><span>${old !== undefined && old !== status && html`<span class="d-line-gone">${old}</span> `}<span${old !== status && now}>${status}</span></span>${chevron}</button>${isOpen && drawAnswer(line, repair)}</div>`;
};

export default seeIt<State>({
  kind: 'Find it',
  title: 'One of these requests took our key',
  start: { repair: 'none', did: 'line' },
  draw: (state) => {
    const tea = serve(BEFORE[0]!.call, state.repair);
    return parts(
      part('requests.log of the order service. Tap on a line', html`<div class="v-log">${evening(state.repair).map((line) => drawLine(state, line))}</div>`),
      part(
        'At the end of the evening',
        table(
          ['Who', 'Has'],
          ['The stranger', hasKey(state.repair) ? { text: 'our private key', look: 'warn' } : { text: 'nothing', look: 'now' }],
          ['The guest who asks about the tea', tea.status === 200 ? `"${tea.body}"` : { text: 'no answer: "Please log in"', look: 'now' }],
        ),
      ),
    );
  },
  words: explain,
  taps: { line: (state, line) => (line === state.line ? { repair: state.repair, did: state.repair === 'none' ? 'line' : 'repair' } : { ...state, line, did: 'line' }) },
  controls: [
    {
      ask: 'The same evening, with one repair from the day before',
      choose: (
        [
          ['Nothing', 'none'],
          ['HTTPS', 'https'],
          ['New packages', 'packages'],
          ['A login for this path', 'login'],
          ['The key in another folder', 'folder'],
          ['Check the name', 'check'],
        ] as const
      ).map(([label, repair]) => ({ label, on: (state: State) => state.repair === repair, tap: (state: State) => ({ ...state, repair, did: 'repair' as const }) })),
    },
  ],
});

// --- How it works: what HTTPS hides, and from whom ---------------------------------------------------

type Way = { isHttps: boolean; what: 'login' | 'attack' };

const PASSWORD = '{"name":"guest1","password":"my-real-password"}';
const MESSAGES = {
  login: { text: ['POST /login HTTP/1.1', 'Host: coffee.example', '', PASSWORD], bytes: '17 03 03 00 d9 48 37 fc 74 f3 a5 85 f5 5a c4 dd ca ba 21 3f ab b8 43 ee ...', length: 222 },
  attack: { text: ['GET /info/..%2Fprivate.pem HTTP/1.1', 'Host: coffee.example'], bytes: '17 03 03 00 78 89 51 a6 43 53 26 07 4e 6c e0 91 84 8a d3 08 84 b7 fc cc ...', length: 125 },
};

const way = seeIt<Way>({
  kind: 'Switch',
  title: 'Who can read this request?',
  start: { isHttps: false, what: 'login' },
  draw: ({ isHttps, what }) => {
    const { text, bytes, length } = MESSAGES[what];
    const warn = (line: string, isBad: boolean) => (isBad ? { text: line, look: 'warn' as const } : line);
    return parts(
      part(what === 'login' ? '1. The phone of guest 1 sends' : '1. The stranger sends', lines(...text)),
      part(
        '2. Somebody in the same Wi-Fi sees',
        isHttps ? lines('coffee.example', { text: bytes, look: 'now' }, `${length} bytes`) : lines(...text.map((line) => warn(line, line === PASSWORD))),
      ),
      part('3. The order service gets', lines(...text.map((line) => warn(line, line.includes('private.pem'))))),
    );
  },
  words: ({ isHttps, what }) => {
    if (what === 'login') {
      return isHttps
        ? 'The Wi-Fi sees the name of our shop, and how much travels. The password is safe on its way, and our service can read it at the end.'
        : 'Everybody in this Wi-Fi can read the password, and change the request on its way. Every other network between the phone and us can do it too.';
    }
    return isHttps
      ? 'Now nobody on the way can read the attack, and it still arrives. HTTPS protects every request on its way, also a bad one.'
      : 'Everybody can read the attack, and nobody stops it. For a network, it is a request like any other.';
  },
  controls: [
    {
      ask: 'The connection',
      choose: [
        { label: 'With HTTP', on: ({ isHttps }) => !isHttps, tap: (state) => ({ ...state, isHttps: false }) },
        { label: 'With HTTPS', on: ({ isHttps }) => isHttps, tap: (state) => ({ ...state, isHttps: true }) },
      ],
    },
    {
      ask: 'What travels?',
      choose: [
        { label: 'The login of a guest', on: ({ what }) => what === 'login', tap: (state) => ({ ...state, what: 'login' }) },
        { label: 'The attack', on: ({ what }) => what === 'attack', tap: (state) => ({ ...state, what: 'attack' }) },
      ],
    },
  ],
});

export const drawings = { way };
