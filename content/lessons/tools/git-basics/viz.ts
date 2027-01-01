// The drawings of the lesson about Git.
//
// The idea of "See it": every file is in three places: the folder, the next commit, and the history. A command moves it
// from one place to another. The reader types real commands into a very small Git, and sees which place changes.
// The accent colour is only on what the last line changed, and what it took away is struck through once.
// The surprise: a commit takes what "git add" put there, and not what the editor shows.
//
// The idea of "push" in "How it works": a push is fine when a line goes from the new commit back to where "main" stands.
// So every place shows the commits with their lines, and the name "main" that moves.
//
// The idea of "chain" in "One level deeper": the id of a commit is calculated from its text, and the id of the commit before
// is a part of this text. The reader changes one sign in an old message, and counts the new ids.
//
// The small Git is in git.ts. It gives the same answers and the same ids as the real one.

import { html, type Html } from '../../../../site/html.ts';
import { arrow, arrowBack, box, column, lines, part, parts, seeIt, sequence, tapBox } from '../../../../site/viz/kit.ts';
import { headOf, makeCommit, namesOf, run, short, START, textOf, wordsOf, type Answer, type Commit, type Files, type Repo } from './git.ts';

// --- See it: one file, three places --------------------------------------------------------

type Done = { line: string; prints: string[]; isWrong: boolean; why: string; before: Repo };
type State = { line: string; repo: Repo; done?: Done };

const SECRET = '.env';
const differs = (one: Files, other: Files): boolean => [...Object.keys(one), ...Object.keys(other)].some((name) => one[name] !== other[name]);

function explainCommit(before: Repo, after: Repo): string {
  const made = headOf(after);
  const hadSecret = before.commits.some(({ files }) => SECRET in files);
  if (SECRET in made.files && !hadSecret) return 'The password is in the history now. Take it away with rm .env, add everything, and commit again. Then look one commit lower.';
  if (!(SECRET in made.files) && SECRET in headOf(before).files) return 'The newest commit has no .env. But the one below it still has the password, and everybody with a copy can read it.';
  if (Object.keys(after.next).some((name) => after.folder[name] !== after.next[name])) return 'The commit took what was in place 2, and not your folder. So your last change is not in it.';
  return `A new commit, with every file from place 2 in it. It knows the commit before it, and the name ${after.head} moved up.`;
}

/** One or two sentences about what a line did, and what it did not do. */
function explain(before: Repo, line: string, { repo: after, isWrong, isUnknown }: Answer): string {
  const words = wordsOf(line) ?? [];
  const [program, command, option] = words;
  if (line.trim() === '') return 'An empty line does nothing. Type a command, or take one of the examples.';
  if (isUnknown) return 'This small Git does not know this line. It knows add, commit, status, log, restore, switch and branch, and next to them echo, cat, ls and rm.';
  if (isWrong && command === 'commit') return 'Place 2 and the last commit are the same, or there is no message. So there is nothing to save, whatever your folder looks like.';
  if (isWrong) return 'This did not work, and the text in the window says why. No commit is different now.';

  if (program === 'echo' && differs(before.folder, after.folder)) {
    const name = Object.keys(after.folder).find((file) => after.folder[file] !== before.folder[file])!;
    return before.next[name] !== headOf(before).files[name] && name in before.next
      ? `Now there are different versions of ${name} in place 1 and in place 2. Guess first: which one goes into the commit?`
      : 'Only place 1 changed. Git does nothing by itself, so a change in your folder is not safe yet.';
  }
  if (program === 'rm') return 'The file is gone from place 1, and only there. What was in a commit is still in the history.';
  if (program !== 'git') return 'This command only looks at your folder. Git has nothing to do with it.';

  if (command === 'add') {
    if (!differs(before.next, after.next)) return 'Place 2 has this version already, so nothing changed.';
    if (SECRET in after.next && !(SECRET in before.next)) return 'Look at place 2: the password is in it, and it goes into the next commit. The line git restore --staged .env takes it out again.';
    return 'Git copied the file into place 2, as it is at this moment. When you change it again, the new change is not in there.';
  }
  if (command === 'commit') return explainCommit(before, after);
  if (command === 'restore' && option === '--staged') return differs(before.next, after.next) ? 'Place 2 is like the last commit again. Your folder did not change.' : 'Place 2 was like the last commit already, so nothing changed.';
  if (command === 'restore') return differs(before.folder, after.folder) ? 'Your change is gone, and no command brings it back. It was in no commit and not in place 2, so Git never had it.' : 'Your folder was like place 2 already, so nothing changed.';
  if (command === 'switch') {
    if (before.head === after.head) return 'You were on this branch already.';
    return option === '-c' ? 'A new name for the same commit, and you are on it now. Nothing was copied, so this takes no time and no room.' : 'Git put the files of this commit into your folder. The commits of the other branch are still there.';
  }
  if (command === 'status') return 'Git compares the three places, and gives every difference a name. It changes nothing.';
  if (command === 'log') return 'These are the commits of your branch, and the newest one is at the top. It changes nothing.';
  return after === before ? 'These are all branches, and the star is where you are.' : 'A new name for the same commit. You are still on the old branch.';
}

