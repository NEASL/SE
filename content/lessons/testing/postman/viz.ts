// The drawings of the Postman lesson.
//
// The idea of "See it": the saved card is the same for every place, because {{base_url}} is only a gap.
// The environment fills it. So one small choice decides if a test makes a real coffee.

import { arrow, box, column, figure, flow, group, part, row, seeIt, stack } from '../../../../site/viz/kit.ts';

// --- See it: one card, two places -------------------------------------------------

/** The two places. The address of the shop is invented: ".example" never exists. */
const PLACES = {
  laptop: { name: 'My laptop', url: 'http://localhost:3000', service: 'On your laptop' },
  shop: { name: 'Real shop', url: 'https://coffee.example', service: 'In the real shop' },
} as const;
type Place = keyof typeof PLACES;

/** More orders than this do not make the idea clearer. */
const MOST = 9;

type State = {
  /** The environment that is chosen. */
  place: Place;
  /** How many lattes each service has on its list. */
  lattes: Record<Place, number>;
  /** What happened last. It gets the accent colour and the words. */
  last: 'start' | 'switch' | 'send' | 'full';
};

function draw({ place, lattes, last }: State) {
  const service = (id: Place) => {
    const isNew = last === 'send' && place === id;
    const count = lattes[id];
    return part(
      PLACES[id].service,
      box({ label: count === 1 ? '1 latte' : `${count} lattes`, note: id === 'shop' ? 'real coffee' : 'only a test', look: isNew ? 'now' : count > 0 ? 'topic' : 'quiet', key: `list-${id}` }),
    );
  };
  return column(
    part('Your saved card', box({ label: 'POST {{base_url}}/orders', note: '{"drink":"latte"}', look: 'topic' })),
    arrow('asks for base_url'),
    part('Environment', box({ label: PLACES[place].name, note: `base_url = ${PLACES[place].url}`, look: last === 'switch' ? 'now' : 'quiet' })),
    arrow('Send', last === 'send' ? 'now' : 'quiet'),
    row(service('laptop'), service('shop')),
  );
}

function words({ place, last }: State): string {
  switch (last) {
    case 'start':
      return 'The card has a gap, and no address. Press "Send", then choose the other place, and send again.';
    case 'switch':
      return place === 'shop'
        ? 'The card did not change at all. But from now on, every "Send" goes to the real shop.'
        : 'Now the gap means your own computer again. You can send as often as you like.';
    case 'send':
      return place === 'shop'
        ? 'The answer is 201 Created, like on your laptop. But now a barista makes a latte that nobody wants.'
        : 'The answer is 201 Created. The order is only on your computer, and it is gone when you stop the service.';
    case 'full':
      return 'You sent enough orders to this place. Try the other one, or start again.';
  }
}

export default seeIt<State>({
  kind: 'Switch',
  title: 'Who makes this latte?',
  start: { place: 'laptop', lattes: { laptop: 0, shop: 0 }, last: 'start' },
  draw,
  words,
  controls: [
    { label: 'My laptop', tap: (state) => ({ ...state, place: 'laptop', last: 'switch' }), on: ({ place }) => place === 'laptop' },
    { label: 'Real shop', tap: (state) => ({ ...state, place: 'shop', last: 'switch' }), on: ({ place }) => place === 'shop' },
    {
      label: 'Send',
      tap: (state) =>
        state.lattes[state.place] === MOST
          ? { ...state, last: 'full' }
          : { ...state, lattes: { ...state.lattes, [state.place]: state.lattes[state.place] + 1 }, last: 'send' },
    },
  ],
});

// --- Still drawings in the text ----------------------------------------------

export const drawings = {
  /** The problem: one long line, or a form with fields. */
  'long-line': () =>
    figure(
      stack(
        box({
          label: 'In the terminal',
          note: 'one line, and every sign counts',
          inside: box({ label: 'curl -H \'Content-Type: application/json\' -d \'{"drink":"latte"}\' http://localhost:3000/orders' }),
        }),
        box({
          label: 'In Postman',
          note: 'a form that you can save',
          look: 'topic',
          inside: group(box({ label: 'POST', note: 'the method' }), box({ label: '/orders', note: 'the address' }), box({ label: '{"drink":"latte"}', note: 'the body' })),
        }),
      ),
      'Both send the same request. In the line, you must remember where each part belongs. In the form, each part has its own field.',
    ),

  /** How it works: the card and the environment make the request. */
  'fill-the-gap': () =>
    figure(
      flow(
        group(box({ label: '{{base_url}}/orders', note: 'on the card', look: 'topic' }), box({ label: 'http://localhost:3000', note: 'from the environment' })),
        arrow(),
        box({ label: 'http://localhost:3000/orders', note: 'what Postman really sends', look: 'now' }),
      ),
      'The card holds the part that is the same everywhere. The environment holds the part that is different in each place.',
    ),
};
