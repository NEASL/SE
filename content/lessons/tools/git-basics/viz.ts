// The drawings of the lesson about Git.
//
// The idea of "See it": every file is in three places: the folder, the next commit, and the history. A command moves it
// from one place to another. The reader types real commands into a very small Git, and sees which place changes.
// The accent colour is only on what the last line changed, and what it took away is struck through once.
// The surprise: a commit takes what "git add" put there, and not what the editor shows.
//
// The idea of "chain" in "One level deeper": the id of a commit is calculated from its text, and the id of the commit before
// is a part of this text. The reader changes one sign in an old message, and counts the new ids.
//
// The small Git is in git.ts. It gives the same answers and the same ids as the real one.

import { html, type Html } from '../../../../site/html.ts';
import { arrow, arrowBack, box, column, group, lines, part, parts, seeIt, sequence, tapBox } from '../../../../site/viz/kit.ts';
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
const SIGNS: Record<Sign, string> = { A: 'version 1', B: 'the log', C: 'yours', D: 'theirs', M: 'both together' };

type Place = { name: string; note: string; has: Sign[]; now?: Sign[]; from?: string; text?: string };

function drawPlace({ name, note, has, now = [], from, text }: Place): Html {
  const key = name.toLowerCase().replaceAll(' ', '-');
  return box({
    label: name,
    note,
    inside: parts(
      group(...has.map((sign) => box({ label: sign, note: SIGNS[sign], look: now.includes(sign) ? 'now' : 'topic', key: `${key}-${sign}`, from: from && now.includes(sign) ? `${from}-${sign}` : undefined }))),
      ...(text ? [lines({ text, look: 'warn' })] : []),
    ),
  });
}

const drawPush = (colleague: Partial<Place>, server: Partial<Place>, you: Partial<Place>): Html =>
  column(
    drawPlace({ name: 'Your colleague', note: 'the whole history', has: ['A', 'B', 'D'], ...colleague }),
    arrow('', server.from === 'your-colleague' ? 'now' : 'quiet'),
    drawPlace({ name: 'The server', note: 'the whole history', has: ['A', 'B', 'D'], ...server }),
    you.from ? arrow('', 'now') : arrowBack('', server.from === 'you' || server.text ? 'now' : 'quiet'), // a push goes up, and a pull comes down
    drawPlace({ name: 'You', note: 'the whole history', has: ['A', 'B', 'C'], ...you }),
  );

const push = sequence({
  title: 'Two people push on the same day',
  steps: [
    {
      name: 'Both of you have the same history',
      drawing: drawPush({ has: ['A', 'B'] }, { has: ['A', 'B'] }, { has: ['A', 'B'] }),
      words: 'You got it with git clone. From now on, nobody needs the server to work.',
    },
    {
      name: 'Each of you makes a commit',
      drawing: drawPush({ now: ['D'] }, { has: ['A', 'B'] }, { now: ['C'] }),
      words: 'Both new commits have B before them. The server does not know any of the two.',
    },
    {
      name: 'Your colleague pushes first',
      drawing: drawPush({}, { now: ['D'], from: 'your-colleague' }, {}),
      words: 'The server looks at D: the commit before it is B, and this is where main stands. So main moves on to D.',
    },
    {
      name: 'Git rejects your push',
      drawing: drawPush({}, { text: '! [rejected] main -> main (fetch first)' }, { now: ['C'] }),
      words: 'The commit before C is B, and main is at D already. If main moved to C, nobody would find D any more.',
    },
    {
      name: 'You pull, and Git puts both together',
      drawing: drawPush({}, {}, { has: ['A', 'B', 'C', 'D', 'M'], now: ['D', 'M'], from: 'the-server' }),
      words: 'You get D, and Git makes a new commit M that has both C and D before it. When both of you changed the same lines, it stops and asks you.',
    },
    {
      name: 'Now your push works',
      drawing: drawPush({}, { has: ['A', 'B', 'C', 'D', 'M'], now: ['C', 'M'], from: 'you' }, { has: ['A', 'B', 'C', 'D', 'M'] }),
      words: 'From M, the server finds the way back to D. So nothing is lost, and main moves on to M.',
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