const enter = (state: State): State => {
  const answer = run(state.repo, state.line);
  const why = explain(state.repo, state.line, answer);
  return { line: '', repo: answer.repo, done: { line: state.line, prints: answer.prints, isWrong: Boolean(answer.isWrong || answer.isUnknown), why, before: state.repo } };
};

const linesOf = (text = ''): string[] => (text === '' ? [] : text.replace(/\n$/, '').split('\n'));

/** A file line by line. A line that came with the last command has the accent colour, and a line that it took away is struck through. */
function drawText(text: string | undefined, before: string | undefined): Html[] {
  const [old, now] = [linesOf(before), linesOf(text)];
  const most = Math.min(old.length, now.length);
  let top = 0;
  while (top < most && old[top] === now[top]) top += 1;
  let end = 0;
  while (end < most - top && old.at(-1 - end) === now.at(-1 - end)) end += 1;
  const draw = (all: string[], look: string): Html[] => all.map((line) => html`<span class="d-line${look}">${line || '(empty)'}</span>`);
  return [...draw(now.slice(0, top), ''), ...draw(old.slice(top, old.length - end), ' d-line-gone'), ...draw(now.slice(top, now.length - end), ' d-line-now'), ...draw(now.slice(now.length - end), '')];
}

/** The files of a place, and what the last command did there. A word next to a file says how it is different from the next place. */
function drawPlaceOf(files: Files, before: Files, next: Files): Html {
  const all = [...new Set([files, before, next].flatMap((place) => Object.keys(place)))].sort();
  if (all.length === 0) return box({ label: 'no files', look: 'dashed' });
  const wordOf = (name: string): string => (files[name] === next[name] ? '' : !(name in files) ? 'deleted' : name in next ? 'changed' : 'new');
  return html`<dl class="v-files">${all.map((name) => html`<div><dt>${name}${wordOf(name) && html` <span class="v-word">${wordOf(name)}</span>`}</dt><dd>${drawText(files[name], before[name])}</dd></div>`)}</dl>`;
}

/** The files of a commit. They never change. */
const drawSaved = (files: Files): Html =>
  Object.keys(files).length === 0
    ? box({ label: 'no files', look: 'dashed' })
    : html`<dl class="v-files v-saved">${Object.keys(files).sort().map((name) => html`<div><dt>${name}</dt><dd>${drawText(files[name], files[name])}</dd></div>`)}</dl>`;

const SHOWN = 3;

function drawHistory(repo: Repo, before: Repo): Html {
  const newest = repo.commits.toReversed();
  const mine = headOf(repo).id;
  const isNow = namesOf(repo, mine) !== namesOf(before, mine); // a new commit, or another name on this one
  return parts(
    ...newest.slice(0, SHOWN).map(({ id, message, files }) =>
      box({ label: `${short(id)} ${message}`, note: namesOf(repo, id) || undefined, look: id !== mine ? 'quiet' : isNow ? 'now' : 'topic', inside: drawSaved(files) })),
    ...(newest.length > SHOWN ? [box({ label: `${newest.length - SHOWN} more`, look: 'dashed' })] : []),
  );
}

export default seeIt<State>({
  kind: 'Type it',
  title: 'One file, three places',
  start: { line: 'echo "tea 2.80" >> menu.txt', repo: START },
  draw: ({ line, repo, done }) => {
    const before = done?.before ?? repo;
    const look = line === '' ? 'quiet' : 'now'; // after a run, only the change has the accent colour
    return parts(
      part(
        'The window',
        lines(
          ...(done ? [{ text: `$ ${done.line}`, look: 'quiet' as const }, ...done.prints.map((text) => (done.isWrong ? { text, look: 'warn' as const } : text))] : []),
          ...(done && done.prints.length === 0 && !done.isWrong ? [{ text: '(no text, so it worked)', look: 'quiet' as const }] : []),
          { text: `$ ${line}`, look },
        ),
      ),
      tapBox({ label: 'Run', note: 'or press Enter', look, tap: ['run', 'line'] }),
      part('Place 1: your folder', drawPlaceOf(repo.folder, before.folder, repo.next)),
      part('Place 2: the next commit', drawPlaceOf(repo.next, before.next, headOf(repo).files)),
      part(`Place 3: the history, ${repo.commits.length} ${repo.commits.length === 1 ? 'commit' : 'commits'}`, drawHistory(repo, before)),
    );
  },
  words: ({ done }) => done?.why ?? 'Git knows the menu already, and it does not know the file .env. Run the first line, and look which of the three places changes.',
  taps: { run: enter },
  controls: [
    {
      ask: 'Your line',
      text: ({ line }) => line,
      type: (state, line) => ({ ...state, line }),
      enter,
      tries: ['echo "tea 2.80" >> menu.txt', 'git add menu.txt', 'echo "espresso 2.20" >> menu.txt', 'git commit -m "Add tea"', 'git status', 'git restore menu.txt', 'git add .'],
    },
  ],
});

