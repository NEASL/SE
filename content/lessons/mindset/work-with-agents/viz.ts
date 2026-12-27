// The drawings of the lesson about work with agents.
//
// The idea of "See it": a task never describes one program. It leaves all programs that fit your examples.
// The reader puts orders into the task, and every version that fails on them drops out.
// The four versions are real code. They run here, with the orders that the reader chose.

import { html, raw } from '../../../../site/html.ts';
import { box, group, part, parts, seeIt, tapBox } from '../../../../site/viz/kit.ts';

// --- See it: which order finds the wrong versions? ---------------------------------

type Order = { cents: number; at: string };

/** Six orders on their way through time. The agent chose the two in the middle by itself. */
const ORDERS: Record<string, Order & { day: string }> = {
  lastYear: { day: '20 Dec 2025', cents: 280, at: '2025-12-20T10:30:00' },
  november: { day: '10 Nov 2026', cents: 350, at: '2026-11-10T14:20:00' },
  first: { day: '14 Dec 2026', cents: 320, at: '2026-12-14T09:12:00' },
  second: { day: '15 Dec 2026', cents: 280, at: '2026-12-15T10:30:00' },
  lastDay: { day: '31 Dec 2026', cents: 350, at: '2026-12-31T16:05:00' },
  january: { day: '1 Jan 2027', cents: 220, at: '2027-01-01T11:00:00' },
};

/** What an agent could write for "add up December 2026". "line" is the important line of each version. The last one is right. */
const VERSIONS: { line: string; counts: (order: Order) => boolean }[] = [
  { line: "to = new Date('2026-12-31')", counts: ({ at }) => new Date(at) >= new Date('2026-12-01') && new Date(at) <= new Date('2026-12-31') },
  { line: "at.slice(5, 7) === '12'", counts: ({ at }) => at.slice(5, 7) === '12' },
  { line: "from = new Date('2026-12-01')", counts: ({ at }) => new Date(at) >= new Date('2026-12-01') },
  { line: "at.startsWith('2026-12')", counts: ({ at }) => at.startsWith('2026-12') },
];

/** What an order shows: the three at an edge find one version each, and the others find nothing. */
const SHOWS: Record<string, string> = {
  lastDay: 'The first version lost this order. A date without a time means midnight, so the last day ended when it began.',
  lastYear: 'The second version looks only at the month. So it also counts December of last year.',
  january: 'The third version has a first day and no last day. So it also counts January.',
  november: 'Every version leaves this order out, and that is right. So it finds nothing.',
  first: 'An order from the middle of the month is right in every version. So it finds nothing.',
  second: 'An order from the middle of the month is right in every version. So it finds nothing.',
};

type Given = { given: string[]; last?: string | undefined };

const sum = (orders: Order[]): number => orders.reduce((all, { cents }) => all + cents, 0);

/** Every version adds up the orders in the task. "passes" means that it gives the right number. */
function tryAll(given: string[]) {
  const orders = given.map((id) => ORDERS[id]!);
  const right = sum(orders.filter(({ at }) => at.startsWith('2026-12')));
  const versions = VERSIONS.map(({ line, counts }) => ({ line, says: sum(orders.filter(counts)), passes: sum(orders.filter(counts)) === right }));
  return { right, versions, left: versions.filter(({ passes }) => passes).length };
}

