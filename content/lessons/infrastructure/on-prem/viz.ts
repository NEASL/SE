// The drawings of the lesson about on-prem.
//
// The idea of "See it": the app stands on layers, and a border says where your work ends. Another place moves this border.
// Then one thing breaks, and whoever looks after this layer must repair it.
// So a move to the cloud helps with a broken disk, but not with a full one.
// The question of the reader: "who notices it, who repairs it, and would another place be better?"
//
// All prices are real, from December 2026 and without taxes. The times are invented, but they come from the rules below.

import { html, raw, type Html } from '../../../../site/html.ts';
import { arrow, bars, lines, part, parts, seeIt, table } from '../../../../site/viz/kit.ts';

// --- What one year costs, in euros ----------------------------------------------------

/** HPE ProLiant MicroServer Gen11, the lowest price in the shop of HPE in Spain. We use it for five years. */
const SERVER = 2194.79 / 5;
/** This small server needs about 30 watts when it has little to do. That is 263 kWh in a year. */
const KWH = (30 * 24 * 365) / 1000;
/** Eurostat: small companies in the EU, first half of 2026. */
const POWER_IN_THE_SHOP = 0.2868;
/** Hetzner: a third of a rack in Germany, and one kWh with the cooling. */
const RACK = 100 * 12;
const POWER_IN_THE_RACK = 0.33;
/** Azure, West Europe: the VM B2als v2 with 4 GB of memory, a disk of 64 GB, and an address on the internet. */
const VM = (28.75 + 4.38 + 3.33) * 12;
/** Eurostat: what one hour of work costs a company in information and communication, EU 2025. */
const HOUR = 48.2;

type Place = 'shop' | 'rack' | 'cloud';

const PRICE: Record<Place, number> = {
  shop: SERVER + KWH * POWER_IN_THE_SHOP,
  rack: SERVER + RACK + KWH * POWER_IN_THE_RACK,
  cloud: VM,
};

const euros = (amount: number): string => `${Math.round(amount).toLocaleString('en-GB')} euros`;

// --- See it: one thing breaks -------------------------------------------------------------

type Trouble = 'full' | 'broken' | 'line';
type State = { trouble: Trouble; place: Place; hasCheck: boolean };

const WHERE: Record<Place, string> = { shop: 'In the shop', rack: 'In a data centre', cloud: 'In the cloud' };

/** From the top to the bottom. "yours" says in which places you look after this layer, and "broken" is its name on a bad day. */
const LAYERS: { name: string; yours: Place[]; breaks?: Trouble; broken?: string }[] = [
  { name: 'App and its data', yours: ['shop', 'rack', 'cloud'] },
  { name: 'Linux and free space', yours: ['shop', 'rack', 'cloud'], breaks: 'full', broken: 'Linux: full disk' },
  { name: 'Computer and disk', yours: ['shop', 'rack'], breaks: 'broken', broken: 'Computer: broken disk' },
  { name: 'Room and power', yours: ['shop'] },
];

const OTHERS: Record<Place, string> = { shop: '', rack: 'the data centre', cloud: 'the provider' };

/** The way of an order comes in at the top. Below it are the layers, and the border stands right under the last one of yours. */
function drawLayers({ trouble, place }: State): Html {
  const isCut = trouble === 'line' && place !== 'shop';
  const way = isCut ? 'the line is cut' : `orders over the ${place === 'shop' ? 'Wi-Fi' : 'internet'}`;
  const layers = (isYours: boolean): Html[] =>
    LAYERS.filter(({ yours }) => yours.includes(place) === isYours).map(({ name, breaks, broken }) => {
      const isHit = breaks === trouble;
      return html`<div class="d-box d-${isYours ? 'topic' : 'quiet'} v-layer${isHit && raw(' v-hit')}"><span class="d-label">${isHit ? broken : name}</span><span>${isYours ? 'you' : OTHERS[place]}</span></div>`;
    });
  return part(
    `${WHERE[place]}: who looks after what`,
    html`<div class="v-way${isCut && raw(' v-cut')}">${arrow(way, isCut ? 'dashed' : 'quiet')}</div>
<div class="d-stack">${layers(true)}<div class="v-border" data-key="border">the border: your work ends here</div>${layers(false)}</div>`,
  );
}

/** Short enough for one row on a phone. */
type Moment = { time: string; what: string; look?: 'warn' | 'now' };
type Night = { moments: Moment[]; notices: string; repairs: string; without: string; words: string };

const at = (time: string, what: string, look?: Moment['look']): Moment => ({ time, what, ...(look && { look }) });

