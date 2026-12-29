// The drawings of the lesson about architecture.
//
// The idea of "See it": the picture that every lesson shows, but now the reader can take a part away.
// Each wish of a person needs some of the parts, and the drawing works out which wishes still come true.
// The question of the reader: "who notices it when this part is gone?"
//
// The other two drawings show parts and arrows in general. "drawParts" makes a picture out of a list of arrows,
// so the reader can also type an own app.

import { html, raw, type Html } from '../../../../site/html.ts';
import { STOPS } from '../../../../site/names.ts';
import { box, parts, seeIt, table, tapBox } from '../../../../site/viz/kit.ts';
import { drawApp } from '../../../../site/viz/whole-app.ts';

// --- See it: take a part away -----------------------------------------------------------

type StopId = keyof typeof STOPS;

/** What people want, and the parts that must be there for it. */
const WISHES: { wish: string; by: 'guest' | 'kitchen' | 'you'; needs: StopId[] }[] = [
  { wish: 'A guest reads the menu', by: 'guest', needs: ['page'] },
  { wish: 'A guest orders a latte', by: 'guest', needs: ['page', 'request', 'service', 'data'] },
  { wish: 'The kitchen sees the orders', by: 'kitchen', needs: ['request', 'service', 'data'] },
  { wish: 'You start version 1 again', by: 'you', needs: ['image'] },
  { wish: 'You bring a repair online', by: 'you', needs: ['computer', 'git', 'tests', 'image'] },
];

const ON_THE_SERVER: StopId[] = ['server', 'service', 'image', 'data'];

const ONE_IS_GONE: Record<StopId, string> = {
  page: 'No guest can order. But the kitchen still gets the open orders, because its screen asks the service itself.',
  request: 'The network is gone. The menu is still on the phone of the guest, but a tap on a drink reaches nobody.',
  service: 'Nobody can order, and the kitchen sees nothing. But the image is still there, so you can start version 1 again.',
  data: 'The service runs, but it cannot keep an order. And starting version 1 again does not help, because no image has the orders in it.',
  computer: 'No guest notices anything. Take another computer, and get the code from Git.',
  git: 'No guest notices anything today. But the next repair must wait until the history is back.',
  tests: 'No guest notices anything. You could go around the tests, and then your guests are the test.',
  image: 'The service is running already, so no guest notices anything. The trouble begins when it must start again.',
  server: 'You took away one part, and four things stop. Only the menu is still there, because it is on the phone of the guest.',
};

const isThere = (id: StopId, gone: StopId[]): boolean => !gone.includes(id) && !(gone.includes('server') && ON_THE_SERVER.includes(id));

export default seeIt<{ gone: StopId[] }>({
  kind: 'Break it',
  title: 'Take a part away',
  start: { gone: [] },
  draw: ({ gone }) => {
    const stop = (id: StopId): Html =>
      isThere(id, gone)
        ? tapBox({ label: STOPS[id].name, note: STOPS[id].does, tap: ['take', id], isOn: false })
        : tapBox({ label: STOPS[id].name, note: gone.includes(id) ? 'is gone' : 'gone with it', look: 'dashed', tap: ['take', id], isOn: false });
    return parts(
      drawApp(stop, { look: isThere('server', gone) ? 'quiet' : 'dashed', name: stop('server') }),
      table(
        ['What people want', ''],
        ...WISHES.map(({ wish, needs }) => [wish, needs.every((id) => isThere(id, gone)) ? 'works' : { text: 'stops', look: 'warn' as const }]),
      ),
    );
  },
  words: ({ gone }) => {
    if (gone.length === 0) return 'Everything works. Which part stops the most when it is gone, and which one does no guest miss today? Guess, and then tap on it.';
    if (gone.length === 1) return ONE_IS_GONE[gone[0]!];
    const isFine = ({ needs }: (typeof WISHES)[number]): boolean => needs.every((id) => isThere(id, gone));
    const isGoodDay = WISHES.filter(({ by }) => by !== 'you').every(isFine);
    const canAct = WISHES.filter(({ by }) => by === 'you').some(isFine);
    if (isGoodDay && canAct) return `${gone.length} parts are gone, and no guest notices anything. But when a bug comes now, you have only the old version.`;
    if (isGoodDay) return `${gone.length} parts are gone, and no guest notices anything. But when a bug comes now, it stays online.`;
    if (!canAct) return 'The guests have a problem, and you cannot do anything about it. This is the day to avoid, so the two ways should share as little as possible.';
    return 'The left way is broken. But something on the right still works, so you can act.';
  },
  taps: {
    take: ({ gone }, id) => ({ gone: gone.includes(id as StopId) ? gone.filter((other) => other !== id) : [...gone, id as StopId] }),
  },
  controls: [],
});