export default seeIt<Given>({
  kind: 'Find it',
  title: 'Which order finds the wrong versions?',
  start: { given: ['first', 'second'] },
  draw: ({ given, last }) => {
    const { right, versions } = tryAll(given);
    const before = tryAll(given.filter((id) => id !== last)).versions;
    return parts(
      part(
        'Tap the examples for your task',
        html`<div class="v-orders">${Object.entries(ORDERS).map(([id, { day, cents, at }]) => tapBox({ label: day, note: `${cents} at ${at.slice(11, 16)}`, tap: ['give', id], isOn: given.includes(id) }))}</div>`,
      ),
      part(
        'What the agent could write',
        html`<div class="v-versions">${versions.map(({ line, says, passes }, index) => {
          const look = passes ? '' : before[index]!.passes ? ' v-just' : ' v-out';
          return html`<div class="v-version${look}"><span class="v-line">${line}</span><span class="v-says">${passes ? `${says}: "All tests pass."` : `${says} and not ${right}`}</span></div>`;
        })}</div>`,
      ),
    );
  },
  words: ({ given, last }) => {
    const { left } = tryAll(given);
    if (given.length === 0) return 'Without an example, nothing can fail. So every version passes, and you may get any of them.';
    if (left === 1) return `${last ? SHOWS[last] : 'Every wrong version is out.'} Now only the right one is left.`;
    if (last) return `${SHOWS[last]} ${left === 2 ? 'One wrong version is' : `${left === 3 ? 'Two' : 'Three'} wrong versions are`} still there.`;
    if (left === 4) return 'An order from the middle of the month is right in all four versions. So all of them say "All tests pass", and three are wrong.';
    return `${left === 3 ? 'Three' : 'Two'} versions pass, and only one of them is right. You cannot see the difference in what the agent says.`;
  },
  controls: [],
  taps: {
    give: ({ given }, id) => (given.includes(id) ? { given: given.filter((other) => other !== id) } : { given: Object.keys(ORDERS).filter((other) => other === id || given.includes(other)), last: id }),
  },
});

// --- One level deeper: the list ----------------------------------------------------

/** With "wish", the model wants something to be done. Without it, an answer is only words. */
type Message = { from: 'you' | 'model' | 'program'; text: string; wish?: boolean };

type Session = {
  list: Message[];
  /** How many messages the model read, in each round of this session. */
  read: number[];
  /** Your folder. It stays when a session ends. */
  hasPackage: boolean;
  code: 'not there yet' | 'uses date-fns' | 'uses no package';
  /** What the reader did last. */
  last: 'start' | 'round' | 'told' | 'known' | 'new' | 'ended';
};

const TASK: Message = { from: 'you', text: 'Write revenueOf(orders, month) in revenue.js.' };
const RULE: Message = { from: 'you', text: 'No new package.' };
const INSTALL = 'npm install date-fns';
const REMOVE = 'npm uninstall date-fns';
const WRITE = 'write revenue.js';
const TEST = 'node revenue.test.js';

const has = (list: Message[], text: string): boolean => list.some((message) => message.text === text);

/** A very small model. The list is everything that it gets, and it keeps nothing between two calls. */
function model(list: Message[]): Message {
  const sinceYou = list.slice(list.findLastIndex(({ from }) => from === 'you'));
  const steps = !has(list, RULE.text) ? [INSTALL, WRITE, TEST] : has(list, INSTALL) ? [REMOVE, WRITE, TEST] : [WRITE, TEST];
  const next = steps.find((step) => !has(sinceYou, step));
  return next ? { from: 'model', text: next, wish: true } : { from: 'model', text: 'Done. All tests pass.' };
}

/** What the program does with a wish: the text for the list, and what is new in the folder. */
function run(wish: string, { list, hasPackage }: Session): [result: string, folder: Partial<Session>] {
  if (wish === INSTALL) return [hasPackage ? 'up to date' : 'added 1 package', { hasPackage: true }];
  if (wish === REMOVE) return ['removed 1 package', { hasPackage: false }];
  if (wish === WRITE) return ['saved', { code: has(list, RULE.text) ? 'uses no package' : 'uses date-fns' }];
  return ['ok', {}];
}

/** One round of the loop: the whole list goes to the model, and its answer comes to the end of the list. */
function round(session: Session): Session {
  const { list, read } = session;
  const before = list.at(-1)!;
  if (before.from === 'model') return { ...session, last: 'ended' };
  const answer = model(list);
  const after: Session = { ...session, list: [...list, answer], read: [...read, list.length], last: 'round' };
  if (!answer.wish) return after;
  const [text, folder] = run(answer.text, session);
  return { ...after, ...folder, list: [...after.list, { from: 'program', text }] };
}

