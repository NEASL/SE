// The drawings of the lesson about .zshrc.
//
// The idea of "See it": the place of a line decides who knows it.
// A zsh knows what it ran itself, and it has a copy of the exported values of the one who started it. Nothing else.
// The reader chooses a line and a place. A small model of zsh runs the line there, and then asks four processes.

import { html, type Html } from '../../../../site/html.ts';
import { box, lines, part, parts, seeIt } from '../../../../site/viz/kit.ts';

const HOME = '/home/you';

// --- A small model of zsh ----------------------------------------------------------

/** What one zsh has in its memory. */
type Memory = { aliases: Record<string, string>; values: Record<string, string>; exported: string[] };

/** What a program has that never heard of your files. */
const fresh = (path: string): Memory => ({ aliases: {}, values: { HOME, PATH: path }, exported: ['HOME', 'PATH'] });

/** The start of a process: it gets a copy of the exported values, and nothing else. */
const startedBy = ({ values, exported }: Memory): Memory => ({ aliases: {}, values: Object.fromEntries(exported.map((name) => [name, values[name]!])), exported });

/** Runs one line, like LOG=requests.log, in this memory. */
function run(memory: Memory, line: string): Memory {
  const [, word, name = '', text = ''] = /^(?:(alias|export) )?(\w+)=(.*)$/.exec(line)!;
  if (word === 'alias') return { ...memory, aliases: { ...memory.aliases, [name]: text } };
  return {
    ...memory,
    values: { ...memory.values, [name]: text },
    exported: word === 'export' ? [...memory.exported, name] : memory.exported,
  };
}

type Answer = { text: string; isKnown: boolean };

/** The answer of one zsh to "errors" or to "echo $LOG". A missing command is an error, and a missing value is only an empty line. */
function answer({ aliases, values }: Memory, question: string, shell: string): Answer {
  const [, name] = /^echo \$(\w+)$/.exec(question) ?? [];
  if (name) return { text: values[name] ?? '(an empty line)', isKnown: name in values };
  return question in aliases ? { text: '     20 /orders', isKnown: true } : { text: `${shell}: command not found: ${question}`, isKnown: false };
}

// --- See it ------------------------------------------------------------------------

type Kind = 'alias' | 'value' | 'export';
type Place = 'window' | 'file' | 'script';
type State = { kind: Kind; place: Place };

const LINES: Record<Kind, { label: string; line: string; question: string }> = {
  alias: { label: 'Alias', line: `alias errors="grep ' 500 ' ..."`, question: 'errors' },
  value: { label: 'Value', line: 'LOG=requests.log', question: 'echo $LOG' },
  export: { label: 'Export', line: 'export LOG=requests.log', question: 'echo $LOG' },
};
const PLACES: Record<Place, { label: string; title: string }> = {
  window: { label: 'Window', title: 'You type this into the open window' },
  file: { label: '.zshrc', title: 'You write this into ~/.zshrc' },
  script: { label: 'report.sh', title: 'You write this at the top of report.sh' },
};

/** A process in the tree, with the processes that it started below it. Its look says if it knows the line. */
const process = (label: string, note: string, { text, isKnown }: Answer, ...started: Html[]): Html =>
  html`<div class="v-process"><div class="d-box d-${isKnown ? 'now' : 'dashed'}"><div class="v-who"><span class="d-label">${label}</span><span class="d-note">${note}</span></div><span class="v-text">${text}</span></div>${started.length > 0 && html`<div class="v-started">${started}</div>`}</div>`;

/** The two programs that start everything. */
const starter = (name: string, ...started: Html[]): Html => html`<div class="v-starter">${name}<div class="v-started">${started}</div></div>`;

function draw({ kind, place }: State): Html {
  const { line, question } = LINES[kind];
  const at = (here: Place, memory: Memory): Memory => (here === place ? run(memory, line) : memory);

  const terminal = fresh('/usr/local/bin:/usr/bin:/bin');
  const cron = fresh('/usr/bin:/bin');
  const openWindow = at('window', startedBy(terminal));
  const newWindow = at('file', startedBy(terminal));
  const script = (from: Memory): Html =>
    process('report.sh', place === 'script' ? 'begins with your line' : `got a copy of ${from.exported.join(', ')}, ...`, answer(at('script', startedBy(from)), question, 'report.sh:1'));

  return parts(
    part(PLACES[place].title, lines({ text: line, look: 'topic' })),
    html`<div class="d-part"><span class="d-part-title">Then all four run <span class="v-text">${question}</span></span>${[
      starter(
        'Your terminal starts',
        process('The open window', place === 'window' ? 'you typed your line here' : 'ran .zshrc before your change', answer(openWindow, question, 'zsh')),
        process('A new window', place === 'file' ? 'ran .zshrc, with your line' : 'ran .zshrc, without your line', answer(newWindow, question, 'zsh'), script(newWindow)),
      ),
      starter('cron starts, at 06:00', script(cron)),
    ]}</div>`,
  );
}

