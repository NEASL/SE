// Two drawings for the tests: a sequence, and one with every kind of control and every part of the kit.
// They are not on the site, so the tests do not change when a lesson changes.

import type { Html } from '../site/html.ts';
import { arrow, arrowBack, bars, box, column, lines, part, row, screen, seeIt, sequence, table, tapBox } from '../site/viz/kit.ts';

// --- Things happen one after the other -------------------------------------------

type Scene = {
  /** What stands in the window, and what the shell does. An empty place is a dashed box, so nothing jumps. */
  terminal: Html;
  shell: Html;
  program?: 'found' | 'runs';
  /** What moves in this step. */
  moves?: 'line' | 'search' | 'answer';
};

const line = (look: 'now' | 'quiet') => box({ label: 'ls', note: 'your line', look, key: 'line' });
const answer = box({ label: 'menu.txt orders.txt', note: 'the answer', look: 'now', key: 'answer', from: 'ls' });
const quiet = (label: string, note: string) => box({ label, note, look: 'dashed' });
const wait = quiet('Nothing new', 'you wait');

const scene = ({ terminal, shell, program, moves }: Scene) =>
  column(
    part('Terminal: the window', terminal),
    moves === 'answer' ? arrowBack('', 'now') : arrow('', moves === 'line' ? 'now' : 'quiet'),
    part('Shell: it reads your line', shell),
    arrow('', moves === 'search' ? 'now' : 'quiet'),
    part(
      'Programs on your computer',
      row(box({ label: 'git', note: 'waits' }), box({ label: 'ls', note: program ?? 'waits', look: program ? 'now' : 'quiet', key: 'ls' }), box({ label: 'node', note: 'waits' })),
    ),
  );

export const SEQUENCE = sequence({
  title: 'What happens after you press Enter',
  steps: [
    {
      name: 'You press Enter',
      drawing: scene({ terminal: line('now'), shell: quiet('Ready', 'it waits for a line') }),
      words: 'The terminal is only the window. It takes what you type, and it shows what comes back.',
    },
    {
      name: 'The shell gets your line',
      drawing: scene({ terminal: wait, shell: line('now'), moves: 'line' }),
      words: 'It cuts the line into words. The first word says which program you want.',
    },
    {
      name: 'The shell looks for the program',
      drawing: scene({ terminal: wait, shell: line('quiet'), program: 'found', moves: 'search' }),
      words: 'It goes through a list of folders, one after the other, until it finds a file with this name.',
    },
    {
      name: 'The program runs',
      drawing: scene({ terminal: wait, shell: quiet('Busy', 'it waits until the program ends'), program: 'runs' }),
      words: 'The shell starts the program. The program reads the names of the files in your folder.',
    },
    {
      name: 'The answer comes back',
      drawing: scene({ terminal: answer, shell: quiet('Ready', 'it waits for your next line'), moves: 'answer' }),
      words: 'The program writes the names into the window and ends. Now the shell is ready for your next line.',
    },
  ],
});

// --- The reader changes something ------------------------------------------------

type State = { name: string; copies: number; isFast: boolean; open: string; taps: number };

export const PLAYGROUND = seeIt<State>({
  kind: 'Try it',
  title: 'Every kind of control',
  start: { name: 'orders', copies: 2, isFast: false, open: 'port', taps: 0 },
  draw: ({ name, copies, isFast, open, taps }) =>
    column(
      screen('localhost:3000/orders', box({ label: name || 'nothing', note: `${taps} taps`, look: name ? 'topic' : 'dashed' })),
      arrow(),
      lines(`GET /${name}`, { text: 'host: localhost', look: 'quiet' }, { text: isFast ? '200 in 4 ms' : '500 in 900 ms', look: isFast ? 'now' : 'warn' }, { text: 'the old line', look: 'gone' }, { text: 'the topic', look: 'topic' }),
      arrow(),
      table(['', 'Answer', 'Time'], ['one', '200', { text: '4 ms', look: 'now' }], ['two', { text: '500', look: 'warn' }, '900 ms']),
      arrow(),
      bars(10, { label: 'Copies', value: copies, says: String(copies) }, { label: 'Most', value: 10, says: '10', look: 'now' }),
      arrow(),
      row(...['port', 'host'].map((word) => tapBox({ label: word, note: open === word ? 'open' : 'closed', tap: ['open', word], isOn: open === word }))),
    ),
  words: ({ name, copies, open }) => `The name has ${name.length} letters, and there are ${copies} copies. The box "${open}" is open.`,
  controls: [
    { ask: 'A name', text: ({ name }) => name, type: (state, name) => ({ ...state, name }), enter: (state) => ({ ...state, taps: state.taps + 1 }), tries: ['orders', '*.log "a b"'] },
    { ask: 'How fast?', choose: [false, true].map((isFast) => ({ label: isFast ? 'Fast' : 'Slow', tap: (state) => ({ ...state, isFast }), on: (state) => state.isFast === isFast })) },
    { ask: 'Copies', from: 1, to: 10, at: ({ copies }) => copies, says: ({ copies }) => `${copies} of 10`, move: (state, copies) => ({ ...state, copies }) },
    { label: 'Tap', tap: (state) => ({ ...state, taps: state.taps + 1 }) },
    { label: 'Fast', tap: (state) => ({ ...state, isFast: !state.isFast }), on: ({ isFast }) => isFast },
  ],
  taps: { open: (state, open) => ({ ...state, open }) },
});

/** The page loads the drawings of a lesson like this. */
export default PLAYGROUND;
