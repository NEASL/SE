// The drawings of the Bootstrap lesson.
//
// The idea of "See it": a rule against Bootstrap wins only for one look of the button.
// New values win for all of them, because the rules of Bootstrap use these values.

import { arrow, box, column, figure, group, part, row, seeIt, stack } from '../../../../site/viz/kit.ts';

// --- See it: three ways to a brown button --------------------------------------

type Way = 'rule-first' | 'rule-last' | 'values';

type Story = {
  /** What stands in your own file. */
  file: string;
  /** Does your file come after Bootstrap? */
  isLast: boolean;
  /** Is the button brown: at rest, under the mouse, and pressed? */
  isBrown: [boolean, boolean, boolean];
  words: string;
};

const STORIES: Record<Way, Story> = {
  'rule-first': {
    file: 'background: saddlebrown',
    isLast: false,
    isBrown: [false, false, false],
    words: 'Nothing is brown. Both files have a rule for this button, and both rules are equally exact. So the later one wins, and that is Bootstrap.',
  },
  'rule-last': {
    file: 'background: saddlebrown',
    isLast: true,
    isBrown: [true, false, false],
    words: 'It looks ready, until somebody touches it. For the mouse and for the press, Bootstrap has more exact rules, and they are still blue.',
  },
  values: {
    file: '--bs-btn-bg, --bs-btn-hover-bg ...',
    isLast: true,
    isBrown: [true, true, true],
    words: 'You wrote no rule against Bootstrap. Its own rules still win, but now they take your colours.',
  },
};

const LOOKS = ['Nobody touches it', 'The mouse is on it', 'Somebody presses it'];

const choice = (label: string, way: Way) => ({ label, tap: () => way, on: (now: Way) => now === way });

export default seeIt<Way>({
  kind: 'Switch',
  title: 'Paint the button brown',
  start: 'rule-first',
  draw: (way) => {
    const { file, isLast, isBrown } = STORIES[way];
    const bootstrap = box({ label: 'bootstrap.min.css', note: 'blue, for every look', key: 'bootstrap' });
    const own = box({ label: 'kitchen.css', note: file, look: 'now', key: 'own' });
    return column(
      part('The page loads, one after the other', stack(...(isLast ? [bootstrap, own] : [own, bootstrap]))),
      arrow('btn btn-primary'),
      part('The button', stack(...LOOKS.map((label, index) => box({ label, note: isBrown[index] ? 'brown' : 'still blue', look: isBrown[index] ? 'topic' : 'dashed' })))),
    );
  },
  words: (way) => STORIES[way].words,
  controls: [choice('My rule first', 'rule-first'), choice('My rule last', 'rule-last'), choice('My values', 'values')],
});

// --- Still drawings in the text ----------------------------------------------

const orders = () => ['Order 1', 'Order 2', 'Order 3'].map((label) => box({ label, look: 'topic' }));

export const drawings = {
  /** The problem: a button is more than one colour. */
  'five-looks': () =>
    figure(
      group(
        box({ label: 'At rest', note: 'nobody touches it', look: 'topic' }),
        box({ label: 'Under the mouse', note: 'a little darker' }),
        box({ label: 'Pressed', note: 'darker again' }),
        box({ label: 'With the keyboard', note: 'a ring around it' }),
        box({ label: 'Switched off', note: 'pale' }),
      ),
      'Most people think only of the first look. The other four tell the barista what is happening.',
    ),

  /** How it works: the same names on two screens. */
  screens: () =>
    figure(
      stack(
        box({ label: 'On a phone', note: 'each order takes 12 of 12 columns', inside: stack(...orders()) }),
        box({ label: 'On a tablet', note: 'each order takes 4 of 12 columns', inside: row(...orders()) }),
      ),
      'The HTML is the same on both screens. Only at 768 pixels, the name col-md-4 begins to count.',
    ),
};