// --- A picture out of a list of arrows ----------------------------------------------------

/** The first one needs the second one. */
type Arrow = [who: string, needs: string];

/** Everybody who notices it when a part is gone. The way goes back along the arrows, from one part to the next. */
function whoNotices(gone: string, arrows: Arrow[]): Set<string> {
  const notices = new Set([gone]);
  for (const part of notices) for (const [who, needs] of arrows) if (needs === part) notices.add(who);
  notices.delete(gone);
  return notices;
}

/** The arrows that close a circle, like the second one in "a > b, b > a". They go up in the picture, and all others go down. */
function arrowsUp(ids: string[], arrows: Arrow[]): Set<Arrow> {
  const up = new Set<Arrow>();
  const seen = new Map<string, 'on the way' | 'done'>();
  const visit = (id: string): void => {
    seen.set(id, 'on the way');
    for (const arrow of arrows.filter(([who]) => who === id)) {
      const next = seen.get(arrow[1]);
      if (next === 'on the way') up.add(arrow);
      else if (!next) visit(arrow[1]);
    }
    seen.set(id, 'done');
  };
  for (const id of ids) if (!seen.has(id)) visit(id);
  return up;
}

/** One place in a row: a part, or a line that only passes by on its way down. */
type Slot = { id: string; isPart: boolean };
type Wire = { arrow: Arrow; from: string; to: string; row: number; hasHead: 'below' | 'above' | false };

/** Puts every part below everything that needs it. A line over more than one row gets its own place in between. */
function layOut(ids: string[], arrows: Arrow[]): { rows: Slot[][]; wires: Wire[] } {
  const up = arrowsUp(ids, arrows);
  const down = arrows.map((arrow) => (up.has(arrow) ? [arrow[1], arrow[0]] : arrow) as Arrow);
  const rowOf = new Map(ids.map((id) => [id, 0]));
  for (const _ of ids) for (const [high, low] of down) rowOf.set(low, Math.max(rowOf.get(low)!, rowOf.get(high)! + 1));

  const rows: Slot[][] = Array.from({ length: Math.max(0, ...rowOf.values()) + 1 }, (_, row) => ids.filter((id) => rowOf.get(id) === row).map((id) => ({ id, isPart: true })));
  const wires: Wire[] = [];
  arrows.forEach((arrow, index) => {
    const [high, low] = down[index]!;
    const last = rowOf.get(low)! - 1;
    let from = high;
    for (let row = rowOf.get(high)!; row <= last; row += 1) {
      const to = row === last ? low : `${index} passes ${row + 1}`;
      if (row < last) rows[row + 1]!.push({ id: to, isPart: false });
      const isUp = up.has(arrow);
      wires.push({ arrow, from, to, row, hasHead: isUp ? row === rowOf.get(high)! && 'above' : row === last && 'below' });
      from = to;
    }
  });

  // Each place goes near the places that it is connected with, so the lines do not cross without a reason.
  const middle = (row: number, id: string): number => (rows[row]!.findIndex((slot) => slot.id === id) + 0.5) / rows[row]!.length;
  const sortRow = (row: number, other: number): void => {
    const wanted = new Map(rows[row]!.map(({ id }) => {
      const near = wires.filter((wire) => wire.row === Math.min(row, other) && (other < row ? wire.to : wire.from) === id).map((wire) => middle(other, other < row ? wire.from : wire.to));
      return [id, near.length > 0 ? near.reduce((sum, place) => sum + place, 0) / near.length : middle(row, id)];
    }));
    rows[row]!.sort((a, b) => wanted.get(a.id)! - wanted.get(b.id)!);
  };
  for (let row = 1; row < rows.length; row += 1) sortRow(row, row - 1);
  for (let row = rows.length - 2; row >= 0; row -= 1) sortRow(row, row + 1);
  return { rows, wires };
}

