// A very small Git. It knows one folder without sub folders, and a few commands.
//
// What it does know, it does like the real one: the same words, and the same ids. So the ids in the drawings of this lesson
// are real, and the reader can calculate them again. It never looks for files that got a new name, and the real one does.

export type Files = Record<string, string>;
export type Commit = { id: string; files: Files; parent?: string; message: string; time: number };
export type Repo = {
  /** What an editor shows. */
  folder: Files;
  /** What "git add" put there. Its official names are staging area and index. */
  next: Files;
  /** All commits, the oldest first. */
  commits: Commit[];
  /** A branch is a name for one commit. */
  branches: Record<string, string>;
  /** The branch where you are. */
  head: string;
};

// --- Ids ---------------------------------------------------------------------------

const bytesOf = (text: string): number[] => [...new TextEncoder().encode(text)];
const bytesOfId = (id: string): number[] => id.match(/../g)!.map((pair) => parseInt(pair, 16));

/** SHA-1: any number of bytes goes in, and 40 signs come out. Another byte gives another result. */
export function sha1(bytes: number[]): string {
  const padded = [...bytes, 0x80];
  while (padded.length % 64 !== 56) padded.push(0);
  const bits = bytes.length * 8;
  for (let shift = 56; shift >= 0; shift -= 8) padded.push(Math.floor(bits / 2 ** shift) & 255);
  const turn = (value: number, by: number): number => (value << by) | (value >>> (32 - by));

  const result = [0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476, 0xc3d2e1f0];
  for (let at = 0; at < padded.length; at += 64) {
    const word = Array.from({ length: 16 }, (_, index) => padded.slice(at + index * 4, at + index * 4 + 4).reduce((sum, byte) => (sum << 8) | byte, 0));
    for (let index = 16; index < 80; index += 1) word.push(turn(word[index - 3]! ^ word[index - 8]! ^ word[index - 14]! ^ word[index - 16]!, 1));
    let [a, b, c, d, e] = result as [number, number, number, number, number];
    word.forEach((value, index) => {
      const [mixed, key] =
        index < 20 ? [(b & c) | (~b & d), 0x5a827999]
        : index < 40 ? [b ^ c ^ d, 0x6ed9eba1]
        : index < 60 ? [(b & c) | (b & d) | (c & d), 0x8f1bbcdc]
        : [b ^ c ^ d, 0xca62c1d6];
      [a, b, c, d, e] = [(turn(a, 5) + mixed! + e + key! + value) | 0, a, turn(b, 30), c, d];
    });
    [a, b, c, d, e].forEach((value, index) => { result[index] = (result[index]! + value) | 0; });
  }
  return result.map((value) => (value >>> 0).toString(16).padStart(8, '0')).join('');
}

/** Git writes the kind and the length in front of everything, and then calculates the id. */
const idOf = (kind: 'blob' | 'tree' | 'commit', bytes: number[]): string => sha1([...bytesOf(`${kind} ${bytes.length}\0`), ...bytes]);

const names = (files: Files): string[] => Object.keys(files).sort();
export const treeOf = (files: Files): string =>
  idOf('tree', names(files).flatMap((name) => [...bytesOf(`100644 ${name}\0`), ...bytesOfId(idOf('blob', bytesOf(files[name]!)))]));

/** Git wants an address of the author here, and it takes any text. */
const WHO = 'You <you>';
/** 4 January 2027, 09:00. Each commit here comes one minute after the last one, so the ids are always the same. */
const FIRST_TIME = Date.UTC(2027, 0, 4, 9) / 1000;

/** The text of a commit, exactly as Git keeps it. */
export const textOf = ({ files, parent, message, time }: Omit<Commit, 'id'>): string =>
  `tree ${treeOf(files)}\n${parent ? `parent ${parent}\n` : ''}author ${WHO} ${time} +0000\ncommitter ${WHO} ${time} +0000\n\n${message}\n`;

