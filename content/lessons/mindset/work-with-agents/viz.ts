// The drawings of the lesson about work with an agent.
//
// The idea of "See it": the agent says the same words every time, for good work and for bad work.
// Only the task and the check make the difference.

import { arrow, box, column, figure, flow, group, part, row, seeIt, stack } from '../../../../site/viz/kit.ts';

// --- See it: one sentence, and three things that make it a task --------------------

type Piece = 'example' | 'limit' | 'check';

type State = Record<Piece, boolean> & {
  /** The piece that the reader tapped last. It gets the accent colour and the words. */
  last?: Piece;
};

const TASK: Record<Piece, { with: [label: string, note: string]; without: [label: string, note: string] }> = {
  example: { with: ['An example', '10 coffees, pay 9'], without: ['No example', 'the agent guesses'] },
  limit: { with: ['A limit', 'only stamps.js'], without: ['No limit', 'it may change all'] },
  check: { with: ['A check', 'show me what you ran'], without: ['No check', 'you must believe it'] },
};

function draw(state: State) {
  const { example, limit, check, last } = state;
  const look = (piece: Piece) => (last === piece ? 'now' : 'quiet');
  const piece = (name: Piece) =>
    state[name] ? box({ label: TASK[name].with[0], note: TASK[name].with[1], look: last === name ? 'now' : 'topic' }) : box({ label: TASK[name].without[0], note: TASK[name].without[1], look: 'dashed' });

  return column(
    part('Your task', stack(box({ label: '"Ten coffees, one free."', look: 'topic' }), group(piece('example'), piece('limit'), piece('check')))),
    arrow('the agent works'),
    part(
      'What the agent says',
      stack(
        box({ label: '"Done. It works."', look: 'topic' }),
        check
          ? box({ label: example ? '10 coffees, pay 9: ok' : '11 coffees, pay 10: ok', note: example ? 'your example' : 'an example of the agent', look: look('check') })
          : box({ label: 'No proof', look: 'dashed' }),
      ),
    ),
    arrow('and what it did'),
    row(
      part('10 coffees cost', box({ label: example ? '9 coffees' : '10 coffees', note: example ? 'right' : 'wrong', look: look('example') })),
      part('Files that changed', box({ label: limit ? '1 file' : '7 files', note: limit ? 'stamps.js' : 'one was enough', look: look('limit') })),
    ),
  );
}

function words({ example, limit, check, last }: State): string {
  if (example && limit && check) return 'Now the price is right, the change is small, and you can see a proof. The words "Done. It works." are the same as at the start.';
  switch (last) {
    case undefined:
      return 'The agent thinks: ten paid coffees, and then one more for free. The owner means that the tenth is free. Nobody asked.';
    case 'example':
      return example
        ? 'Your example fits only one meaning of the sentence, so the price is right. Did the agent say anything new? No.'
        : 'Without the example, the sentence has two meanings again. In this story, the agent takes the wrong one.';
    case 'limit':
      return limit
        ? 'Now there is one small change to read. A limit does not make it right, but it makes it possible to check.'
        : 'The agent also changed six other files, because they looked old. Nobody asked for that, and now you must read them all.';
    case 'check':
      if (!check) return 'The agent says the same as before. Is it true? You cannot see it from here.';
      return example
        ? 'The agent ran your example, and shows you the answer. You know that 9 is right, so this is a proof.'
        : 'Here is a proof, and it is green. But the agent chose this example itself, and the price is still wrong.';
  }
}

const toggle = (label: string, name: Piece) => ({
  label,
  tap: (state: State): State => ({ ...state, [name]: !state[name], last: name }),
  on: (state: State) => state[name],
});

export default seeIt<State>({
  kind: 'Build it',
  title: 'Make a task out of one sentence',
  start: { example: false, limit: false, check: false },
  draw,
  words,
  controls: [toggle('An example', 'example'), toggle('A limit', 'limit'), toggle('A check', 'check')],
});

// --- Still drawings in the text ----------------------------------------------

export const drawings = {
  /** The problem: one sentence, two meanings. */
  'two-meanings': () =>
    figure(
      row(
        box({ label: 'The owner means', note: 'the tenth is free', inside: [box({ label: '10 coffees', note: 'pay 9', look: 'now' }), box({ label: '11 coffees', note: 'pay 10' })] }),
        box({ label: 'The agent reads', note: 'the eleventh is free', look: 'topic', inside: [box({ label: '10 coffees', note: 'pay 10', look: 'now' }), box({ label: '11 coffees', note: 'pay 10' })] }),
      ),
      'Both meanings fit the same sentence. With 11 coffees you see no difference. With 10 coffees, one guest pays too much.',
    ),

  /** How it works: the agent goes round and round, and only your words come in from outside. */
  loop: () =>
    figure(
      column(
        part('From you', group(box({ label: 'Goal', look: 'now' }), box({ label: 'Limits', look: 'now' }), box({ label: 'Check', look: 'now' }))),
        arrow(),
        box({
          label: 'The agent',
          note: 'again and again, until the work looks done',
          look: 'topic',
          inside: flow(box({ label: 'Read', note: 'your words and files' }), arrow(), box({ label: 'Do one step', note: 'change a file, run a command' }), arrow(), box({ label: 'Look', note: 'what happened?' })),
        }),
        arrow(),
        part('Back to you', group(box({ label: 'The work' }), box({ label: 'The proof', look: 'now' }))),
      ),
      'The agent does the middle part alone. You have the beginning and the end: what you ask for, and how you check it.',
    ),
};
