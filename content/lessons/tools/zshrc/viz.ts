// The drawings of the lesson about .zshrc.
//
// The idea of "See it": zsh runs the file once, when it starts for a person.
// So an open window does not know a new line, and a script never does.

import { arrow, box, column, figure, group, part, row, seeIt, stack } from '../../../../site/viz/kit.ts';

// --- See it: four places, one word ---------------------------------------------

type Place = 'open' | 'again' | 'new' | 'script';

type Story = {
  /** The shell that gets the word, and when it started. */
  shell: string;
  started: string;
  /** What happens between the file and this shell. */
  reads: string;
  works: boolean;
  words: string;
};

const STORIES: Record<Place, Story> = {
  open: {
    shell: 'zsh in the open window',
    started: 'started before your change',
    reads: 'ran the old file',
    works: false,
    words: 'This window ran the file when you opened it. Your line was not there yet, and it does not look again.',
  },
  again: {
    shell: 'zsh in the open window',
    started: 'started before your change',
    reads: 'source ~/.zshrc',
    works: true,
    words: 'The command source runs the file once more, in this window. All other open windows still do not know the line.',
  },
  new: {
    shell: 'zsh in a new window',
    started: 'started after your change',
    reads: 'runs it at the start',
    works: true,
    words: 'A new window starts a new zsh. It runs the whole file from top to bottom, and only then you can type.',
  },
  script: {
    shell: 'zsh with a script',
    started: 'started after your change',
    reads: 'skips the file',
    works: false,
    words: 'A script is a file with commands, and no person types there. So its zsh skips your file, always.',
  },
};

const answer = (works: boolean) =>
  works ? box({ label: '3 latte, 1 tea, 1 espresso ...', note: 'it works', look: 'now' }) : box({ label: 'command not found: drinks', note: 'it does not work', look: 'dashed' });

const choice = (label: string, place: Place) => ({ label, tap: () => place, on: (now: Place) => now === place });

export default seeIt<Place>({
  kind: 'Switch',
  title: 'Who knows your new line?',
  start: 'open',
  draw: (place) => {
    const { shell, started, reads, works } = STORIES[place];
    return column(
      part('Your home folder', box({ label: '.zshrc', note: 'new line: alias drinks=...', look: 'topic' })),
      arrow(reads, works ? 'now' : 'dashed'),
      part('The shell', box({ label: shell, note: started })),
      arrow('drinks'),
      part('The answer', answer(works)),
    );
  },
  words: (place) => STORIES[place].words,
  controls: [choice('The open window', 'open'), choice('After source', 'again'), choice('A new window', 'new'), choice('A script', 'script')],
});

// --- Still drawings in the text ----------------------------------------------

export const drawings = {
  /** The problem: a short name lives only in one shell. */
  'two-windows': () =>
    figure(
      row(
        box({ label: 'Window of yesterday', note: 'closed', inside: [box({ label: 'alias drinks=...' }), box({ label: 'drinks', note: 'works', look: 'topic' })] }),
        box({ label: 'Window of today', note: 'a new shell', inside: [box({ label: 'Nothing here yet', look: 'dashed' }), box({ label: 'drinks', note: 'command not found', look: 'now' })] }),
      ),
      'The short name lived only in the shell of yesterday. A new window starts a new shell, and that one knows nothing about the old one.',
    ),

  /** How it works: the three parts of the name. */
  name: () =>
    figure(
      group(box({ label: '.', note: 'a hidden file' }), box({ label: 'zsh', note: 'the shell that reads it', look: 'topic' }), box({ label: 'rc', note: 'short for "run commands"' })),
      'The dot hides the file, so your home folder stays tidy. The letters rc are from the 1960s. Other shells use them too: the file of bash is .bashrc.',
    ),

  /** How it works: PATH is a list, and the first folder wins. */
  path: () =>
    figure(
      column(
        part('You type', box({ label: 'send-list' })),
        arrow('PATH'),
        stack(
          box({ label: '1. ~/bin', note: 'your folder, added in front: found here', look: 'now' }),
          box({ label: '2. /usr/local/bin', note: 'not asked any more' }),
          box({ label: '3. /usr/bin', note: 'not asked any more' }),
        ),
      ),
      'The shell asks one folder after the other, from the first to the last. The first one that has the program wins.',
    ),
};