export function makeCommit(files: Files, message: string, before: Commit[], parent = before.at(-1)?.id): Commit {
  const commit = { files, ...(parent && { parent }), message, time: FIRST_TIME + 60 * before.length };
  return { id: idOf('commit', bytesOf(textOf(commit))), ...commit };
}

export const short = (id: string): string => id.slice(0, 7);

// --- Looking at a repo ----------------------------------------------------------------

const commitOf = ({ commits, branches }: Repo, branch: string): Commit => commits.find(({ id }) => id === branches[branch])!;
export const headOf = (repo: Repo): Commit => commitOf(repo, repo.head);

/** The commits of this branch, the newest first. */
export function historyOf(repo: Repo): Commit[] {
  const found = [headOf(repo)];
  for (let parent = found[0]!.parent; parent; parent = found.at(-1)!.parent) found.push(repo.commits.find(({ id }) => id === parent)!);
  return found;
}

/** The names that Git shows next to a commit, like "HEAD -> main, summer". */
export const namesOf = ({ branches, head }: Repo, id: string): string =>
  [head, ...names(branches).reverse().filter((name) => name !== head)].filter((name) => branches[name] === id).map((name) => (name === head ? `HEAD -> ${name}` : name)).join(', ');

type Change = { name: string; how: 'new file' | 'modified' | 'deleted' };

const changes = (before: Files, after: Files): Change[] =>
  [...new Set([...names(before), ...names(after)])].sort().filter((name) => before[name] !== after[name]).map((name) => ({ name, how: !(name in before) ? 'new file' : !(name in after) ? 'deleted' : 'modified' }));

const list = (all: Change[]): string[] => all.map(({ name, how }) => `\t${`${how}:`.padEnd(12)}${name}`);

function status(repo: Repo): string[] {
  const staged = changes(headOf(repo).files, repo.next);
  const all = changes(repo.next, repo.folder);
  const [open, unknown] = [all.filter(({ how }) => how !== 'new file'), all.filter(({ how }) => how === 'new file')];
  const last =
    staged.length > 0 ? []
    : open.length > 0 ? ['no changes added to commit (use "git add" and/or "git commit -a")']
    : unknown.length > 0 ? ['nothing added to commit but untracked files present (use "git add" to track)']
    : ['nothing to commit, working tree clean'];
  return [
    `On branch ${repo.head}`,
    ...(staged.length > 0 ? ['Changes to be committed:', '  (use "git restore --staged <file>..." to unstage)', ...list(staged), ''] : []),
    ...(open.length > 0 ? ['Changes not staged for commit:', `  (use "git add${open.some(({ how }) => how === 'deleted') ? '/rm' : ''} <file>..." to update what will be committed)`, '  (use "git restore <file>..." to discard changes in working directory)', ...list(open), ''] : []),
    ...(unknown.length > 0 ? ['Untracked files:', '  (use "git add <file>..." to include in what will be committed)', ...unknown.map(({ name }) => `\t${name}`), ''] : []),
    ...last,
  ];
}

/** How many lines are the same in both texts, in the same order. */
function linesInBoth(before: string[], after: string[]): number {
  let row = Array<number>(after.length + 1).fill(0);
  for (const line of before) {
    const next = [0];
    after.forEach((other, index) => next.push(line === other ? row[index]! + 1 : Math.max(row[index + 1]!, next[index]!)));
    row = next;
  }
  return row.at(-1)!;
}

const count = (number: number, word: string): string => `${number} ${word}${number === 1 ? '' : 's'}`;

/** What Git says after a commit: "1 file changed, 1 insertion(+)". */
function summary(before: Files, after: Files): string[] {
  const all = changes(before, after);
  let [more, less] = [0, 0];
  for (const { name } of all) {
    const [old, now] = [before, after].map((files) => (files[name] ?? '').split('\n').slice(0, -1)) as [string[], string[]];
    const same = linesInBoth(old, now);
    more += now.length - same;
    less += old.length - same;
  }
  const isEmpty = more + less === 0;
  return [
    ` ${count(all.length, 'file')} changed${more > 0 || isEmpty ? `, ${count(more, 'insertion')}(+)` : ''}${less > 0 || isEmpty ? `, ${count(less, 'deletion')}(-)` : ''}`,
    ...all.filter(({ how }) => how !== 'modified').map(({ name, how }) => ` ${how === 'deleted' ? 'delete' : 'create'} mode 100644 ${name}`),
  ];
}

