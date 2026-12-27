// The drawings of the Postman lesson.
//
// The idea of "See it": a run counts only what you asked. The reader breaks the service, saves tests, and chooses the place.
// A very small service and a very small Postman in this file work out what happens, and what the run prints about it.
// Without a test, a 500 also ends with "0 failed". And in the shop, a green run leaves a real order behind.
//
// The idea of "gap": the same name can have a value in four places, and the narrowest place wins.
//
// The idea of "cors" in "Think like a senior": a browser looks for a permission, and Postman does not.
// So the reader sees who stops what, and that the service did its work in one of the two cases.

import type { Html } from '../../../../site/html.ts';
import { box, lines, part, parts, row, seeIt, stack, table, tapBox } from '../../../../site/viz/kit.ts';

// --- See it: what a run knows -------------------------------------------------------

/** The two environments. The address of the shop is invented: ".example" never exists. "at" is what an error names. */
const PLACES = {
  laptop: { name: 'My laptop', url: 'http://localhost:3000', at: '127.0.0.1:3000', orders: 0 },
  shop: { name: 'The shop', url: 'https://coffee.example', at: '203.0.113.7:443', orders: 41 },
} as const;
type Place = keyof typeof PLACES;

type Service = 'works' | 'breaks' | 'loses' | 'off';
type Answer = { status: string; body: string; order?: { id: number; drink?: string | undefined } };

/** One order for a latte arrives. When the service is off, there is no answer at all. */
function serve(service: Service, id: number): Answer | undefined {
  const sent: { drink?: string; name?: string } = { drink: 'latte' };
  const made = (order: { id: number; drink?: string | undefined; name?: string | undefined }): Answer => ({ status: '201 Created', body: JSON.stringify(order), order });
  switch (service) {
    case 'works':
      return made({ id, drink: sent.drink });
    case 'loses': // somebody gave the field a new name, so this service reads a field that nobody sends
      return made({ id, name: sent.name });
    case 'breaks':
      return { status: '500 Internal Server Error', body: '<!DOCTYPE html> ...' };
    case 'off':
      return undefined;
  }
}

/** A test is a function that throws an error, or not. The real Postman works in the same way, and these are its messages. */
const TESTS = {
  number: {
    name: 'The order is made',
    asks: 'The number is 201',
    check: ({ status }: Answer) => {
      const code = Number.parseInt(status, 10);
      if (code !== 201) throw new Error(`expected ${code} to equal 201`);
    },
  },
  drink: {
    name: 'It is the drink that I sent',
    asks: 'The drink is latte',
    check: ({ body }: Answer) => {
      if (body.startsWith('<')) throw new Error("Unexpected token '<' at 1:1");
      const { drink } = JSON.parse(body) as { drink?: string };
      if (drink !== 'latte') throw new Error(`expected ${drink ? `'${drink}'` : 'undefined'} to equal 'latte'`);
    },
  },
};
type TestName = keyof typeof TESTS;

type Line = { text: string; look?: 'warn' };
type State = { place: Place; service: Service; saved: TestName[] };

/** One run: fill the gap, send the request, call each saved test, and count. */
function run({ place, service, saved }: State) {
  const { url, at, orders } = PLACES[place];
  const answer = serve(service, orders + 1);
  const tests = (Object.keys(TESTS) as TestName[]).filter((name) => answer && saved.includes(name)).map((id) => {
    const { name, check } = TESTS[id];
    try {
      check(answer!);
      return { name };
    } catch (error) {
      return { name, error: (error as Error).message };
    }
  });
  const failed = tests.filter(({ error }) => error).length;
  return { answer, tests, failed, sent: `POST ${url}/orders`, error: answer ? undefined : `connect ECONNREFUSED ${at}`, exitCode: answer && failed === 0 ? 0 : 1 };
}

