// The drawings of the lesson about JWT.
//
// The idea of "See it": the check looks at every letter, and never at the person who brings the token.
// The reader changes a word in a real token, and the signature does not fit any more. sign.ts calculates it in the browser.
// The question of the reader: "can I sign it again by myself?" And then the surprise: the right token works for a stranger too.
// The warning colour means the same as in the lesson about login and access: somebody reads what is not for them. A 401 is a good answer here.
//
// "way" in "How it works" shows who knows what, and why the hours service needs nobody.
//
// The idea of "life" in "Think like a senior": one number has two sides. The time that a service can go on alone
// is also the time in which nobody can stop a thief.

import { html, type Html } from '../../../../site/html.ts';
import { arrow, arrowBack, bars, box, column, lines, part, parts, row, seeIt, sequence, table } from '../../../../site/viz/kit.ts';
import { base64url, sign } from './sign.ts';

// --- A real token ------------------------------------------------------------------------

const SECRET = 'a-long-secret-that-two-services-know';
const HEAD = '{"alg":"HS256","typ":"JWT"}';
const SAYS = '{"sub":"3","role":"staff"}';

type Signature = 'original' | 'letter' | 'own';
type State = { says: string; signature: Signature; who: 'kitchen' | 'stranger' };

const textOf = (says: string): string => `${base64url(HEAD)}.${base64url(says)}`;
const ORIGINAL = sign(textOf(SAYS), SECRET);

/** The signature that comes with the token. */
function signatureOf({ says, signature }: State): string {
  if (signature === 'original') return ORIGINAL;
  if (signature === 'letter') return `${ORIGINAL.startsWith('A') ? 'B' : 'A'}${ORIGINAL.slice(1)}`;
  return sign(textOf(says), 'my own key');
}

// --- See it: change a real token -------------------------------------------------------------

const MOST = 400;
const short = (text: string): string => (text.length > MOST ? `${text.slice(0, MOST)} ...` : text);

/** The letters that are not the same as in the first token have the accent colour. */
function compared(text: string, first: string): Html[] {
  const pieces: { text: string; isNew: boolean }[] = [];
  [...short(text)].forEach((letter, index) => {
    const isNew = letter !== first[index];
    const last = pieces.at(-1);
    if (last?.isNew === isNew) last.text += letter;
    else pieces.push({ text: letter, isNew });
  });
  return pieces.map(({ text: piece, isNew }) => (isNew ? html`<mark class="v-new">${piece}</mark>` : html`${piece}`));
}

const isSame = (one: string, other: string): boolean => {
  try {
    const sorted = (text: string) => JSON.stringify(Object.entries(JSON.parse(text) as object).sort());
    return sorted(one) === sorted(other);
  } catch {
    return false;
  }
};

function explain(state: State): string {
  const { says, signature, who } = state;
  const fits = signatureOf(state) === sign(textOf(says), SECRET);
  if (fits && who === 'stranger') return 'A stranger has the right token, and it works. The service checks every letter, and not who brings them. So a token needs the same care as a password.';
  if (fits) return 'The service calculates the signature from the first two parts and its secret. It gets the same one, so nobody has changed a letter.';
  if (signature === 'own') return 'You signed it yourself, and it looks perfect. But the service calculates with its own secret, and gets something else.';
  if (signature === 'letter') return 'One letter of the signature is different, and this is enough. There is no "almost right".';
  if (isSame(says, SAYS)) return 'It means the same, but it is another text. The signature is for every letter, also for a space.';
  return 'The text is new, so the service gets another signature for it. The old one does not fit, and without the secret nobody can calculate the new one.';
}

const HOURS = '[{"user":"3","day":"Monday","from":"07:00","to":"15:00"}]';
const begin = (signature: string): string => `${signature.slice(0, 12)}...`;

export default seeIt<State>({
  kind: 'Break it',
  title: 'Make yourself the owner',
  start: { says: SAYS, signature: 'original', who: 'kitchen' },
  draw: (state) => {
    const { says, who } = state;
    const comes = signatureOf(state);
    const right = sign(textOf(says), SECRET);
    const fits = comes === right;
    const isLeak = fits && who === 'stranger';
    return parts(
      part(
        `1. ${who === 'kitchen' ? 'The kitchen' : 'A stranger'} sends this token`,
        html`<dl class="v-token">
          <dt>How it is signed</dt><dd>${base64url(HEAD)}</dd>
          <dt>What it says</dt><dd>${compared(base64url(says), base64url(SAYS))}</dd>
          <dt>Signature</dt><dd>${compared(comes, ORIGINAL)}</dd>
        </dl>`,
      ),
      part(
        '2. The hours service checks it',
        table(
          ['It asks', 'The answer'],
          ['Signature in the token', begin(comes)],
          ['Calculated with the secret', begin(right)],
          ['Are they the same?', fits ? 'yes' : { text: 'no', look: 'now' }],
          ['Who sends it?', { text: 'it cannot know that', look: isLeak ? 'warn' : 'quiet' }],
        ),
      ),
      fits
        ? part('3. What comes back: the hours of the kitchen', lines({ text: 'HTTP/1.1 200 OK', look: isLeak ? 'warn' : 'now' }, '', { text: HOURS, ...(isLeak && { look: 'warn' }) }))
        : part('3. What comes back', lines({ text: 'HTTP/1.1 401 Unauthorized', look: 'now' }, '', '{"error":"signature verification failed"}')),
    );
  },
  words: explain,
  controls: [
    {
      ask: 'What the token says',
      text: ({ says }) => says,
      type: (state, says) => ({ ...state, says }),
      tries: [SAYS, '{"sub":"3","role":"owner"}', '{"sub":"5","role":"staff"}', '{"sub":"3", "role":"staff"}'],
    },
    {
      ask: 'The signature',
      choose: (
        [
          ['The first one', 'original'],
          ['Change one letter', 'letter'],
          ['Sign it myself', 'own'],
        ] as const
      ).map(([label, signature]) => ({ label, on: (state: State) => state.signature === signature, tap: (state: State) => ({ ...state, signature }) })),
    },
    {
      ask: 'Who sends it?',
      choose: (
        [
          ['The kitchen', 'kitchen'],
          ['A stranger', 'stranger'],
        ] as const
      ).map(([label, who]) => ({ label, on: (state: State) => state.who === who, tap: (state: State) => ({ ...state, who }) })),
    },
  ],
});

