// The drawings of the lesson about databases.
//
// The idea of "See it": two guests want the last tea, and the reader decides who sends the next line of SQL.
// A very small database in this file works out what everybody sees, who must wait, and what is left after a power cut.
// The question of the reader: "does it help when I put BEGIN and COMMIT around it?" It helps against the power cut,
// but not against the second guest. We compared every order of taps with PostgreSQL 19, and both agree.
//
// Each guest has a lane, and time goes down. So the eye sees who sent a line before whom, and that is the whole bug.
// The lane of a guest who waits is dashed. The accent colour is on everything that the last tap changed.
//
// "How it works" plays one order on its way to the disk. Each step also says what a power cut would leave.

import { html, raw, type Html } from '../../../../site/html.ts';
import { arrow, box, column, lines, part, parts, row, seeIt, sequence, table, tapBox } from '../../../../site/viz/kit.ts';

// --- A very small database ----------------------------------------------------------

/** How the service takes a cup: it looks and then writes, the same in a transaction, or in one line. */
type Way = 'look' | 'transaction' | 'one';
type Who = 0 | 1;

type Guest = {
  /** How many lines this guest has sent. */
  sent: number;
  /** The number of cups that the first line has read. */
  seen?: number;
  /** What the guest has changed in a transaction that is still open. Nobody else sees it. */
  open?: { cups: number; hasOrder: boolean };
  /** The last line needs a row that the other guest has changed, so it has no answer yet. */
  waits?: boolean;
  end?: 'yes' | 'sold out' | 'no answer';
};

type Event = { who: Who; sends: string; gets: string; waits?: boolean };

type State = {
  way: Way;
  /** What everybody sees, and what is safe on the disk. */
  tables: { cups: number; orders: Who[] };
  guests: [Guest, Guest];
  events: Event[];
  power: 'on' | 'off' | 'on again';
  /** What there was before the last tap on a guest. So the drawing knows what is new. */
  before?: { cups: number; orders: number; events: number };
};

/** The number never goes to a new line alone. */
const NAMES = ['Guest\u00a01', 'Guest\u00a02'] as const;
const other = (who: Who): Who => (who === 0 ? 1 : 0);

const LOOK = "SELECT cups FROM drinks WHERE name = 'tea'";
const TAKE = "UPDATE drinks SET cups = cups - 1 WHERE name = 'tea' AND cups > 0";
const SAVE = "INSERT INTO orders (drink, cents) VALUES ('tea', 280)";
const write = (seen: number): string => `UPDATE drinks SET cups = ${seen - 1} WHERE name = 'tea'`;

/** The lines that the service sends for one guest, in their order. */
function linesOf(way: Way, { seen = 1 }: Guest): string[] {
  if (way === 'look') return [LOOK, write(seen), SAVE];
  if (way === 'transaction') return [`BEGIN; ${LOOK}`, write(seen), SAVE, 'COMMIT'];
  return [`BEGIN; ${TAKE}`, SAVE, 'COMMIT'];
}

/** The first word that does something, for the list of what happened. */
const short = (sql: string): string => /SELECT|UPDATE|INSERT|COMMIT/.exec(sql)![0];

const withGuest = (state: State, who: Who, guest: Guest): State => ({ ...state, guests: who === 0 ? [guest, state.guests[1]] : [state.guests[0], guest] });
const says = (state: State, who: Who, sends: string, gets: string, waits = false): State => ({ ...state, events: [...state.events, { who, sends, gets, waits }] });
const soldOut = (state: State, who: Who, sends: string, gets: string): State => says(withGuest(state, who, { ...state.guests[who], waits: false, end: 'sold out' }), who, sends, gets);

/** The guest gets the row, and changes it. When the other one had it before, the database reads it once more. */
function change(state: State, who: Who): State {
  const guest = state.guests[who];
  const { cups } = state.tables;
  if (state.way === 'one' && cups === 0) return soldOut(state, who, 'UPDATE', '0 rows, so: sold out');
  const left = state.way === 'one' ? cups - 1 : guest.seen! - 1;
  return says(withGuest(state, who, { ...guest, waits: false, open: { cups: left, hasOrder: false } }), who, 'UPDATE', `${left} cups, not counted yet`);
}