/** The parts in rows, and the arrows between them. "draw" says what one part looks like. */
function drawParts(ids: string[], arrows: Arrow[], draw: (id: string) => Html, isLit: (arrow: Arrow) => boolean = () => false): Html {
  const { rows, wires } = layOut(ids, arrows);
  const at = (row: number, id: string): string => `${((100 * (rows[row]!.findIndex((slot) => slot.id === id) + 0.5)) / rows[row]!.length).toFixed(2)}%`;
  const wire = ({ arrow, from, to, row, hasHead }: Wire): Html => {
    const [x1, x2] = [at(row, from), at(row + 1, to)];
    return html`<g${isLit(arrow) && raw(' class="v-lit"')}><line x1="${x1}" y1="0%" x2="${x1}" y2="25%"/><line x1="${x1}" y1="25%" x2="${x2}" y2="75%"/><line x1="${x2}" y1="75%" x2="${x2}" y2="100%"/>
${hasHead === 'below' && html`<svg x="${x2}" y="100%"><path d="m-4.5-6 4.5 5 4.5-5"/></svg>`}${hasHead === 'above' && html`<svg x="${x1}" y="0%"><path d="m-4.5 6 4.5-5 4.5 5"/></svg>`}</g>`;
  };
  // An arrow that is lit comes last, so it lies on top of the others.
  const between = (row: number): Html =>
    html`<svg class="v-wires" width="100%" height="40" aria-hidden="true" focusable="false">${wires.filter((one) => one.row === row).sort((a, b) => Number(isLit(a.arrow)) - Number(isLit(b.arrow))).map(wire)}</svg>`;
  return html`<div class="v-parts">${rows.map((slots, row) => html`${row > 0 && between(row - 1)}<div class="v-row">${slots.map(({ id, isPart }) => (isPart ? html`<div class="v-slot">${draw(id)}</div>` : html`<div class="v-passes"></div>`))}</div>`)}</div>`;
}

// --- How it works: the shop on two levels ---------------------------------------------------

type Level = { parts: Record<string, { label: string; note: string; look?: 'topic' | 'dashed' }>; arrows: Arrow[]; says: [who: string, what: string][]; words: string };

const PEOPLE = {
  guest: { label: 'Guest', note: 'a person' },
  colleague: { label: 'Colleague', note: 'a person' },
  owner: { label: 'Owner', note: 'a person' },
};
const TAXES = { label: 'Tax tool', note: 'another company' };

const LEVELS: Record<1 | 2, Level> = {
  1: {
    parts: { ...PEOPLE, app: { label: 'Coffee shop app', note: 'takes orders, and shows them', look: 'topic' }, taxes: TAXES },
    arrows: [['guest', 'app'], ['colleague', 'app'], ['owner', 'app'], ['app', 'taxes']],
    says: [
      ['Guest → app', 'orders a drink'],
      ['Colleague → app', 'sees what to make'],
      ['Owner → app', 'reads the monthly report'],
      ['App → tax tool', 'sends the revenue of a month'],
    ],
    words: 'Our app is one box. Around it are the people who use it, and the systems that belong to others. You can show this to everybody.',
  },
  2: {
    parts: {
      ...PEOPLE,
      page: { label: 'Menu page', note: 'HTML, on a phone', look: 'topic' },
      kitchen: { label: 'Kitchen screen', note: 'HTML, on a tablet', look: 'topic' },
      report: { label: 'Monthly report', note: 'Node.js', look: 'topic' },
      service: { label: 'Order service', note: 'Node.js, Express', look: 'topic' },
      taxes: TAXES,
      data: { label: 'Database', note: 'not chosen yet', look: 'dashed' },
    },
    arrows: [['guest', 'page'], ['colleague', 'kitchen'], ['owner', 'report'], ['page', 'service'], ['kitchen', 'service'], ['report', 'service'], ['report', 'taxes'], ['service', 'data']],
    says: [
      ['Page → service', 'saves an order, POST /orders'],
      ['Kitchen → service', 'asks for the orders again and again, GET /orders'],
      ['Report → service', 'asks for the orders once a month, GET /orders'],
      ['Report → tax tool', 'sends the revenue, POST /months'],
      ['Service → database', 'keeps the orders'],
    ],
    words: 'The box is open now. The coloured boxes are our programs, and three of them need the same service. The dashed one is a plan, so the picture also shows what is still open.',
  },
};

const levelButton = (level: 1 | 2, label: string) => ({ label, on: (state: { level: 1 | 2 }) => state.level === level, tap: () => ({ level }) });