/** The shop opens at 7. So a repair before that costs sleep, and no order. */
function follow({ trouble, place, hasCheck }: State): Night {
  if (trouble === 'full') {
    return {
      moments: [
        at('02:04', 'The copy fills the disk', 'warn'),
        at('02:31', 'The service stops', 'warn'),
        ...(hasCheck ? [at('02:35', 'Your phone rings', 'now'), at('03:00', 'You make room. It works')] : [at('07:02', 'A guest cannot order', 'now'), at('07:30', 'You make room. It works')]),
      ],
      notices: hasCheck ? 'your check' : 'a guest',
      repairs: 'you',
      without: hasCheck ? 'none' : '28 minutes',
      words:
        place !== 'shop' ? `It is the same night as in the shop, because the full disk is still above the border. ${place === 'cloud' ? 'The provider lends you the disk, but what is on it is your work.' : 'The data centre looks after the room, and never after your files.'}`
        : hasCheck ? 'You lost some sleep, and no order. Now take the app into the cloud: who repairs a full disk there?'
        : 'Nobody was there to see it, so the first guest told you. Would this night be better in the cloud? Guess, and then change the place.',
    };
  }
  if (trouble === 'broken') {
    if (place === 'cloud') {
      return {
        moments: [at('02:04', 'A disk breaks', 'warn'), at('02:04', 'Another copy takes over'), at('07:02', 'A guest orders a latte')],
        notices: 'only the provider',
        repairs: 'the provider',
        without: 'none',
        words: 'The broken disk is below the border, so it is not your work. The provider keeps more than one copy of every disk, and has new ones on the shelf.',
      };
    }
    const back = (place === 'shop' ? 15 : 14) - (hasCheck ? 2 : 0);
    const whose = place === 'shop' ? 'The computer is yours, so the new disk is your work too.' : 'The room belongs to others, but the computer in it is yours.';
    return {
      moments: [
        at('02:04', 'The disk breaks', 'warn'),
        hasCheck ? at('02:09', 'Your phone rings', 'now') : at('07:02', 'A guest cannot order', 'now'),
        at('09:00', place === 'shop' ? 'You buy a new disk' : 'You drive there'),
        at(`${back}:00`, 'The data is back'),
      ],
      notices: hasCheck ? 'your check' : 'a guest',
      repairs: 'you',
      without: `${back - 7} hours`,
      words: `${whose} And if the only copy was on this disk, the orders are gone for good.`,
    };
  }
  const isHere = place === 'shop';
  return {
    moments: [
      at('08:00', 'A digger cuts the line', 'warn'),
      ...(isHere
        ? [at('08:01', 'The tables still order'), at('08:01', 'The kitchen sees it all')]
        : [at('08:01', 'No table can order', 'warn'), at('08:01', 'No order in the kitchen', 'warn')]),
      at('14:00', 'The line works again'),
    ],
    notices: isHere && !hasCheck ? 'guests outside' : isHere ? 'your check' : 'every guest',
    repairs: 'phone company',
    without: isHere ? 'only outside' : '6 hours',
    words: isHere
      ? `Now the server in the back room wins. Guests, kitchen and app are in one house, on the same Wi-Fi.${hasCheck ? ' Your check asks from outside, so it rings although the tables are fine.' : ''}`
      : `The app is fine, but the way to it is cut.${hasCheck ? ' And your check stays silent, because it asks from outside, and there it gets an answer.' : ' A shop with one line needs a second one, or the app in the house.'}`,
  };
}

const trouble = (label: string, name: Trouble) => ({ label, on: (state: State) => state.trouble === name, tap: (state: State): State => ({ ...state, trouble: name }) });
const place = (label: string, name: Place) => ({ label, on: (state: State) => state.place === name, tap: (state: State): State => ({ ...state, place: name }) });

export default seeIt<State>({
  kind: 'Break it',
  title: 'One night, three places',
  start: { trouble: 'full', place: 'shop', hasCheck: false },
  draw: (state) => {
    const { moments, notices, repairs, without } = follow(state);
    return parts(
      drawLayers(state),
      lines(...moments.map(({ time, what, look }) => ({ text: `${time} ${what}`, ...(look && { look }) }))),
      table(['The result', ''], ['Who notices it', notices], ['Who repairs it', repairs], ['Time without orders', without]),
    );
  },
  words: (state) => follow(state).words,
  controls: [
    { ask: 'What happens?', choose: [trouble('The disk is full', 'full'), trouble('The disk breaks', 'broken'), trouble('The line is cut', 'line')] },
    { ask: 'Where does the app run?', choose: [place('In the shop', 'shop'), place('In a data centre', 'rack'), place('In the cloud', 'cloud')] },
    { label: 'A check from outside', on: ({ hasCheck }) => hasCheck, tap: (state) => ({ ...state, hasCheck: !state.hasCheck }) },
  ],
});

// --- How it works: the price of a year -------------------------------------------------------

const MOST_HOURS = 8;
const yearOf = (hours: number): number => hours * 12 * HOUR;

const year = seeIt<{ hours: number }>({
  kind: 'Slider',
  title: 'What one year costs',
  start: { hours: 1 },
  draw: ({ hours }) =>
    bars(
      yearOf(MOST_HOURS),
      { label: 'A server in the shop', value: PRICE.shop, says: euros(PRICE.shop) },
      { label: 'Your server in a data centre', value: PRICE.rack, says: euros(PRICE.rack) },
      { label: 'A VM in the cloud', value: PRICE.cloud, says: euros(PRICE.cloud) },
      { label: 'Your work', value: yearOf(hours), says: euros(yearOf(hours)), look: 'now' },
    ),
  words: ({ hours }) => {
    if (hours === 0) return 'Without your work, the shop and the cloud cost nearly the same. But who does the updates, the copies and the full disks?';
    if (yearOf(hours) < PRICE.rack) return `${hours === 1 ? 'One hour' : `${hours} hours`} a month already ${hours === 1 ? 'costs' : 'cost'} more than the server in the shop, and more than the VM. And there are updates, copies and full disks to look after.`;
    return `With ${hours} hours a month, your work is the biggest bar. So ask first who does the work, and then what the machine costs.`;
  },
  controls: [
    { ask: 'Your work each month', from: 0, to: MOST_HOURS, at: ({ hours }) => hours, says: ({ hours }) => (hours === 1 ? '1 hour' : `${hours} hours`), move: (_, hours) => ({ hours }) },
  ],
});

export const drawings = { year };