/** What the run prints. The number in front of a red test comes from the tool too. */
function printed({ answer, tests, sent, error }: ReturnType<typeof run>): Html {
  let red = 0;
  return lines(
    '→ New order',
    `${sent} [${answer?.status ?? 'errored'}]`,
    ...(error ? [{ text: error, look: 'warn' as const }] : []),
    ...tests.flatMap((test): Line[] => (test.error ? [{ text: `${(red += 1)}. ${test.name}`, look: 'warn' }, { text: `   ${test.error}`, look: 'warn' }] : [{ text: `✓  ${test.name}` }])),
  );
}

function explain(state: State): string {
  const { answer, tests, failed } = run(state);
  const inShop = state.place === 'shop';
  if (!answer) return 'Nobody answers, so the run fails, also without a test. This is the only problem that a run finds by itself.';
  if (state.service === 'breaks') {
    if (tests.length === 0) return 'The service is broken, and the run says 0 failed. A 500 is an answer too, and no test looked at it: 0 assertions ran.';
    if (!state.saved.includes('number')) return 'The run is red now. This test wanted JSON, and got a page in HTML. So it finds the problem, but its message does not name the 500.';
    if (inShop) return 'Now the run is red, and the exit code is 1. But this is the real shop, so the guests see the same 500.';
    return 'Now the run is red, and the exit code is 1. So a script can stop here, before a guest sees the 500.';
  }
  if (state.service === 'loses') {
    const where = inShop ? ' And it is on the list of the real shop now.' : '';
    if (tests.length === 0) return `The number is fine, but this order has no drink. Nobody asked for the drink, so the run says 0 failed.${where}`;
    if (failed === 0) return `One test ran, and it is green. But it looks only at the number, and this order has no drink.${where}`;
    return `Only a look at the data finds this. The number was 201 the whole time.${where}`;
  }
  if (inShop) return 'Everything is green, and the kitchen of the real shop makes a latte that no guest ordered. A run tells you about the answer, and not about what it left behind.';
  if (tests.length === 0) return 'All is well, and the run says 0 failed. Now let the service answer 500. Guess first: what will the run say?';
  return `All is well, and this time you know it, because ${tests.length === 1 ? 'one test looked. Which problem can it' : 'two tests looked. Which problem can they'} still miss?`;
}

export default seeIt<State>({
  kind: 'Break it',
  title: 'What does "0 failed" tell you?',
  start: { place: 'laptop', service: 'works', saved: [] },
  draw: (state) => {
    const result = run(state);
    const { answer, tests, failed, exitCode } = result;
    const saysNothing = state.service !== 'works' && exitCode === 0;
    const left = (place: Place) => {
      const order = place === state.place ? answer?.order : undefined;
      return part(PLACES[place].name, order ? box({ label: order.drink ?? 'no drink', note: `id ${order.id}`, look: place === 'shop' ? 'now' : 'topic' }) : box({ label: 'nothing', note: 'no new order', look: 'dashed' }));
    };
    return parts(
      part('The saved request', lines('method: POST', 'url: {{base_url}}/orders', 'body: {"drink":"latte"}')),
      part(
        'Its tests. Tap to save one',
        row(...(Object.keys(TESTS) as TestName[]).map((id) => {
          const isOn = state.saved.includes(id);
          return tapBox({ label: TESTS[id].asks, note: isOn ? 'saved' : 'not saved', look: isOn ? 'topic' : 'dashed', tap: ['save', id], isOn });
        })),
      ),
      part(
        'What the run says',
        printed(result),
        table(
          ['Count', 'executed', 'failed'],
          ['requests', '1', answer ? '0' : { text: '1', look: 'warn' }],
          ['assertions', saysNothing ? { text: String(tests.length), look: 'now' } : String(tests.length), failed > 0 ? { text: String(failed), look: 'warn' } : saysNothing ? { text: '0', look: 'now' } : '0'],
        ),
        lines(`exit code ${exitCode}: a script ${exitCode === 0 ? 'goes on' : 'stops here'}`),
      ),
      part('What the run leaves behind', row(left('laptop'), left('shop'))),
    );
  },
  words: explain,
  taps: {
    save: (state, id) => ({ ...state, saved: state.saved.includes(id as TestName) ? state.saved.filter((other) => other !== id) : [...state.saved, id as TestName] }),
  },
  controls: [
    {
      ask: 'The service',
      choose: ([['works', 'Works'], ['breaks', 'Answers 500'], ['loses', 'Loses the drink'], ['off', 'Is off']] as const).map(([service, label]) => ({
        label,
        tap: (state) => ({ ...state, service }),
        on: (state) => state.service === service,
      })),
    },
    {
      ask: 'The place',
      choose: (Object.keys(PLACES) as Place[]).map((place) => ({ label: PLACES[place].name, tap: (state) => ({ ...state, place }), on: (state) => state.place === place })),
    },
  ],
});