const levels = seeIt<{ level: 1 | 2 }>({
  kind: 'Zoom',
  title: 'The coffee shop on two levels',
  start: { level: 1 },
  draw: ({ level }) => {
    const { parts: all, arrows, says } = LEVELS[level];
    // On the way to level 2, our programs come out of the box of the app. So the reader sees that it opens. Everything else stays still.
    const drawPart = (id: string): Html => box({ ...all[id]!, ...(all[id]!.look === 'topic' && { key: id, from: 'app' }) });
    return parts(drawParts(Object.keys(all), arrows, drawPart), table(['Who needs whom', 'For what'], ...says));
  },
  words: ({ level }) => LEVELS[level].words,
  controls: [{ ask: 'How near?', choose: [levelButton(1, 'Level 1: context'), levelButton(2, 'Level 2: containers')] }],
});

// --- Example: the reader types an own app -----------------------------------------------------

const MOST_PARTS = 8;
const MOST_LETTERS = 18;

/** "page > service > data, desk > service" is a list of arrows. A name counts as the same with small and with big letters. */
function read(text: string): { names: string[]; arrows: Arrow[]; isTooMuch: boolean } {
  const names: string[] = [];
  const arrows: Arrow[] = [];
  let isTooMuch = false;
  for (const chain of text.split(/[,;]/)) {
    let before: string | undefined;
    for (const word of chain.split(/[-=]*>|→/)) {
      const name = [...word.trim()].slice(0, MOST_LETTERS).join('').trim();
      if (name === '') continue;
      const known = names.find((other) => other.toLowerCase() === name.toLowerCase());
      if (!known && names.length === MOST_PARTS) {
        isTooMuch = true;
        break;
      }
      const part = known ?? name;
      if (!known) names.push(part);
      const isNew = before !== undefined && before !== part && !arrows.some(([who, needs]) => who === before && needs === part);
      if (isNew) arrows.push([before!, part]);
      before = part;
    }
  }
  return { names, arrows, isTooMuch };
}

type Own = { text: string; gone?: number | undefined };

const own = seeIt<Own>({
  kind: 'Type it',
  title: 'Draw an app, and take a part away',
  start: { text: 'page > service > data, kitchen > service, report > service, report > taxes' },
  draw: ({ text, gone }) => {
    const { names, arrows } = read(text);
    if (names.length === 0) return box({ label: 'nothing yet', look: 'dashed' });
    const goneName = gone === undefined ? undefined : names[gone];
    const notices = goneName === undefined ? new Set<string>() : whoNotices(goneName, arrows);
    return drawParts(
      names,
      arrows,
      (name) => {
        const isGone = name === goneName;
        const note = isGone ? 'is gone' : notices.has(name) ? 'notices it' : goneName === undefined ? undefined : 'goes on';
        return tapBox({ label: name, note, look: isGone ? 'dashed' : notices.has(name) ? 'now' : 'quiet', tap: ['take', names.indexOf(name)] });
      },
      ([who, needs]) => notices.has(who) && (needs === goneName || notices.has(needs)),
    );
  },
  words: ({ text, gone }) => {
    const { names, arrows, isTooMuch } = read(text);
    if (names.length === 0) return 'Write who needs whom, like this: page > service.';
    if (isTooMuch) return `This picture stops at ${MOST_PARTS} parts. When you need more, zoom out, and put some of them into one box.`;
    if (arrows.length === 0) return 'These parts do not need each other. Put the sign > between two names to draw an arrow.';
    if (gone === undefined) {
      return arrowsUp(names, arrows).size > 0
        ? 'There is a circle in this picture: two parts need each other, on a short or on a long way. So you cannot start or repair one of them alone.'
        : `${names.length} parts and ${arrows.length === 1 ? 'one arrow' : `${arrows.length} arrows`}. Tap on a part to take it away, but first guess who notices it.`;
    }
    const count = whoNotices(names[gone]!, arrows).size;
    if (count === 0) return 'Nobody notices it, because no arrow ends here. You can change or stop this part without asking the others.';
    if (count === names.length - 1) return 'Everybody notices it. This is a single point of failure, so protect it first, and change it with care.';
    return `${count} of the ${names.length - 1} other parts ${count === 1 ? 'notices' : 'notice'} it. The rest goes on, because no way along the arrows leads from there to this part.`;
  },
  taps: {
    take: (state, index) => ({ ...state, gone: state.gone === Number(index) ? undefined : Number(index) }),
  },
  controls: [
    {
      ask: 'Who needs whom?',
      text: ({ text }) => text,
      type: (_, text) => ({ text }),
      tries: ['page > library > data, desk > library, mails > library, mails > post', 'page > library > data, desk > library > post'],
    },
  ],
});

export const drawings = { levels, own };