/** One guest sends the next line. */
function send(state: State, who: Who): State {
  const { way, tables } = state;
  const guest = state.guests[who];
  if (state.power === 'off' || guest.end || guest.waits) return state;
  const line = linesOf(way, guest)[guest.sent]!;
  const next = withGuest(state, who, { ...guest, sent: guest.sent + 1 });
  const now = next.guests[who];

  switch (short(line)) {
    case 'SELECT':
      if (tables.cups === 0) return soldOut(next, who, 'SELECT', '0 cups, so: sold out');
      return says(withGuest(next, who, { ...now, seen: tables.cups }), who, 'SELECT', 'sees 1 cup');
    case 'UPDATE':
      if (way === 'look') return says({ ...next, tables: { ...tables, cups: now.seen! - 1 } }, who, 'UPDATE', `${now.seen! - 1} cups, for everybody`);
      if (state.guests[other(who)].open) return says(withGuest(next, who, { ...now, waits: true }), who, 'UPDATE', `waits for ${NAMES[other(who)].toLowerCase()}`, true);
      return change(next, who);
    case 'INSERT':
      if (way === 'look') return says({ ...withGuest(next, who, { ...now, end: 'yes' }), tables: { ...tables, orders: [...tables.orders, who] } }, who, 'INSERT', '1 order, for everybody');
      return says(withGuest(next, who, { ...now, open: { ...now.open!, hasOrder: true } }), who, 'INSERT', '1 order, not counted yet');
    default: {
      const { open, ...rest } = now;
      const done = says({ ...withGuest(next, who, { ...rest, end: 'yes' }), tables: { cups: open!.cups, orders: [...tables.orders, who] } }, who, 'COMMIT', 'now it counts');
      return done.guests[other(who)].waits ? change(done, other(who)) : done;
    }
  }
}

/** Both guests begin. In the first two ways they have looked already, because that is the moment with the question. */
function begin(way: Way): State {
  const empty: State = { way, tables: { cups: 1, orders: [] }, guests: [{ sent: 0 }, { sent: 0 }], events: [], power: 'on' };
  return way === 'one' ? empty : send(send(empty, 0), 1);
}

/** A tap on a guest. It can also bring an answer for the other one, who waited. */
function tapOn(state: State, who: Who): State {
  const { tables: { cups, orders }, events } = state;
  return { ...send(state, who), before: { cups, orders: orders.length, events: events.length } };
}

/** Without power, every open transaction is gone. Only what counts already is on the disk. */
function plug({ before, ...state }: State): State {
  if (state.power === 'off') return { ...state, power: 'on again', guests: [{ sent: 0 }, { sent: 0 }], events: [] };
  const cut = ({ sent, end }: Guest): Guest => ({ sent, end: end ?? 'no answer' });
  return { ...state, power: 'off', guests: [cut(state.guests[0]), cut(state.guests[1])] };
}

// --- See it: the last tea -------------------------------------------------------------