// --- The commands -------------------------------------------------------------------------

/** What a command gives back. "isWrong" means that it did not do what you wanted. "isUnknown" means that only a real Git can do it. */
export type Answer = { repo: Repo; prints: string[]; isWrong?: boolean; isUnknown?: boolean };

type Command = (repo: Repo, words: string[]) => Answer;

const without = (files: Files, name: string): Files => Object.fromEntries(Object.entries(files).filter(([other]) => other !== name));
const wrong = (repo: Repo, ...prints: string[]): Answer => ({ repo, prints, isWrong: true });
const unknown = (repo: Repo): Answer => ({ repo, prints: [], isUnknown: true });
const isOption = (word: string): boolean => word.startsWith('-');

function add(repo: Repo, words: string[]): Answer {
  if (words.length === 0) return wrong(repo, 'Nothing specified, nothing added.', "hint: Maybe you wanted to say 'git add .'?", 'hint: Disable this message with "git config advice.addEmptyPathspec false"');
  if (words.some((word) => isOption(word) && word !== '-A')) return unknown(repo);
  if (words.some((word) => word === '.' || word === '-A')) return { repo: { ...repo, next: repo.folder }, prints: [] };
  const lost = words.find((name) => !(name in repo.folder) && !(name in repo.next));
  if (lost !== undefined) return wrong(repo, `fatal: pathspec '${lost}' did not match any files`);
  const next = words.reduce((files, name) => (name in repo.folder ? { ...files, [name]: repo.folder[name]! } : without(files, name)), repo.next);
  return { repo: { ...repo, next }, prints: [] };
}

function commit(repo: Repo, words: string[]): Answer {
  const [option, message, ...rest] = words;
  if (rest.length > 0 || message === undefined || !['-m', '-am'].includes(option!)) return unknown(repo);
  // With -a, all files that Git knows already go into the commit, as they are in the folder.
  const next = option === '-am' ? Object.fromEntries(Object.keys(repo.next).filter((name) => name in repo.folder).map((name) => [name, repo.folder[name]!])) : repo.next;
  const before = headOf(repo).files;
  if (changes(before, next).length === 0) return wrong(repo, ...status({ ...repo, next }));
  if (message.trim() === '') return wrong(repo, 'Aborting commit due to empty commit message.');
  const made = makeCommit(next, message.trimEnd(), repo.commits, headOf(repo).id);
  return {
    repo: { ...repo, next, commits: [...repo.commits, made], branches: { ...repo.branches, [repo.head]: made.id } },
    prints: [`[${repo.head} ${short(made.id)}] ${made.message}`, ...summary(before, next)],
  };
}

function restore(repo: Repo, words: string[]): Answer {
  const isStaged = words[0] === '--staged';
  const files = isStaged ? words.slice(1) : words;
  if (files.some(isOption)) return unknown(repo);
  if (files.length === 0) return wrong(repo, 'fatal: you must specify path(s) to restore');
  const [from, to] = isStaged ? [headOf(repo).files, repo.next] : [repo.next, repo.folder];
  const known = isStaged ? { ...from, ...to } : from;
  const all = files.includes('.') ? names(known) : files;
  const lost = all.length === 0 ? '.' : all.find((name) => !(name in known));
  if (lost !== undefined) return wrong(repo, `error: pathspec '${lost}' did not match any file(s) known to git`);
  const after = all.reduce((result, name) => (name in from ? { ...result, [name]: from[name]! } : without(result, name)), to);
  return { repo: isStaged ? { ...repo, next: after } : { ...repo, folder: after }, prints: [] };
}