// --- How it works: the token and the two services ------------------------------------------------

type Moment = {
  browser: string;
  message: string;
  isAnswer?: boolean;
  order: string;
  isDown?: boolean;
  hours: string;
  now: 'browser' | 'order' | 'hours';
};

function drawMoment({ browser, message, isAnswer, order, isDown, hours, now }: Moment): Html {
  const look = (name: Moment['now']) => (now === name ? 'now' : 'quiet');
  return column(
    box({ label: 'Browser of the kitchen', note: browser, look: look('browser') }),
    (isAnswer ? arrowBack : arrow)(message, now === 'browser' ? 'now' : 'quiet'),
    row(
      box({ label: 'Order service', note: order, look: isDown ? 'dashed' : look('order'), inside: box({ label: 'private key', note: 'signs', look: isDown ? 'dashed' : 'topic' }) }),
      box({ label: 'Hours service', note: hours, look: look('hours'), inside: box({ label: 'public key', note: 'only checks', look: 'topic' }) }),
    ),
  );
}

const way = sequence({
  title: 'One signature, and no question',
  steps: [
    {
      name: 'The browser asks the order service for a token',
      drawing: drawMoment({ browser: 'has the cookie from this morning', message: 'POST /token, with the cookie', order: 'finds the session: user 3, staff', hours: 'knows nobody', now: 'order' }),
      words: 'Here everything is as before: a cookie, and a look into the table. This happens once in 15 minutes.',
    },
    {
      name: 'The order service writes and signs it',
      drawing: drawMoment({ browser: 'keeps the token', message: 'the token, good until 12:15', isAnswer: true, order: 'has written it, and keeps no copy', hours: 'knows nobody', now: 'browser' }),
      words: 'The token says "user 3, role staff, until 12:15". Only the private key can make this signature.',
    },
    {
      name: 'The browser shows it to the hours service',
      drawing: drawMoment({ browser: 'sends the token along', message: 'GET /hours, Bearer eyJhbGci...', order: 'does not know about this', hours: 'checks the signature: user 3, staff', now: 'hours' }),
      words: 'The hours service has never seen this user. It calculates for 0.1 ms, and knows who is asking.',
    },
    {
      name: 'The order service stops',
      drawing: drawMoment({ browser: 'sends the same token', message: 'GET /hours, Bearer eyJhbGci...', order: 'is down', isDown: true, hours: 'still answers', now: 'hours' }),
      words: 'Nobody in the kitchen notices it until 12:15. Then they need a new token, and nobody is there to sign it.',
    },
  ],
});

// --- Think like a senior: one number with two sides ----------------------------------------------------

const LONGEST = 60;
const inMinutes = (minutes: number): string => (minutes === 0 ? 'not at all' : `up to ${minutes} min`);

function explainLife({ minutes }: { minutes: number }): string {
  if (minutes === 0) return 'The hours service asks at every request, like with a session. Nobody can stay in, and without the order service nobody gets in at all.';
  if (minutes <= 5) return `The thief is out after ${minutes} min at the latest. But when the order service needs longer to start again, the hours service stands still too.`;
  if (minutes <= 20) return `Many systems take a number like this. The order service may be down for some minutes, and a stolen tablet is a problem for ${minutes} min at most.`;
  return `The hours service hardly needs anybody now. But when you take a role away, you wait up to ${minutes} min, and there is nothing that you can do.`;
}

const life = seeIt<{ minutes: number }>({
  kind: 'Slider',
  title: 'How long is a token good?',
  start: { minutes: 15 },
  draw: ({ minutes }) =>
    parts(
      part('The order service is down', bars(LONGEST, { label: 'The hours service goes on', value: minutes, says: inMinutes(minutes) })),
      part('A tablet is stolen, and you delete its session', bars(LONGEST, { label: 'The thief still gets in', value: minutes, says: inMinutes(minutes), look: 'now' })),
      part('Work for the order service', lines(minutes === 0 ? 'one question for each request' : `one new token every ${minutes} min, for each user`)),
    ),
  words: explainLife,
  controls: [
    {
      ask: 'A token is good for',
      from: 0,
      to: LONGEST,
      at: ({ minutes }) => minutes,
      says: ({ minutes }) => (minutes === 0 ? 'no time: ask each time' : `${minutes} min`),
      move: (_, minutes) => ({ minutes }),
    },
  ],
});

export const drawings = { way, life };