function explain({ way, tables: { cups, orders }, guests, events, power }: State): string {
  const isDone = guests.every(({ end }) => end);
  const yes = guests.filter(({ end }) => end === 'yes').length;
  if (power === 'off') {
    if (orders.length > 0) return `${orders.length === 1 ? 'The order that counted is' : 'Both orders that counted are'} still there, because the database wrote to the disk before it said yes. Put the plug back in, and both guests order again.`;
    if (cups === 0) return 'The cup is gone, and nobody has an order for it. The UPDATE counted at once, and the INSERT never came. Now try the same with a transaction.';
    if (way === 'look') return 'Nobody had changed anything yet, so nothing is lost. Pull the plug again right after the first UPDATE.';
    return 'Nobody said COMMIT, so nothing counts. The cup is there, as if nobody had asked for it. This is what a transaction promises.';
  }
  if (isDone && yes === 0) {
    return orders.length === 0
      ? 'Nobody got the tea, and there is no cup any more. A power cut between two lines did this, and no error ever told us.'
      : 'Both hear "sold out", and that is right. What counted before the power cut still counts.';
  }
  if (isDone && yes === 2) {
    return way === 'look'
      ? 'One cup, and two guests with a yes, because both looked before one of them wrote. Would BEGIN and COMMIT help? Guess, and then try it.'
      : 'Again two orders for one cup. A transaction keeps the lines of one guest together. But the second guest still wrote down a number that was old.';
  }
  if (isDone) {
    return way === 'one'
      ? 'One cup, one order, and one guest who hears "sold out". The second UPDATE read the row again, after the first guest was done. Does another order of taps break it?'
      : 'One cup and one order. But this was luck, because one guest was done before the other one looked. With many guests, nobody can promise that.';
  }
  const waiting = guests.findIndex(({ waits }) => waits);
  if (waiting >= 0) return `${NAMES[waiting]} gets no answer yet. ${NAMES[waiting === 0 ? 1 : 0]} has changed this row, so the database locks it until that guest says COMMIT.`;
  if (events.length === 0) return power === 'on again' ? 'The power is back, and the tables are as the disk has them. Both guests order again.' : 'Now one line looks and writes at the same time. Let both guests send it, and see who must wait.';
  if (guests.some(({ open }) => open)) return 'Only the guest who made this change can see it. For everybody else, it counts after COMMIT. What is left when you pull the plug now?';
  if (way === 'look' && cups === 0 && orders.length === 0) return 'At this moment the cup is gone, and no order is written down. What is left when you pull the plug now?';
  if (guests.some(({ end }) => end) && guests.some(({ sent }) => sent === 0)) return 'One guest is done, and only now the other one begins. What will this guest see?';
  if (orders.length > 0) return 'The first order counts. But the other guest looked before that, and still believes that there is a cup.';
  if (guests.every(({ seen }) => seen !== undefined)) return 'Both guests have looked, and both have seen one cup. Now tap on each guest until both are done. How many orders will there be?';
  return 'One guest has looked. Will the other one look before the cup is gone?';
}

const ENDS = { yes: '201, the tea is coming', 'sold out': '409, sold out', 'no answer': 'no answer' };

function drawGuest(state: State, who: Who): Html {
  const guest = state.guests[who];
  if (guest.end) return box({ label: NAMES[who], note: ENDS[guest.end], look: guest.end === 'yes' ? 'topic' : guest.end === 'no answer' ? 'dashed' : 'quiet' });
  if (guest.waits) return box({ label: `${NAMES[who]} waits`, note: `for the COMMIT of ${NAMES[other(who)].toLowerCase()}`, look: 'dashed' });
  return tapBox({ label: NAMES[who], note: linesOf(state.way, guest)[guest.sent]!, tap: ['send', who] });
}

/** The lines of both guests, each one in its own lane. Time goes down. */
function drawLanes({ events, before }: State): Html {
  const lane = (who: Who, index: number): Html => {
    const event = events[index]!;
    const waits = events.slice(0, index + 1).findLast((one) => one.who === who)?.waits;
    if (event.who !== who) return html`<span class="v-lane${waits && raw(' v-waits')}"></span>`;
    const isNew = before && index >= before.events;
    return html`<span class="v-lane${waits && raw(' v-waits')}${isNew && raw(' v-new')}"><span class="visually-hidden">${NAMES[who]}: </span><span class="d-label">${event.sends}</span> ${event.gets}</span>`;
  };
  return html`<ol class="v-lanes">${events.map((_, index) => html`<li class="v-moment">${lane(0, index)}${lane(1, index)}</li>`)}</ol>`;
}

/** The two tables. What the last tap changed has the accent colour, and what is wrong has the colour of a warning. */
function drawTables({ tables: { cups, orders }, power, before }: State): Html {
  const isLost = power !== 'on' && cups === 0 && orders.length === 0;
  const drinks = { text: `drinks   tea, ${cups} ${cups === 1 ? 'cup' : 'cups'}`, ...(isLost ? { look: 'warn' as const } : before && before.cups !== cups && { look: 'now' as const }) };
  if (orders.length === 0) return lines(drinks, { text: 'orders   empty', look: 'quiet' });
  const lookOf = (index: number) => (index > 0 ? 'warn' : before?.orders === 0 ? 'now' : 'topic');
  return lines(drinks, ...orders.map((who, index) => ({ text: `orders   tea for ${NAMES[who].toLowerCase()}`, look: lookOf(index) }) as const));
}