const BRANCH_NAME = /^(?![.-])(?!.*(?:\.\.|\.lock$|\.$))[\w.-]+$/;

function makeBranch(repo: Repo, name: string): Answer {
  if (!BRANCH_NAME.test(name)) return wrong(repo, `fatal: '${name}' is not a valid branch name`, 'hint: See `man git check-ref-format`', 'hint: Disable this message with "git config advice.refSyntax false"');
  if (name in repo.branches) return wrong(repo, `fatal: a branch named '${name}' already exists`);
  return { repo: { ...repo, branches: { ...repo.branches, [name]: headOf(repo).id } }, prints: [] };
}

function switchTo(repo: Repo, words: string[]): Answer {
  if (words[0] === '-c' && words.length === 2) {
    const made = makeBranch(repo, words[1]!);
    return made.isWrong ? made : { repo: { ...made.repo, head: words[1]! }, prints: [`Switched to a new branch '${words[1]}'`] };
  }
  const [name, ...rest] = words;
  if (name === undefined || rest.length > 0 || isOption(name)) return unknown(repo);
  if (name === repo.head) return { repo, prints: [...changes(headOf(repo).files, repo.folder).filter((change) => change.name in repo.next || change.how === 'deleted').map(letter), `Already on '${name}'`] };
  if (!(name in repo.branches)) return wrong(repo, `fatal: invalid reference: ${name}`);

  // Git changes only the files that are different in the two commits, and never one with work that is in no commit.
  const [here, there] = [headOf(repo).files, commitOf(repo, name).files];
  const moving = changes(here, there).map((change) => change.name).filter((file) => repo.next[file] !== there[file] || repo.next[file] !== repo.folder[file]);
  const strange = moving.filter((file) => !(file in repo.next) && !(file in here) && file in repo.folder);
  const busy = moving.filter((file) => !strange.includes(file) && (repo.next[file] !== here[file] ? repo.next[file] !== there[file] : repo.folder[file] !== here[file] && file in repo.folder));
  if (busy.length > 0 || strange.length > 0) {
    return wrong(
      repo,
      ...(busy.length > 0 ? ['error: Your local changes to the following files would be overwritten by checkout:', ...busy.map((file) => `\t${file}`), 'Please commit your changes or stash them before you switch branches.'] : []),
      ...(strange.length > 0 ? ['error: The following untracked working tree files would be overwritten by checkout:', ...strange.map((file) => `\t${file}`), 'Please move or remove them before you switch branches.'] : []),
      'Aborting',
    );
  }
  const move = (files: Files): Files => changes(here, there).reduce((result, { name: file }) => (repo.next[file] === there[file] ? result : file in there ? { ...result, [file]: there[file]! } : without(result, file)), files);
  const after = { ...repo, head: name, next: move(repo.next), folder: move(repo.folder) };
  return { repo: after, prints: [...changes(there, after.folder).filter((change) => change.name in after.next || change.how === 'deleted').map(letter), `Switched to branch '${name}'`] };
}

const letter = ({ name, how }: Change): string => `${{ 'new file': 'A', modified: 'M', deleted: 'D' }[how]}\t${name}`;

function log(repo: Repo, words: string[]): Answer {
  const isShort = words[0] === '--oneline';
  if (words.length > (isShort ? 1 : 0)) return unknown(repo);
  const day = (time: number) => new Date(time * 1000).toUTCString().replace(/^(\w+), 0?(\d+) (\w+) (\d+) ([\d:]+) GMT$/, '$1 $3 $2 $5 $4 +0000');
  const prints = historyOf(repo).flatMap(({ id, message, time }, index) => {
    const at = namesOf(repo, id);
    const tail = at ? ` (${at})` : '';
    return isShort ? [`${short(id)}${tail} ${message}`] : [...(index > 0 ? [''] : []), `commit ${id}${tail}`, `Author: ${WHO}`, `Date:   ${day(time)}`, '', `    ${message}`];
  });
  return { repo, prints };
}

