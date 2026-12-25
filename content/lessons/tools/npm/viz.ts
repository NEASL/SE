// The drawings of the npm lesson.
//
// The idea of "See it": package.json allows many versions, and the lock file names one.
// So two computers with the same package.json can still run different code.

import { arrow, box, column, figure, flow, group, part, row, seeIt, stack } from '../../../../site/viz/kit.ts';

// --- See it: a colleague installs the same project -------------------------------

/** The versions of Express in this story. 5.2.1 and 5.3.0 are real, and 6.0.0 is not out yet. */
const VERSIONS = ['5.2.1', '5.3.0', '6.0.0'] as const;
type Version = (typeof VERSIONS)[number];

/** What you installed. Your lock file names it. */
const YOURS: Version = '5.2.1';

/** The newest version that ^5.2.1 allows: the first number must stay 5. */
const newestThatFits = (out: number): Version => VERSIONS.slice(0, out).findLast((version) => version.startsWith('5.'))!;

type State = {
  /** How many versions are out. */
  out: number;
  /** Does the colleague get your lock file? */
  withLock: boolean;
  /** What the colleague has in node_modules. */
  colleague?: Version | undefined;
  /** What happened last. It gets the accent colour and the words. */
  last: 'start' | 'switch' | 'release' | 'no-more' | 'install';
};

function draw({ out, withLock, colleague, last }: State) {
  const isNew = last === 'install' ? 'now' : 'topic';
  const theirLock = withLock
    ? box({ label: 'Lock file', note: `yours: ${YOURS}`, look: 'topic' })
    : colleague
      ? box({ label: 'Lock file', note: `a new one: ${colleague}`, look: isNew })
      : box({ label: 'Lock file', note: 'not there', look: 'dashed' });

  return column(
    part(
      'Express in the npm registry',
      group(
        ...VERSIONS.map((version, index) =>
          index < out
            ? box({ label: version, note: 'is out', look: last === 'release' && index === out - 1 ? 'now' : 'quiet', key: `version-${version}` })
            : box({ label: version, note: 'not yet', look: 'dashed', key: `version-${version}` }),
        ),
      ),
    ),
    arrow('npm install', last === 'install' ? 'now' : 'quiet'),
    row(
      part('You', stack(box({ label: 'package.json', note: `^${YOURS}` }), box({ label: 'Lock file', note: YOURS, look: 'topic' }), box({ label: 'node_modules', note: `Express ${YOURS}`, look: 'topic' }))),
      part(
        'A colleague',
        stack(
          box({ label: 'package.json', note: `^${YOURS}` }),
          theirLock,
          colleague ? box({ label: 'node_modules', note: `Express ${colleague}`, look: isNew, key: 'theirs', from: `version-${colleague}` }) : box({ label: 'node_modules', note: 'empty', look: 'dashed' }),
        ),
      ),
    ),
  );
}

function words({ out, withLock, colleague, last }: State): string {
  switch (last) {
    case 'start':
      return 'Your colleague has both of your lists, but no packages yet. Let a new version come out, and then let your colleague install.';
    case 'switch':
      return withLock
        ? 'The next colleague gets both lists from you, and nothing is installed there yet.'
        : 'The next colleague gets only package.json. Its sign ^ allows 5.2.1 and every newer version that begins with 5.';
    case 'release':
      return out === VERSIONS.length
        ? 'Imagine that Express 6.0.0 comes out. The list says ^5.2.1, and that never allows a 6.'
        : 'Express 5.3.0 is out. Both computers stay as they are, because nobody installed anything.';
    case 'no-more':
      return 'This story has only three versions. Let a colleague install, with the lock file and without it.';
    case 'install':
      if (withLock) {
        return out === 1
          ? 'Your colleague gets 5.2.1, like you. But so far there is no newer one, so let 5.3.0 come out and try again.'
          : 'Your colleague gets 5.2.1, like you. There is a newer one, but the lock file names this version, so npm takes it.';
      }
      return colleague === YOURS
        ? 'Your colleague gets 5.2.1, but this is luck. No newer version is out yet.'
        : 'Your colleague gets 5.3.0, and you have 5.2.1. The two package.json files are the same, and the code is not.';
  }
}

export default seeIt<State>({
  kind: 'Switch',
  title: 'Does your colleague get the same code?',
  start: { out: 1, withLock: true, last: 'start' },
  draw,
  words,
  controls: [
    { label: 'With your lock file', tap: ({ out }) => ({ out, withLock: true, last: 'switch' }), on: ({ withLock }) => withLock },
    { label: 'Without it', tap: ({ out }) => ({ out, withLock: false, last: 'switch' }), on: ({ withLock }) => !withLock },
    {
      label: 'A new version comes out',
      tap: (state) => (state.out < VERSIONS.length ? { ...state, out: state.out + 1, last: 'release' } : { ...state, last: 'no-more' }),
    },
    {
      // Every tap is a colleague who starts from zero.
      label: 'A colleague installs',
      tap: (state) => ({ ...state, colleague: state.withLock ? YOURS : newestThatFits(state.out), last: 'install' }),
    },
  ],
});

// --- Still drawings in the text ----------------------------------------------

export const drawings = {
  /** The problem: one package needs many others. */
  hunt: () =>
    figure(
      column(
        part('Your project', box({ label: 'server.js' })),
        arrow('needs'),
        box({ label: 'Express', look: 'topic' }),
        arrow('needs 28 packages'),
        group(box({ label: 'router' }), box({ label: 'cookie' }), box({ label: 'send' }), box({ label: '25 more', look: 'dashed' })),
        arrow('and they need'),
        box({ label: '36 more', look: 'dashed' }),
      ),
      'You want one package. But this one needs others, and those need others again. By hand, you would look for 65 packages.',
    ),

  /** How it works: two lists and one folder. */
  'two-lists': () =>
    figure(
      flow(
        box({ label: 'package.json', note: 'the shopping list', inside: box({ label: 'express ^5.3.0', look: 'now' }) }),
        arrow(),
        box({
          label: 'package-lock.json',
          note: 'the receipt',
          look: 'topic',
          inside: [box({ label: 'express 5.3.0', look: 'now' }), box({ label: 'cookie 0.7.2' }), box({ label: '63 more', look: 'dashed' })],
        }),
        arrow(),
        box({ label: 'node_modules', note: 'the shelf', inside: [box({ label: 'express', look: 'now' }), box({ label: 'cookie' }), box({ label: '63 more', look: 'dashed' })] }),
      ),
      'One wish on the shopping list becomes 65 exact versions on the receipt, and 65 folders on the shelf.',
    ),

  /** How it works: the three numbers of a version. */
  version: () =>
    figure(
      group(box({ label: '5', note: 'your code can break' }), box({ label: '3', note: 'something new, and your code still works' }), box({ label: '0', note: 'a repair' })),
      'The first number changes when your code can break. The second one means something new, and the last one means a repair.',
    ),
};
