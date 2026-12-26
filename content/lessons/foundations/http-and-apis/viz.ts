// The drawings of the lesson about HTTP and APIs.
//
// The idea of "See it": the order is on the list before the page knows anything about it.
// So when the answer gets lost, the page cannot tell what happened. Part 7 builds on this moment.

import type { Html } from '../../../../site/html.ts';
import { arrow, arrowBack, box, column, figure, group, part, row, sequence, stack } from '../../../../site/viz/kit.ts';

// --- See it: one request, one answer ----------------------------------------------
//
// One function draws the whole scene, so every thing keeps its place in all steps.
// The message is one box. It goes from the page over the network to the service, and an answer comes back.

type Scene = {
  /** What stands on the phone, what is on its way, and what the service has in its hands. */
  page: Html;
  network: Html;
  service: Html;
  /** The way of the message. After it came back, the arrows still show where it came from. */
  way?: 'there' | 'back' | 'came back';
  /** Is the latte on the list? */
  latte?: 'now' | 'topic';
};

/** An empty place. The second line keeps it as high as the box that stands there in another step. */
const empty = (label: string, note: string) => box({ label, note, look: 'dashed' });
const draw = (way: Scene['way']) => {
  if (way === 'back' || way === 'came back') return arrowBack('', way === 'back' ? 'now' : 'quiet');
  return arrow('', way === 'there' ? 'now' : 'quiet');
};

const scene = ({ page, network, service, way, latte }: Scene) =>
  column(
    part('Menu page, on the phone of a guest', page),
    draw(way),
    part('Network', network),
    draw(way),
    part(
      'Order service, at port 3000',
      stack(
        service,
        box({
          label: 'Its list of orders',
          inside: group(box({ label: '1', note: 'espresso' }), latte ? box({ label: '2', note: 'latte', look: latte, key: 'order', from: 'message' }) : empty('2', 'free')),
        }),
      ),
    ),
  );

const request = (look: 'now' | 'topic') => box({ label: 'POST /orders', note: '{"drink":"latte"}', look, key: 'message', from: 'tap' });
const answer = (look: 'now' | 'topic') => box({ label: '201 Created', note: '{"id":2,"drink":"latte"}', look, key: 'answer', from: 'order' });

const quietNetwork = empty('Nothing', 'on its way');
const waitingPage = empty('Please wait', 'no answer yet');
const waitingService = empty('Waits', 'for a request');

export default sequence({
  title: 'One latte, one request, one answer',
  steps: [
    {
      name: 'The guest taps on "Latte"',
      drawing: scene({ page: box({ label: 'Latte', note: 'the button', look: 'now', key: 'tap' }), network: quietNetwork, service: waitingService }),
      words: 'The page knows what the guest wants. The order service, on another machine, knows nothing about it.',
    },
    {
      name: 'The page writes a request',
      drawing: scene({ page: request('now'), network: quietNetwork, service: waitingService }),
      words: 'POST means: here is something for you. The path /orders says where it belongs, and the data says which drink.',
    },
    {
      name: 'The request travels to the service',
      drawing: scene({ page: waitingPage, network: request('now'), service: waitingService, way: 'there' }),
      words: 'It needs the address of the machine, and the port of the program. From now on, the page can only wait.',
    },
    {
      name: 'The service puts the order on its list',
      drawing: scene({ page: waitingPage, network: quietNetwork, service: box({ label: 'Works', note: 'on POST /orders', look: 'topic' }), latte: 'now' }),
      words: 'The latte is ordered now. But the page does not know it, and the guest still sees "Please wait".',
    },
    {
      name: 'The answer travels back',
      drawing: scene({ page: waitingPage, network: answer('now'), service: empty('Waits', 'for the next request'), way: 'back', latte: 'topic' }),
      words: 'The number 201 means: it worked, and there is something new. If this message gets lost, the latte is still on the list.',
    },
    {
      name: 'The page tells the guest',
      drawing: scene({ page: box({ label: 'Your latte is coming', note: 'order 2', look: 'now', key: 'answer' }), network: quietNetwork, service: empty('Waits', 'for the next request'), way: 'came back', latte: 'topic' }),
      words: 'The page reads the number first, and then the data. For HTTP, this talk is over, and the next request begins from zero.',
    },
  ],
});

// --- Still drawings in the text ----------------------------------------------

export const drawings = {
  /** The problem: three programs need the same list. */
  'three-askers': () =>
    figure(
      column(
        group(box({ label: 'Menu page', note: 'JavaScript, on a phone' }), box({ label: 'Kitchen screen', note: 'Kotlin, on a tablet' }), box({ label: 'Script of the owner', note: 'zsh, on a laptop' })),
        arrow('Which orders are there?', 'now'),
        box({ label: 'Order service', note: 'Node.js, on a server', look: 'topic' }),
      ),
      'Three programs in three languages ask one question. None of them can look into the memory of the order service.',
    ),

  /** How it works: the parts of a request and of its answer. */
  messages: () =>
    figure(
      row(
        box({
          label: 'Request',
          note: 'from the page',
          inside: [
            box({ label: 'POST /orders', note: 'method and path', look: 'topic' }),
            box({ label: 'Content-Type', note: 'a header: the data is JSON' }),
            box({ label: '{"drink": "latte"}', note: 'the body: the data' }),
          ],
        }),
        box({
          label: 'Answer',
          note: 'from the service',
          inside: [
            box({ label: '201 Created', note: 'the status code', look: 'topic' }),
            box({ label: 'Content-Type', note: 'a header: the data is JSON' }),
            box({ label: '{"id": 1, "drink": "latte"}', note: 'the body: the data' }),
          ],
        }),
      ),
      'Both messages have three parts. The first line of the request says what to do, and the first line of the answer says how it went.',
    ),
};