const branch: Command = (repo, words) =>
  words.length === 0 ? { repo, prints: names(repo.branches).map((name) => `${name === repo.head ? '*' : ' '} ${name}`) }
  : words.length > 1 || isOption(words[0]!) ? unknown(repo)
  : makeBranch(repo, words[0]!);

const GIT: Record<string, Command> = {
  add, commit, restore, branch, log,
  switch: switchTo,
  status: (repo, words) => (words.length > 0 ? unknown(repo) : { repo, prints: status(repo) }),
};

const FILE_NAME = /^(?!\.{1,2}$)[\w.][\w.-]*$/;

const SHELL: Record<string, Command> = {
  git: (repo, [name = '', ...words]) => (Object.hasOwn(GIT, name) ? GIT[name]!(repo, words) : unknown(repo)),
  ls: (repo, words) => (words.length > 0 ? unknown(repo) : { repo, prints: names(repo.folder).filter((name) => !name.startsWith('.')) }),
  cat: (repo, words) => {
    if (words.length === 0 || words.some(isOption)) return unknown(repo);
    const lost = words.some((name) => !(name in repo.folder));
    return { repo, prints: words.flatMap((name) => repo.folder[name]?.split('\n').slice(0, -1) ?? [`cat: ${name}: No such file or directory`]), ...(lost && { isWrong: true }) };
  },
  rm: (repo, words) => {
    if (words.length === 0 || words.some(isOption)) return unknown(repo);
    const lost = words.filter((name) => !(name in repo.folder));
    return { repo: { ...repo, folder: words.reduce(without, repo.folder) }, prints: lost.map((name) => `rm: cannot remove '${name}': No such file or directory`), ...(lost.length > 0 && { isWrong: true }) };
  },
  echo: (repo, words) => {
    const at = words.findIndex((word) => word === '>' || word === '>>');
    if (at < 0) return { repo, prints: [words.join(' ')] };
    const [name, ...rest] = words.slice(at + 1);
    if (name === undefined || rest.length > 0 || !FILE_NAME.test(name)) return unknown(repo);
    const text = `${words.slice(0, at).join(' ')}\n`;
    return { repo: { ...repo, folder: { ...repo.folder, [name]: words[at] === '>>' ? `${repo.folder[name] ?? ''}${text}` : text } }, prints: [] };
  },
};

/** Cuts a line into words, like a shell. Quotes keep a text together. It returns nothing when a quote has no partner, or for a sign with a meaning that is not here. */
export function wordsOf(line: string): string[] | undefined {
  const pieces = line.trim().match(/>>?|(?:"[^"$`\\]*"|'[^']*'|[^\s"'>])+/g) ?? [];
  if (pieces.join('').length !== line.replace(/\s+(?=(?:[^"']|"[^"]*"|'[^']*')*$)/g, '').length) return undefined;
  const bare = pieces.join(' ').replace(/"[^"]*"|'[^']*'/g, '');
  if (/["'$`\\|&;<(){}[\]*?~#!]/.test(bare)) return undefined;
  return pieces.map((piece) => piece.replace(/"([^"]*)"|'([^']*)'/g, (_, double?: string, single?: string) => double ?? single ?? ''));
}

export function run(repo: Repo, line: string): Answer {
  const words = wordsOf(line);
  const [program = '', ...rest] = words ?? [];
  return Object.hasOwn(SHELL, program) ? SHELL[program]!(repo, rest) : unknown(repo);
}

/** A shop with one commit, and a password that Git does not know yet. */
const firstMenu = makeCommit({ 'menu.txt': 'latte 3.50\n' }, 'First menu', []);
export const START: Repo = {
  folder: { ...firstMenu.files, '.env': 'PASSWORD=tiger\n' },
  next: firstMenu.files,
  commits: [firstMenu],
  branches: { main: firstMenu.id },
  head: 'main',
};