// --- How it works: who fills the gap ---------------------------------------------------

/** From wide to narrow. The last one that has a value wins. */
const SCOPES = [
  { id: 'collection', label: 'The collection', url: 'http://localhost:3000' },
  { id: 'environment', label: 'The environment "The shop"', url: 'https://coffee.example' },
  { id: 'command', label: 'The command line', url: 'http://localhost:4000' },
  { id: 'script', label: 'A script before the request', url: 'http://localhost:5000' },
];

const gap = seeIt<{ on: string[] }>({
  kind: 'Switch',
  title: 'Where does this order go?',
  start: { on: ['collection', 'environment'] },
  draw: ({ on }) => {
    const winner = SCOPES.filter(({ id }) => on.includes(id)).at(-1);
    return parts(
      part('The saved request', lines('POST {{base_url}}/orders')),
      part(
        'Who has a value for base_url? Tap to change it',
        stack(...SCOPES.map(({ id, label, url }) => {
          const isOn = on.includes(id);
          const wins = winner?.id === id;
          return tapBox({ label, note: !isOn ? 'no value' : wins ? `${url} wins` : `${url} is hidden`, look: wins ? 'now' : isOn ? 'quiet' : 'dashed', tap: ['turn', id], isOn: wins });
        })),
      ),
      part(
        'What Postman does',
        winner
          ? lines({ text: `POST ${winner.url}/orders`, look: 'now' })
          : lines('POST http://{{base_url}}/orders [errored]', { text: 'getaddrinfo ENOTFOUND {{base_url}}', look: 'warn' }),
      ),
    );
  },
  words: ({ on }) => {
    const winner = SCOPES.filter(({ id }) => on.includes(id)).at(-1);
    if (!winner) return 'Nobody has a value, so the gap stays in the address. Postman looks for a computer with this strange name, and finds none.';
    if (on.length === 1) return 'Only one place has a value, so there is nothing to decide.';
    if (winner.id === 'environment') return 'Two places have a value, and the environment wins. It is for one place, and the collection is for all of them.';
    const isHidden = on.includes('environment');
    if (winner.id === 'command') return `The command line wins, because it counts only for this one run.${isHidden ? ' The file of the environment stays as it is.' : ''}`;
    return `The script wins over everything. It makes its value a moment before the request, and after the run the value is gone.${isHidden ? ' The environment says something else, and nobody warns you.' : ''}`;
  },
  taps: {
    turn: ({ on }, id) => ({ on: on.includes(id) ? on.filter((other) => other !== id) : [...on, id] }),
  },
  controls: [],
});

// --- Think like a senior: who stops the order ---------------------------------------------

type Ask = { who: 'postman' | 'other' | 'same'; what: 'GET' | 'POST'; allows: 'nobody' | 'page' | 'all' };

const SERVICE = 'http://localhost:3000';
const ORIGINS = { postman: undefined, other: 'http://localhost:8080', same: SERVICE };
const ALLOWED = { nobody: undefined, page: ORIGINS.other, all: '*' };

