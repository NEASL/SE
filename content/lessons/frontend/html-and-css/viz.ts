// The drawings of the lesson about HTML and CSS.
//
// The idea of "See it": the look comes from the CSS, and what a thing is comes from the HTML.
// So two buttons can look the same, and one of them works only for some of the guests.

import { arrow, arrowBack, box, column, figure, group, part, row, seeIt, stack } from '../../../../site/viz/kit.ts';

// --- See it: one button, built in two ways -----------------------------------------

type State = {
  tag: 'button' | 'div';
  hasCss: boolean;
  /** What happened last. It gets the accent colour and the words. */
  last: 'start' | 'tag' | 'css';
};

/** What a guest sees. Only the CSS makes the two ways look the same. */
const lookOf = ({ tag, hasCss }: State): string => {
  if (hasCss) return 'white on brown, with round corners';
  return tag === 'button' ? 'a small grey button' : 'only a word, like any other text';
};

function draw(state: State) {
  const { tag, hasCss, last } = state;
  const isButton = tag === 'button';
  const guest = (label: string, note: string, works: boolean) => box({ label, note, look: works ? 'topic' : 'dashed' });
  // The HTML stands in the middle, because both ways begin there. The CSS is only on the way up, to the look.
  return column(
    part('What you see', box({ label: 'Latte', note: lookOf(state), look: last === 'css' ? 'now' : 'quiet' })),
    arrowBack(hasCss ? 'with your CSS' : 'without your CSS', hasCss ? 'quiet' : 'dashed'),
    part('Your HTML', box({ label: `<${tag}>Latte</${tag}>`, note: isButton ? 'means: a button' : 'means nothing, only a box', look: last === 'tag' ? 'now' : 'topic' })),
    arrow(),
    part(
      'Who can order',
      stack(
        guest('A finger or a mouse', 'a tap works', true),
        guest('The keyboard', isButton ? 'Tab and Enter: works' : 'Tab skips it', isButton),
        guest('A screen reader', isButton ? 'says "Latte, button"' : 'never says "button"', isButton),
      ),
    ),
  );
}

function words({ tag, hasCss, last }: State): string {
  const isButton = tag === 'button';
  if (last === 'start') return 'This is a real button with your CSS, and everybody can order. Now build it with <div>, and look for the difference.';
  if (last === 'css') {
    if (hasCss) return 'The look is back. Below it, nothing changed, because CSS only paints.';
    return isButton ? 'Without your CSS, it is small and grey. But it is still a button, and everybody can order.' : 'Without your CSS, you see what it really is: a word. Nobody can know that a tap would order a latte.';
  }
  if (isButton) return hasCss ? 'It looks the same as the <div>. But the browser knows that it is a button, so every guest can use it.' : 'Also without CSS, the browser draws a button and knows how to use it. You get all of that from one word in the HTML.';
  return hasCss ? 'It looks the same, and a tap works. But Tab skips it, and a screen reader never says that it is a button.' : 'Now it does not look like a button, and it never was one.';
}

const build = (tag: State['tag']) => ({
  label: `Use <${tag}>`,
  tap: (state: State): State => ({ ...state, tag, last: 'tag' }),
  on: (state: State) => state.tag === tag,
});

export default seeIt<State>({
  kind: 'Switch',
  title: 'Who can use this button?',
  start: { tag: 'button', hasCss: true, last: 'start' },
  draw,
  words,
  controls: [build('button'), build('div'), { label: 'With CSS', tap: (state) => ({ ...state, hasCss: !state.hasCss, last: 'css' }), on: ({ hasCss }) => hasCss }],
});

// --- Still drawings in the text ----------------------------------------------

export const drawings = {
  /** The solution: the look has one place, and not one in every line. */
  'one-place': () =>
    figure(
      row(
        box({
          label: 'The look in every line',
          note: 'a new colour: four changes',
          inside: ['Espresso', 'Latte', 'Cappuccino', 'Tea'].map((label) => box({ label, note: 'brown' })),
        }),
        box({
          label: 'The look in one place',
          note: 'a new colour: one change',
          inside: [box({ label: 'CSS', note: 'every order button: brown', look: 'topic' }), box({ label: 'HTML', note: 'espresso, latte, cappuccino, tea' })],
        }),
      ),
      'On the left, each line says what it is and how it looks. On the right, the look has its own place, and the HTML stays clean.',
    ),

  /** How it works: the three pieces of a rule. */
  rule: () =>
    figure(
      group(
        box({ label: '.order', note: 'the selector: for which elements', look: 'topic' }),
        box({ label: 'background', note: 'the property: what to change' }),
        box({ label: 'saddlebrown', note: 'the value: how it should be' }),
      ),
      'In the file, this is .order { background: saddlebrown; }. It says: every element with the class "order" gets a brown background.',
    ),

  /** How it works: three rules want a colour for the same button. The strongest one is on top, like in the developer tools. */
  'who-wins': () =>
    figure(
      stack(
        box({ label: '.order { background: saddlebrown }', note: 'wins: a class is more exact', look: 'now' }),
        box({ label: 'button { background: black }', note: 'loses, also when it comes later in the file' }),
        box({ label: 'The CSS of the browser: grey', note: 'loses against every normal rule of yours' }),
      ),
      'Three rules want a colour for the same button. The strongest one stands on top, and the others wait below it. When the winner goes away, the next one takes its place.',
    ),
};
