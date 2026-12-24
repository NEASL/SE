// A sequence for the tests. It is not on the site. It is also a good example for a new one:
// one function draws the whole scene, so everything keeps its place, and each step says only what is different.

import type { Html } from '../site/html.ts';
import { arrow, arrowBack, box, column, part, row, sequence } from '../site/viz/kit.ts';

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

export const DEMO = sequence({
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