const WORDS: Record<Place, Record<Kind, string>> = {
  window: {
    alias: 'This window knows it until you close it. A new window is a new zsh, and starts without it.',
    value: 'The value is in the memory of this one zsh. No other program can look in there.',
    export: 'Only programs that this window starts get a copy. But the new window comes from your terminal.',
  },
  file: {
    alias: 'A new window runs the file. The open one ran it before your change, and a script never reads it.',
    value: 'The new window ran your line. But without export, the value stays in the zsh that has it.',
    export: 'The script did not read the file. It got a copy from its window, and cron has none to give.',
  },
  script: {
    alias: 'The script brings its own line. So it works wherever it starts, also at 06:00.',
    value: 'The script brings its own value. It needs no export, because it uses the value itself.',
    export: 'The script works everywhere. But nothing goes back up: its window still does not know LOG.',
  },
};

export default seeIt<State>({
  kind: 'Switch',
  title: 'Who knows your line?',
  start: { kind: 'alias', place: 'window' },
  draw,
  words: ({ kind, place }) => WORDS[place][kind],
  controls: [
    { ask: 'Your line', choose: (Object.keys(LINES) as Kind[]).map((kind) => ({ label: LINES[kind].label, tap: (state) => ({ ...state, kind }), on: (state) => state.kind === kind })) },
    { ask: 'Where you write it', choose: (Object.keys(PLACES) as Place[]).map((place) => ({ label: PLACES[place].label, tap: (state) => ({ ...state, place }), on: (state) => state.place === place })) },
  ],
});

// --- How it works: the search through PATH -------------------------------------------

/** The programs in each folder, and what they print. */
const FOLDERS: Record<string, Record<string, string>> = {
  [`${HOME}/bin`]: { 'send-report': 'Sent.', 'python3 -V': 'Python 3.14.2' },
  '/usr/local/bin': {},
  '/usr/bin': { ls: 'coffee-shop', 'python3 -V': 'Python 3.12.3' },
};
const BEFORE = '/usr/local/bin:/usr/bin';
const TYPED = ['send-report', 'python3 -V', 'ls'];
/** Three ways to write the line. The label says where your own folder stands. */
const VALUES = { First: '$HOME/bin:$PATH', Last: '$PATH:$HOME/bin', Alone: '$HOME/bin' };

type Search = { value: string; typed: string };

/** Goes through the folders of PATH. The first one that has the program wins. */
export function search({ value, typed }: Search) {
  const folders = value.replace('$HOME', HOME).replace('$PATH', BEFORE).split(':');
  const has = (folder: string) => typed in FOLDERS[folder]!;
  const at = folders.findIndex(has);
  return { folders, at, isElsewhere: folders.filter(has).length > 1, prints: at < 0 ? `zsh: command not found: ${typed.split(' ')[0]}` : FOLDERS[folders[at]!]![typed]! };
}

const path = seeIt<Search>({
  kind: 'Switch',
  title: 'Which file runs?',
  start: { value: VALUES.First, typed: TYPED[0]! },
  draw: (state) => {
    const { folders, at, prints } = search(state);
    return parts(
      part('In .zshrc', lines({ text: `export PATH="${state.value}"`, look: 'topic' })),
      part(
        'The shell asks one folder after the other',
        parts(...folders.map((folder, index) => {
          const isAsked = at < 0 || index <= at;
          return box({ label: `${index + 1}. ${folder}`, note: index === at ? 'found, so this file runs' : isAsked ? 'not here' : 'not asked any more', look: index === at ? 'now' : isAsked ? 'quiet' : 'dashed', key: folder });
        })),
      ),
      part('What you see', lines(`% ${state.typed}`, at < 0 ? { text: prints, look: 'warn' } : prints)),
    );
  },
  words: (state) => {
    const { at, isElsewhere, folders } = search(state);
    if (at < 0) return 'The old list is gone, so the shell asks only your folder. Even ls is not found.';
    if (isElsewhere) return `Two folders have a python3. The first one in the list wins, and nobody asks the other one.${at > 0 ? ' So your own version never runs.' : ''}`;
    if (folders.length === 1) return 'This one works. But it is the only folder in the list now, so try ls too.';
    return 'Only one folder has this program. So here it does not matter if that folder is first or last.';
  },
  controls: [
    { ask: 'Your folder stands', choose: Object.entries(VALUES).map(([label, value]) => ({ label, tap: (state) => ({ ...state, value }), on: (state) => state.value === value })) },
    { ask: 'You type', choose: TYPED.map((typed) => ({ label: typed, tap: (state) => ({ ...state, typed }), on: (state) => state.typed === typed })) },
  ],
});

export const drawings = { path };