// --- How it works: two people push ------------------------------------------------------------

type Sign = 'A' | 'B' | 'C' | 'D' | 'M';

/** Where each commit stands, and the commits before it. Your commit has a row of its own, so both works stand next to each other. */
const SPOTS: Record<Sign, { column: number; row: number; after: Sign[] }> = {
  A: { column: 1, row: 1, after: [] },
  B: { column: 2, row: 1, after: ['A'] },
  C: { column: 3, row: 2, after: ['B'] },
  D: { column: 3, row: 1, after: ['B'] },
  M: { column: 4, row: 1, after: ['D', 'C'] },
};

type Place = {
  name: string;
  /** The commits here. The last one is where "main" points to. */
  has: Sign[];
  /** What is new in this step. When it came from another place, "from" says from where. */
  now?: Sign[];
  from?: string;
  /** A commit that wants to come here, and does not get in. */
  refused?: Sign;
  prints?: string;
};

function drawPlace({ name, has, now = [], from, refused, prints }: Place): Html {
  const keyOf = (place: string, what: string): string => `${place.toLowerCase().replaceAll(' ', '-')}-${what}`;
  const all = refused ? [...has, refused] : has;
  const rows = name === 'Your colleague' ? 1 : 2;
  const lookOfSign = (sign: Sign) => (sign === refused ? 'dashed' : now.includes(sign) ? 'now' : 'topic');
  const at = (sign: Sign) => ({ x: `${(SPOTS[sign].column - 0.5) * 20}%`, y: `${(SPOTS[sign].row - 0.5) * (100 / rows)}%` });
  const links = all.flatMap((sign) => SPOTS[sign].after.map((before) => ({ sign, from: at(before), to: at(sign) })));
  const tip = SPOTS[has.at(-1)!];
  return box({
    label: name,
    inside: parts(
      html`<div class="v-graph v-rows-${rows}"><svg class="v-links" width="100%" height="100%" aria-hidden="true" focusable="false">${links.map((link) => html`<line class="v-${lookOfSign(link.sign)}" x1="${link.from.x}" y1="${link.from.y}" x2="${link.to.x}" y2="${link.to.y}"/>`)}</svg>${all.map((sign) =>
        html`<div class="v-at-${SPOTS[sign].column} v-row-${SPOTS[sign].row}">${box({ label: sign, look: lookOfSign(sign), key: keyOf(name, sign), from: from && now.includes(sign) ? keyOf(from, sign) : undefined })}</div>`)}<div class="v-at-${tip.column + 1} v-row-${tip.row}"><span class="v-main${now.length > 0 && ' v-main-now'}" data-key="${keyOf(name, 'main')}">main</span></div></div>`,
      ...(prints ? [lines({ text: prints, look: 'warn' })] : []),
    ),
  });
}

type Way = { line: string; goes: 'up' | 'down' };

/** The server stands in the middle. An arrow is only there when something moves, with the command that moves it. */
function drawPush(colleague: Omit<Place, 'name'>, server: Omit<Place, 'name'>, you: Omit<Place, 'name'>, above?: Way, below?: Way): Html {
  const way = (one?: Way): Html => (!one ? html`<div class="v-still"></div>` : one.goes === 'up' ? arrowBack(one.line, 'now') : arrow(one.line, 'now'));
  return column(drawPlace({ name: 'Your colleague', ...colleague }), way(above), drawPlace({ name: 'The server', ...server }), way(below), drawPlace({ name: 'You', ...you }));
}

