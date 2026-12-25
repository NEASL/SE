// The drawings of the lesson about the terminal and the shell.
//
// The idea of "See it": the shell changes your line before the program starts.
// So the program gets the names of the files, and never the star.

import type { Html } from '../../../../site/html.ts';
import { arrow, arrowBack, box, column, figure, group, part, row, sequence, stack } from '../../../../site/viz/kit.ts';

// --- See it: from your line to the answer --------------------------------------
//
// One function draws the whole scene, so every thing keeps its place in all steps.
// An empty place is a dashed box with one line of text, as high as the box that stands there in another step.

type Way = 'down' | 'up' | 'still';

type Scene = {
  /** What stands in the window, and what the shell has in its hands. */
  terminal: Html;
  shell: Html;
  /** The two arrows: between the window and the shell, and between the shell and what is under it. */
  ways: [Way, Way];
  /** What goes to the program. It stands next to the lower arrow. */
  gets?: string;
  cat?: 'found' | 'reads both files';
};

const empty = (label: string) => box({ label, look: 'dashed' });
const draw = (way: Way, label = '') => (way === 'up' ? arrowBack(label, 'now') : arrow(label, way === 'down' ? 'now' : 'quiet'));

const scene = ({ terminal, shell, ways, gets, cat }: Scene) =>
  column(
    part('Terminal: the window', terminal),
    draw(ways[0]),
    part('Shell: it reads your line', shell),
    draw(ways[1], gets),
    row(
      part('Your folder', stack(box({ label: 'mon.txt', note: 'latte, tea', key: 'mon' }), box({ label: 'tue.txt', note: 'latte', key: 'tue' }))),
      part('Programs', stack(box({ label: 'grep', note: 'waits' }), box({ label: 'cat', note: cat ?? 'waits', look: cat ? 'now' : 'quiet', key: 'cat' }))),
    ),
  );

/** The words of the line. Each one is a box, and the names of the files come up from the folder. */
const program = box({ label: 'cat', look: 'topic', key: 'word', from: 'line' });
const names = (look: 'now' | 'topic') => [box({ label: 'mon.txt', look, key: 'name-mon', from: 'mon' }), box({ label: 'tue.txt', look, key: 'name-tue', from: 'tue' })];

export default sequence({
  title: 'What happens after you press Enter',
  steps: [
    {
      name: 'You press Enter',
      drawing: scene({ terminal: box({ label: 'cat *.txt', look: 'now', key: 'line' }), shell: empty('waits for a line'), ways: ['still', 'still'] }),
      words: 'You want to read the text of all your files. The terminal is only the window, so it hands your line to the shell.',
    },
    {
      name: 'The shell cuts the line into words',
      drawing: scene({
        terminal: empty('you wait'),
        shell: group(box({ label: 'cat', look: 'now', key: 'word', from: 'line' }), box({ label: '*.txt', look: 'now', key: 'star', from: 'line' })),
        ways: ['down', 'still'],
      }),
      words: 'It cuts at every space. The first word is the program, and the rest is for that program.',
    },
    {
      name: 'The shell replaces the star',
      drawing: scene({ terminal: empty('you wait'), shell: group(program, ...names('now')), ways: ['still', 'up'] }),
      words: 'The word *.txt means: every name that ends with .txt. So the shell looks into your folder, and puts the names there.',
    },
    {
      name: 'The shell looks for the program',
      drawing: scene({ terminal: empty('you wait'), shell: group(program, ...names('topic')), ways: ['still', 'down'], cat: 'found' }),
      words: 'It goes through a list of folders, one after the other. In one of them there is a file with the name cat.',
    },
    {
      name: 'The program runs',
      drawing: scene({ terminal: empty('you wait'), shell: empty('waits for cat'), ways: ['still', 'down'], gets: 'mon.txt tue.txt', cat: 'reads both files' }),
      words: 'The shell starts cat and gives it the two names, never the star. Then cat opens both files and reads them.',
    },
    {
      name: 'The answer comes back',
      drawing: scene({ terminal: box({ label: 'latte tea latte', look: 'now', key: 'answer', from: 'cat' }), shell: empty('waits for your next line'), ways: ['up', 'up'] }),
      words: 'The program writes the text of both files into the window, and ends. Now the shell is ready for your next line.',
    },
  ],
});

// --- Still drawings in the text ----------------------------------------------

const drinks = (...list: string[]) => group(...list.map((label) => box({ label, look: label === 'latte' ? 'topic' : 'quiet' })));

export const drawings = {
  /** The problem: the same question, by hand and with one line. */
  'by-hand': () =>
    figure(
      row(
        box({ label: 'By hand', note: 'all of it again tomorrow', inside: [box({ label: 'Open the file' }), box({ label: 'Count each latte' }), box({ label: 'Write it down' })] }),
        box({ label: 'In the terminal', note: 'the same line tomorrow', look: 'topic', inside: [box({ label: 'grep -c latte orders.txt' }), box({ label: '3', note: 'the answer', look: 'now' })] }),
      ),
      'Both ways find the same number. By hand, the work begins again every evening. In the terminal, you only repeat one line.',
    ),

  /** How it works: the parts of a command. */
  'one-line': () =>
    figure(
      group(
        box({ label: 'grep', note: 'the program', look: 'topic' }),
        box({ label: '-c', note: 'how: count' }),
        box({ label: 'latte', note: 'what to look for' }),
        box({ label: 'orders.txt', note: 'where to look' }),
      ),
      'The first word is the program. The other words tell it what to do. A word that begins with a hyphen is an option, and it changes how the program works.',
    ),

  /** Example: two small programs work together. */
  pipe: () =>
    figure(
      column(
        part('orders.txt', drinks('latte', 'espresso', 'latte', 'tea', 'cappuccino', 'latte')),
        arrow('sort orders.txt', 'now'),
        part('What goes through the pipe', drinks('cappuccino', 'espresso', 'latte', 'latte', 'latte', 'tea')),
        arrow('uniq -c', 'now'),
        part('Your window', group(box({ label: '1 cappuccino' }), box({ label: '1 espresso' }), box({ label: '3 latte', look: 'now' }), box({ label: '1 tea' }))),
      ),
      'First, sort brings the three lattes together. Then uniq makes one line out of them, with the number in front.',
    ),
};