const way = (label: string, name: Way) => ({ label, on: (state: State) => state.way === name, tap: () => begin(name) });

export default seeIt<State>({
  kind: 'Break it',
  title: 'Two guests, one cup of tea',
  start: begin('look'),
  draw: (state) => {
    const { guests, events, power } = state;
    return parts(
      part(power === 'off' ? 'What is on the disk' : 'What everybody sees', drawTables(state)),
      part(
        power === 'off' ? 'The power is off' : guests.every(({ end }) => end) ? 'Both guests have their answer' : 'Tap on a guest to send the next line',
        row(drawGuest(state, 0), drawGuest(state, 1)),
      ),
      ...(events.length > 0 ? [part('What the database did', drawLanes(state))] : []),
    );
  },
  words: explain,
  taps: { send: (state, who) => tapOn(state, who === '0' ? 0 : 1) },
  controls: [
    { ask: 'How does the service take a cup?', choose: [way('Look, then write', 'look'), way('In a transaction', 'transaction'), way('In one line', 'one')] },
    { label: 'Pull the plug', on: ({ power }) => power === 'off', tap: plug },
  ],
});

// --- How it works: one order on its way to the disk --------------------------------------

type Moment = {
  service: string;
  memory?: string;
  log?: string;
  table?: string;
  now: 'service' | 'memory' | 'log' | 'table';
  /** What a power cut leaves at this moment. */
  order: 'is gone' | 'is there';
  guest: 'has no answer' | 'has a yes';
};

function drawMoment({ service, memory, log, table: rows, now, order, guest }: Moment): Html {
  const place = (name: Moment['now'], label: string, note: string | undefined) => box({ label, note: note ?? 'nothing yet', look: now === name ? 'now' : note ? 'quiet' : 'dashed' });
  return parts(
    column(
      place('service', 'Order service', service),
      arrow(),
      place('memory', 'Memory of the database', memory),
      arrow(),
      part('The disk', row(place('log', 'The log', log), place('table', 'The tables', rows))),
    ),
    table(['Power cut now', ''], ['The order', { text: order, look: order === 'is there' ? 'topic' : 'warn' }], ['The guest', guest]),
  );
}

const commit = sequence({
  title: 'One order on its way to the disk',
  steps: [
    {
      name: 'The service sends the lines',
      drawing: drawMoment({ service: 'sends UPDATE and INSERT', now: 'service', order: 'is gone', guest: 'has no answer' }),
      words: 'The lines go over a connection that stays open. So far, the order exists only on its way.',
    },
    {
      name: 'The database changes its memory',
      drawing: drawMoment({ service: 'waits', memory: 'tea 0, order 1', now: 'memory', order: 'is gone', guest: 'has no answer' }),
      words: 'It checks the rules, locks the row of the tea, and writes the change into its memory. This is fast, and nobody else sees it yet.',
    },
    {
      name: 'COMMIT writes the change into the log',
      drawing: drawMoment({ service: 'waits', memory: 'tea 0, order 1', log: 'tea 0, order 1', now: 'log', order: 'is there', guest: 'has no answer' }),
      words: 'Now the database waits until the disk really has it. This is the moment that decides, and it has a price: the wait.',
    },
    {
      name: 'The service gets its yes',
      drawing: drawMoment({ service: 'answers 201', memory: 'tea 0, order 1', log: 'tea 0, order 1', now: 'service', order: 'is there', guest: 'has a yes' }),
      words: 'The yes comes after the disk, and never before it. So no guest has a yes for an order that can still get lost.',
    },
    {
      name: 'Later, the tables follow',
      drawing: drawMoment({ service: 'has forgotten it', memory: 'tea 0, order 1', log: 'tea 0, order 1', table: 'tea 0, order 1', now: 'table', order: 'is there', guest: 'has a yes' }),
      words: 'Some minutes later, the database writes the tables too, many changes at once. After a power cut, it reads the log and repeats what the tables do not have yet.',
    },
  ],
});

export const drawings = { commit };