const push = sequence({
  title: 'Two people push on the same day',
  steps: [
    {
      name: 'Both of you have the same history',
      drawing: drawPush({ has: ['A', 'B'] }, { has: ['A', 'B'] }, { has: ['A', 'B'] }, { line: 'git clone', goes: 'up' }, { line: 'git clone', goes: 'down' }),
      words: 'A and B are commits, and the name main points to the newest one. You got them with git clone, and from now on, nobody needs the server to work.',
    },
    {
      name: 'Each of you makes a commit',
      drawing: drawPush({ has: ['A', 'B', 'D'], now: ['D'] }, { has: ['A', 'B'] }, { has: ['A', 'B', 'C'], now: ['C'] }),
      words: 'Both new commits have B before them, so a line goes back to B. The server knows none of them yet.',
    },
    {
      name: 'Your colleague pushes first',
      drawing: drawPush({ has: ['A', 'B', 'D'] }, { has: ['A', 'B', 'D'], now: ['D'], from: 'Your colleague' }, { has: ['A', 'B', 'C'] }, { line: 'git push', goes: 'down' }),
      words: 'On the server, main stood at B, and a line goes from D back to B. So main can move on to D, and nothing is lost.',
    },
    {
      name: 'Git rejects your push',
      drawing: drawPush({ has: ['A', 'B', 'D'] }, { has: ['A', 'B', 'D'], refused: 'C' }, { has: ['A', 'B', 'C'], prints: '! [rejected] main -> main (fetch first)' }, undefined, { line: 'git push', goes: 'up' }),
      words: 'On the server, main is at D now, and no line goes from C back to D. If main moved to C, nobody would find D any more.',
    },
    {
      name: 'You pull, and Git puts both together',
      drawing: drawPush({ has: ['A', 'B', 'D'] }, { has: ['A', 'B', 'D'] }, { has: ['A', 'B', 'C', 'D', 'M'], now: ['D', 'M'], from: 'The server' }, undefined, { line: 'git pull', goes: 'down' }),
      words: 'You get D, and Git makes a new commit M that has both C and D before it. When both of you changed the same lines, it stops and asks you.',
    },
    {
      name: 'Now your push works',
      drawing: drawPush({ has: ['A', 'B', 'D'] }, { has: ['A', 'B', 'D', 'C', 'M'], now: ['C', 'M'], from: 'You' }, { has: ['A', 'B', 'C', 'D', 'M'] }, undefined, { line: 'git push', goes: 'up' }),
      words: 'A line goes from M back to D, where main stood. So main can move on to M, and nothing is lost.',
    },
  ],
});

// --- One level deeper: a chain of ids -------------------------------------------------------------

type Chain = { which: number; messages: string[] };

const MESSAGES = ['First menu', 'Add tea', 'Add espresso'];
const MENUS: Files[] = ['latte 3.50\n', 'latte 3.50\ntea 2.80\n', 'latte 3.50\ntea 2.80\nespresso 2.20\n'].map((menu) => ({ 'menu.txt': menu }));

const chainOf = (messages: string[]): Commit[] => messages.reduce<Commit[]>((made, message, index) => [...made, makeCommit(MENUS[index]!, message, made)], []);
const REAL = chainOf(MESSAGES);

/** The lines of a commit that matter here. The lines with the name and the time are left out. */
const mainLines = (commit: Commit): string[] => textOf(commit).trimEnd().split('\n').filter((line) => line !== '' && !/^(?:author|committer) /.test(line)).map((line) => line.replace(/^(tree|parent) (\w{7})\w+$/, '$1 $2...'));

const chain = seeIt<Chain>({
  kind: 'Type it',
  title: 'Change one sign in an old message',
  start: { which: 0, messages: MESSAGES },
  draw: ({ messages }) =>
    parts(
      ...chainOf(messages).map((commit, index) => {
        const real = REAL[index]!;
        const isNew = commit.id !== real.id;
        const before = mainLines(real);
        return part(
          `Commit ${index + 1}`,
          lines(
            ...(isNew ? [{ text: `id     ${short(real.id)}...`, look: 'gone' as const }] : []),
            { text: `id     ${short(commit.id)}...`, look: isNew ? 'now' : 'topic' },
            ...mainLines(commit).map((line, at) => (line === before[at] ? line : { text: line, look: 'now' as const })),
          ),
        );
      }),
    ),
  words: ({ which, messages }) => {
    const count = chainOf(messages).filter(({ id }, index) => id !== REAL[index]!.id).length;
    if (count === 0) return `Three real commits. Add a full stop to the message of commit ${which + 1}, and guess first: how many of the three ids change?`;
    if (count === 3) return 'All three ids are new, and no menu changed. Each commit has the id of the one before in its text, so a change goes through to the end.';
    return `${count === 1 ? 'Only one id is' : 'Two ids are'} new. The commits before it do not know what comes after them, so they stay the same.`;
  },
  controls: [
    {
      ask: 'The message',
      text: ({ which, messages }) => messages[which]!,
      type: (state, message) => ({ ...state, messages: state.messages.map((old, index) => (index === state.which ? message : old)) }),
      tries: ['First menu.', 'first menu', 'First menu'],
    },
    {
      ask: 'Whose message do you change?',
      choose: MESSAGES.map((_, index) => ({ label: `Commit ${index + 1}`, tap: () => ({ which: index, messages: MESSAGES }), on: ({ which }) => which === index })),
    },
  ],
});

export const drawings = { push, chain };
