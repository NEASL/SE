// The drawings of the lesson about the terminal and the shell.
//
// The idea of "See it": the shell changes your line before the program starts.
// So the program gets the names of the files, and never the star.
// The reader types any line. A very small shell in this file works it out, and shows each step.

import { arrow, box, column, figure, group, lines, part, parts, seeIt, stack } from '../../../../site/viz/kit.ts';

// --- A very small shell ----------------------------------------------------------

/** The files in the folder of the reader. */
const FILES: Record<string, string[]> = {
  'menu.txt': ['latte 3.50', 'tea 2.80'],
  'monday.log': ['09:12 GET /menu 200 4ms', '09:13 POST /orders 201 12ms'],
  'new menu.txt': ['latte 3.80', 'tea 3.00'],
  'tuesday.log': ['09:39 POST /orders 201 12ms', '09:40 POST /orders 500 31ms'],
};
const VARIABLES: Record<string, string> = { HOME: '/home/you', USER: 'you', PWD: '/home/you/shop' };

const PIECE = /"(?:\\.|[^"\\])*"|'[^']*'|\\.|[^\s"'\\]+/g;
const WORD = /(?:"(?:\\.|[^"\\])*"|'[^']*'|\\.|[^\s"'\\])+/g;
/** Signs with a meaning that this small shell does not have. */
const NOT_HERE = /[|&;<>(){}[\]`!#^=]/;

const isInQuotes = (piece: string): boolean => /^["'\\]/.test(piece);
const values = (text: string): string => text.replace(/\$(\w+)/g, (_, name: string) => VARIABLES[name] ?? '');

/** One word of the line, and what the shell puts in its place. A star can become many names, or none. */
function replace(word: string): string[] {
  let text = '';
  let pattern = '';
  for (const [index, piece] of (word.match(PIECE) ?? []).entries()) {
    const value =
      piece.startsWith("'") ? piece.slice(1, -1)
      : piece.startsWith('"') ? values(piece.slice(1, -1)).replace(/\\(["\\$])/g, '$1')
      : piece.startsWith('\\') ? piece.slice(1)
      : values(index === 0 ? piece.replace(/^~(?=\/|$)/, '$HOME') : piece);
    const exact = value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    text += value;
    pattern += isInQuotes(piece) ? exact : exact.replaceAll('\\*', '.*').replaceAll('\\?', '.');
  }
  const hasStar = (word.match(PIECE) ?? []).some((piece) => !isInQuotes(piece) && /[*?]/.test(piece));
  if (hasStar) return Object.keys(FILES).filter((name) => new RegExp(`^${pattern}$`).test(name));
  return text === '' && !/["']/.test(word) ? [] : [text]; // a value that is empty leaves no word behind
}

/** An error looks different from an answer, so the reader sees it at once. */
type Problem = { text: string; look: 'warn' };
type Answer = { prints: (string | Problem)[]; waits?: boolean; gone?: string[] };

const problem = (text: string): Problem => ({ text, look: 'warn' });
const missing = (program: string, name: string): Problem => problem(`${program}: ${name}: No such file or directory`);
/** Splits the words into options, like -c, and the rest. */
const sorted = (words: string[]) => ({ options: words.filter((word) => /^-./.test(word)).join(''), rest: words.filter((word) => !/^-./.test(word)) });

const PROGRAMS: Record<string, (words: string[]) => Answer> = {
  echo: (words) => ({ prints: [words.join(' ')] }),
  cat: (words) => (words.length === 0 ? { prints: [], waits: true } : { prints: words.flatMap<string | Problem>((name) => FILES[name] ?? missing('cat', name)) }),
  ls: (words) => ({ prints: words.length === 0 ? Object.keys(FILES) : [...words.filter((name) => !FILES[name]).map((name) => missing('ls', name)), ...words.filter((name) => FILES[name])] }),
  rm: (words) => ({ prints: words.filter((name) => !FILES[name]).map((name) => missing('rm', name)), gone: [...new Set(words)].filter((name) => FILES[name]) }),
  grep: (words) => {
    const { options, rest: [text, ...names] } = sorted(words);
    if (text === undefined) return { prints: [problem('usage: grep [options] text [file ...]')] };
    if (names.length === 0) return { prints: [], waits: true };
    return {
      prints: names.flatMap((name) => {
        const found = FILES[name]?.filter((line) => line.includes(text));
        if (!found) return missing('grep', name);
        const front = names.length > 1 ? `${name}:` : '';
        return options.includes('c') ? `${front}${found.length}` : found.map((line) => front + line);
      }),
    };
  },
  wc: (words) => {
    const { rest: names } = sorted(words);
    return names.length === 0 ? { prints: [], waits: true } : { prints: names.map((name) => (FILES[name] ? `${FILES[name].length} ${name}` : missing('wc', name))) };
  },
};

/** What happens with a line, from the first cut to the answer. It stops at the first problem, and "why" says which one. */
type Result = {
  words: string[];
  /** The words after the shell. "isNew" means that the shell wrote it. */
  finished?: { text: string; isNew: boolean }[];
  answer?: Answer;
  /** What the shell itself says, like "command not found". */
  shellSays?: string;
  why: string;
};

function run(line: string): Result {
  const words = line.match(WORD) ?? [];
  if (words.length === 0) return { words, why: line.trim() === '' ? 'An empty line starts nothing. Type a command, or take one of the examples.' : UNFINISHED };
  if (/["'\\]/.test(line.replace(PIECE, ''))) return { words, why: UNFINISHED };
  const strange = words.flatMap((word) => word.match(PIECE)!).filter((piece) => !isInQuotes(piece)).map((piece) => NOT_HERE.exec(piece)?.[0]).find(Boolean);
  if (strange) return { words, why: `This small shell knows one command at a time, and it does not know the sign ${strange} yet. A real shell does.` };

  const changed = words.map((word) => ({ word, becomes: replace(word) }));
  const none = changed.find(({ word, becomes }) => becomes.length === 0 && /[*?]/.test(word));
  if (none) return { words, shellSays: `zsh: no matches found: ${none.word}`, why: `No name in this folder fits ${none.word}. So zsh stops, and no program starts. The shell bash would hand over the star itself.` };

  const finished = changed.flatMap(({ word, becomes }) => becomes.map((text) => ({ text, isNew: text !== word })));
  const [program, ...given] = finished.map(({ text }) => text);
  if (program === undefined) return { words, finished, why: 'This variable is empty, so nothing is left of your line.' };
  const answer = PROGRAMS[program]?.(given);
  if (!answer) return { words, finished, shellSays: `zsh: command not found: ${program}`, why: `The shell looked into every folder of its list, and no program has the name ${program || '""'}. So nothing starts.` };
  return { words, finished, answer, why: explain(program, words, given, answer) };
}

const UNFINISHED = 'A quote has no partner, or the line ends in the middle. So the shell waits for the rest.';

/** One or two sentences about the most important thing in this line. */
function explain(program: string, words: string[], given: string[], { waits, gone = [] }: Answer): string {
  const star = words.find((word) => /[*?]/.test(word.replace(/"[^"]*"|'[^']*'|\\./g, '')));
  const names = given.filter((word) => FILES[word]).length;
  if (gone.length > 0 && words.includes('*')) return `A star alone means every file. So all ${gone.length} files go, also the menu. Here zsh asks once more if you are sure, but bash and a script do not.`;
  if (gone.length > 0) return `${gone.length === 1 ? 'One file is' : `${gone.length} files are`} gone. rm got finished names, asked nothing, and there is no way back.`;
  if (waits) return `Without the name of a file, ${program} reads from your keyboard. So it waits, and Ctrl+C gets you out.`;
  if (star) return `The shell wrote ${names === 1 ? 'one name' : `${names} names`} in the place of ${star}. The program ${program} gets the names, and it never knows about your star.`;
  if (words.includes('new') && words.includes('menu.txt')) return `A space ends a word. So ${program} gets two names, "new" and "menu.txt", and nobody has a file "new".`;
  if (words.slice(1).some((word) => /["']/.test(word))) return `The quotes keep a text in one piece, and then the shell takes them away. So ${program} never sees them.`;
  if (words.some((word) => /^~|\$/.test(word))) return `The shell wrote the value there before ${program} started. The program gets a finished text.`;
  return `There is no sign to replace here. So ${program} gets ${given.length === 0 ? 'nothing' : 'your words'} exactly as you typed ${given.length === 1 ? 'it' : 'them'}.`;
}

// --- See it ------------------------------------------------------------------------

const asCall = (program: string, given: string[]): string => `${program}(${given.map((word) => JSON.stringify(word)).join(', ')})`;
const nothing = (label: string) => box({ label, look: 'dashed' });

export default seeIt<{ line: string }>({
  kind: 'Type it',
  title: 'What does the program really get?',
  start: { line: 'grep 500 *.log' },
  draw: ({ line }) => {
    const { words, finished, answer, shellSays } = run(line);
    const [program, ...given] = finished?.map(({ text }) => text) ?? [];
    const gone = answer?.gone ?? [];
    const prints = [...(shellSays ? [problem(shellSays)] : []), ...(answer?.prints ?? []), ...(answer?.waits ? ['...'] : [])];
    return parts(
      part('1. The shell cuts your line into words', words.length > 0 ? group(...words.map((label) => box({ label }))) : nothing('no words')),
      part('2. It replaces the signs * ? ~ and $', finished?.length ? group(...finished.map(({ text, isNew }, index) => box({ label: text || '""', look: isNew ? 'now' : 'quiet', key: `word-${index}`, from: `file-${text}` }))) : nothing('it stops here')),
      part('3. It finds the program, and makes the call', answer && program ? lines({ text: asCall(program, given), look: 'topic' }) : nothing('no program starts')),
      part('What you see in the window', prints.length > 0 ? lines(...prints) : nothing('no text')),
      part(`Your folder after that: ${Object.keys(FILES).length - gone.length} files`, group(...Object.keys(FILES).map((name) => (gone.includes(name) ? nothing(name) : box({ label: name, key: `file-${name}` }))))),
    );
  },
  words: ({ line }) => run(line).why,
  controls: [
    {
      ask: 'Your line',
      text: ({ line }) => line,
      type: (_, line) => ({ line }),
      tries: ['grep 500 *.log', 'cat new menu.txt', 'cat "new menu.txt"', 'gerp 500 *.log', 'rm * .log', 'echo ~ $USER *'],
    },
  ],
});

// --- Example: a pipe, one program at a time ----------------------------------------

const LOG = ['09:38 GET /menu 200 4ms', '09:38 POST /orders 201 12ms', '09:39 GET /menu 200 5ms', '09:39 POST /orders 201 12ms', '09:40 GET /menu 200 4ms', '09:40 POST /orders 500 31ms', '09:41 GET /menu 200 4ms', '09:41 POST /orders 500 30ms'];

type Stage = 'cut' | 'sort' | 'uniq';

const STAGES: Record<Stage, { label: string; command: string; run: (input: string[]) => string[] }> = {
  cut: { label: 'cut', command: "cut -d ' ' -f 2-4", run: (input) => input.map((line) => line.split(' ').slice(1, 4).join(' ')) },
  sort: { label: 'sort', command: 'sort', run: (input) => [...input].sort() },
  uniq: {
    label: 'uniq -c',
    command: 'uniq -c',
    run: (input) => input.flatMap((line, index) => {
      if (line === input[index - 1]) return [];
      const next = input.findIndex((other, at) => at > index && other !== line);
      return `${String((next < 0 ? input.length : next) - index).padStart(4)} ${line}`;
    }),
  },
};
const ALL = Object.keys(STAGES) as Stage[];

const pipe = seeIt<Record<Stage, boolean>>({
  kind: 'Switch it on and off',
  title: 'A pipe, one program at a time',
  start: { cut: false, sort: false, uniq: false },
  draw: (is) => {
    const on = ALL.filter((stage) => is[stage]);
    const result = on.reduce((input, stage) => STAGES[stage].run(input), LOG);
    return column(
      part('Your line', lines({ text: ['cat requests.log', ...on.map((stage) => STAGES[stage].command)].join(' | '), look: 'topic' })),
      arrow('', 'now'),
      part(`What comes out: ${result.length} lines`, lines(...result)),
    );
  },
  words: ({ cut, sort, uniq }) => {
    if (cut && sort && uniq) return 'Eight lines became three groups, each with its number. In SQL, this is GROUP BY with COUNT(*).';
    if (cut && uniq) return 'Every group has only one line. The program uniq compares a line with the one right above it, and without sort the same lines are not neighbours.';
    if (uniq) return 'Nothing is counted together, because every line has another time or duration. First cut must take those words away.';
    if (cut && sort) return 'Now the same lines stand together. That is what uniq needs.';
    if (cut) return 'Only the words 2 to 4 are left, like three columns of a table. What you ask for decides which columns you keep.';
    if (sort) return 'The lines are in order of the text, so the time comes first. Here they were in this order already.';
    return 'This is a part of the log: eight requests, as the order service wrote them. Switch the programs on, from left to right.';
  },
  controls: ALL.map((stage) => ({ label: STAGES[stage].label, tap: (is) => ({ ...is, [stage]: !is[stage] }), on: (is) => is[stage] })),
});

// --- Drawings in the text ----------------------------------------------------------

export const drawings = {
  pipe,

  /** How it works: the parts of a command. */
  'one-line': () =>
    figure(
      group(
        box({ label: 'grep', note: 'the program', look: 'topic' }),
        box({ label: '-c', note: 'an option: count' }),
        box({ label: '500', note: 'what to look for' }),
        box({ label: 'requests.log', note: 'where to look' }),
      ),
      'As a function in Python, this could be grep("500", "requests.log", count=True).',
    ),

  /** One level deeper: what a program gets, and what it gives back. */
  'hands-over': () =>
    figure(
      column(
        box({ label: 'Shell', note: 'it waits until the program ends' }),
        arrow(),
        box({
          label: 'A process, for example grep',
          look: 'topic',
          inside: stack(
            box({ label: '1. The finished words', note: 'in Python: sys.argv' }),
            box({ label: '2. The current folder', note: 'os.getcwd()' }),
            box({ label: '3. A copy of the settings', note: 'os.environ' }),
            box({ label: '4. Three channels: 0, 1 and 2', note: 'sys.stdin, sys.stdout, sys.stderr' }),
          ),
        }),
        arrow('when it ends'),
        box({ label: 'One number for the shell: the exit code', note: 'sys.exit(0) means that it worked' }),
      ),
      'The shell gives four things to every program that it starts. When the program ends, one number comes back.',
    ),
};