/** What a browser does with one request, and what Postman does. The list of the service has one tea already. */
function ask({ who, what, allows }: Ask) {
  const origin = ORIGINS[who];
  const allowed = ALLOWED[allows];
  const isOther = origin !== undefined && origin !== SERVICE;
  const mayRead = !isOther || allowed === '*' || allowed === origin;
  // A GET goes out at once. An order in JSON needs a question first.
  const asksFirst = isOther && what === 'POST';
  const isSent = !asksFirst || mayRead;
  const permission = allowed ? [`Access-Control-Allow-Origin: ${allowed}`] : [];
  const hasOrigin = isOther || (origin !== undefined && what === 'POST');
  return {
    question: asksFirst ? ['OPTIONS /orders', `Origin: ${origin}`, 'Access-Control-Request-Method: POST', 'Access-Control-Request-Headers: content-type'] : undefined,
    reply: [allowed ? '204 No Content' : '200 OK', ...permission],
    request: [`${what} /orders`, ...(hasOrigin ? [`Origin: ${origin}`] : []), ...(what === 'POST' ? ['{"drink":"latte"}'] : [])],
    answer: [what === 'POST' ? '201 Created' : '200 OK', ...permission, what === 'POST' ? '{"id":2,"drink":"latte"}' : '[{"id":1,"drink":"tea"}]'],
    isSent,
    mayRead,
    orders: what === 'POST' && isSent ? 2 : 1,
  };
}

const cors = seeIt<Ask>({
  kind: 'Switch',
  title: 'Who stops this order?',
  start: { who: 'other', what: 'POST', allows: 'nobody' },
  draw: (state) => {
    const { question, reply, request, answer, isSent, mayRead, orders } = ask(state);
    const isMissing = state.who === 'other' && state.allows === 'nobody';
    const talk = (sent: string[], [status, ...rest]: string[]) =>
      lines(...sent, '', status!, ...(isMissing ? [{ text: 'no Access-Control-Allow-Origin', look: 'warn' as const }] : []), ...rest.map((text) => (text.startsWith('Access') ? { text, look: 'now' as const } : text)));
    return parts(
      ...(question ? [part('1. The browser asks for a permission', talk(question, reply))] : []),
      part(question ? '2. The order itself' : 'The request', isSent ? talk(request, answer) : box({ label: 'POST /orders', note: 'never sent', look: 'dashed' })),
      row(
        part('The service has', box({ label: orders === 1 ? '1 order' : '2 orders', note: state.what === 'GET' ? 'it sent the list' : isSent ? 'the latte is new' : 'no latte came', look: 'topic' })),
        part(state.who === 'postman' ? 'Postman shows' : 'The page gets', box(mayRead ? { label: answer[0]!, note: 'the whole answer', look: 'now' } : { label: 'Failed to fetch', note: 'and no answer', look: 'dashed' })),
      ),
    );
  },
  words: ({ who, what, allows }) => {
    if (who === 'postman') return 'Postman is no browser. It never looks for a permission, so it gets every answer, whatever the service allows.';
    if (who === 'same') return 'The page and the service have the same address and the same port. So the browser needs no permission.';
    if (allows === 'all') return 'It works. But the star allows every website in the world, also one that a guest opens by mistake.';
    if (allows === 'page') return 'The service names this page, so the browser gives it the answer. A page from any other address still gets nothing.';
    return what === 'POST'
      ? 'The answer to the question names no page. So the browser stops here, and the order never leaves the computer of the guest.'
      : 'This request went out at once, and the service did its work. But the answer names no page, so the browser hides it from the page.';
  },
  controls: [
    {
      ask: 'Who asks',
      choose: ([['postman', 'Postman'], ['other', 'A page from port 8080'], ['same', 'A page from port 3000']] as const).map(([who, label]) => ({ label, tap: (state) => ({ ...state, who }), on: (state) => state.who === who })),
    },
    {
      ask: 'The request',
      choose: ([['POST', 'POST with JSON'], ['GET', 'GET']] as const).map(([what, label]) => ({ label, tap: (state) => ({ ...state, what }), on: (state) => state.what === what })),
    },
    {
      ask: 'The service allows',
      choose: ([['nobody', 'Nobody'], ['page', 'Port 8080'], ['all', 'Every page']] as const).map(([allows, label]) => ({ label, tap: (state) => ({ ...state, allows }), on: (state) => state.allows === allows })),
    },
  ],
});

export const drawings = { gap, cors };