const total = (read: number[]): number => read.reduce((all, count) => all + count, 0);

const list = seeIt<Session>({
  kind: 'Play it',
  title: 'What the model gets, round by round',
  start: { list: [TASK], read: [], hasPackage: false, code: 'not there yet', last: 'start' },
  draw: ({ list: all, read, hasPackage, code, last }) => {
    const before = last === 'round' ? read.at(-1)! : last === 'told' ? all.length - 1 : all.length;
    return parts(
      part(
        'In your folder',
        group(
          box({ label: 'revenue.js', note: code, look: code === 'not there yet' ? 'dashed' : 'quiet' }),
          box({ label: 'date-fns', note: hasPackage ? 'installed' : 'not installed', look: hasPackage ? 'quiet' : 'dashed' }),
        ),
      ),
      part(
        'The list',
        html`<div class="v-list">${all.map(({ from, text, wish }, index) => html`${last === 'round' && index === before && html`<div class="v-read">The model read ${before === 1 ? 'this message' : `these ${before} messages`}, and answered:</div>`}<div class="v-message${index >= before && ' v-new'}"><span class="v-from">${from}</span><span${wish && raw(' class="v-wish"')}>${text}</span></div>`)}</div>`,
        html`<div class="v-read">Messages read so far: ${read.length > 1 && `${read.join(' + ')} = `}${total(read)}</div>`,
      ),
      ...(has(all, RULE.text) ? [] : [box({ label: 'Only in your head', note: RULE.text, look: 'dashed' })]),
    );
  },
  words: ({ list: all, read, hasPackage, code, last }) => {
    const knowsRule = has(all, RULE.text);
    const answer = all.findLast(({ from }) => from === 'model')?.text;
    if (last === 'start') return 'One message is on the list, and that is all that the model gets. It cannot know what you want and did not say.';
    if (last === 'new' && code === 'not there yet' && !hasPackage) return 'Nothing happened yet, so there is nothing to forget. The list has only your task.';
    if (last === 'new') return 'The files are still there, but the talk is gone. The list has only your task again.';
    if (last === 'told') return 'Now the rule is on the list. In the next round, the model reads it together with everything else.';
    if (last === 'known') return 'The rule is on the list already. The model reads it again in every round.';
    if (last === 'ended') return 'The last answer had no wish in it, so the loop is over. Only a new message from you starts it again.';
    if (answer === INSTALL && code === 'uses no package') return 'You said the rule in the old session, but it is not on this list. So the model wants the package again.';
    if (answer === INSTALL && all.at(-1)!.text === 'up to date') return 'The model wants the package again. It cannot know that the package is there already.';
    if (answer === INSTALL) return 'The model answered with a wish. The program did it, and put the result on the list.';
    if (answer === REMOVE) return 'The list says that a package came in, and that you do not want one. So the model takes it away.';
    if (answer === WRITE || answer === TEST) return read.at(-1)! > 2 ? `The model remembers nothing by itself. So it read the whole list again, all ${read.at(-1)} messages.` : 'The rule was on the list from the start. So the model does not even ask for the package.';
    if (knowsRule && hasPackage) return 'The code is what you wanted. But the package of the old session is still there, because nothing on this list speaks about it.';
    if (knowsRule && has(all, INSTALL)) return `Now it is right, but the model read ${total(read)} messages for it. With the rule at the start, it reads only 12.`;
    if (knowsRule) return `This answer has no wish, so the loop ends. The rule was there early, and the model read only ${total(read)} messages.`;
    return 'This answer has no wish, so the loop ends. That is all that "Done" means here. Nobody looked for a package that you did not want.';
  },
  controls: [
    { label: 'Next round', tap: round },
    { label: 'Say: "No new package"', tap: (session) => (has(session.list, RULE.text) ? { ...session, last: 'known' } : { ...session, list: [...session.list, RULE], last: 'told' }) },
    { label: 'New session', tap: (session) => ({ ...session, list: [TASK], read: [], last: 'new' }) },
  ],
});

export const drawings = { list };
