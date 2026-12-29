// What is there to do now? Every automation asks this first:  npm run todo -- lesson
//
//   lesson        the teacher: new wishes, and the next lessons
//   visual        the designer: the drawings of new lessons, and the map
//   maintenance   the caretaker: everything that gets old or breaks
//
// The answer costs almost nothing: a few lines, the most important first. When there is no work, it says so,
// and the run stops. So an automation never works only to look busy.
//
// It remembers nothing. It reads the content, the shared report (docs/NOTICED.md) and the log (docs/LOG.md, and its older lines in Git).

import { execFile } from 'node:child_process';
import { globSync, readFileSync } from 'node:fs';
import { promisify } from 'node:util';
import { CONNECTIONS, KINDS, LEVELS, PARTS, STATES, TRACKS } from '../site/names.ts';
import type { Topic } from '../site/types.ts';
import { checkLinks } from './check-links.ts';
import { checkInbox, Problems, readAreas, readConfig, readInbox, readTopics, readWishes } from './content.ts';

const MONTH = 30;

const TODAY = new Date(process.env.TODAY ?? Date.now()); // TODAY=2027-01-31 shows what comes later
const daysSince = (day: string): number => Math.floor((TODAY.getTime() - new Date(day).getTime()) / 86_400_000);

const problems = new Problems();
const config = readConfig(problems);
const areas = readAreas(problems);
const topics = readTopics(areas, problems);
const wishes = readWishes(readInbox(), topics);
problems.stopIfAny();
const ready = topics.filter((topic) => topic.status === 'ready');

/** Runs a program and returns what it prints, also when it ends with an error. */
const run = (program: string, args: string[]): Promise<string> =>
  promisify(execFile)(program, args, { maxBuffer: 1024 ** 3 }).then(({ stdout }) => stdout, (error) => error.stdout ?? '');

// --- The shared report and the log -------------------------------------------

/** The open lines for one role. They look like this: "- [visual] docker: what is wrong, and why it matters" */
const noticedFor = (role: string): string[] =>
  readFileSync('docs/NOTICED.md', 'utf8').split('\n').filter((line) => line.startsWith(`- [${role}] `)).map((line) => line.slice(`- [${role}] `.length));

/** The owner answers a question behind the arrow at the end of its line. */
const isAnswered = (line: string): boolean => /→\s*\S/.test(line);

/**
 * One line for each finished thing: "- 2026-12-24, lesson: what changed".
 * The file has only the newest lines. So we also ask Git for every line that somebody ever added, with a "+" in front.
 */
const everyLine = readFileSync('docs/LOG.md', 'utf8') + (await run('git', ['log', '--format=', '--patch', '--', 'docs/LOG.md']));
const log = [...everyLine.matchAll(/^\+?- (\d{4}-\d{2}-\d{2}), ([\w ]+): (.+)$/gm)].map(([, day, role, text]) => ({ day: day!, role: role!, text: text! }));

/** Some work comes back after some days. The log says when it happened last. */
const isDue = (work: string, days: number, role?: string): boolean =>
  days > 0 && !log.some((entry) => (!role || entry.role === role) && entry.text.includes(work) && daysSince(entry.day) < days);

/** One older lesson to look at again. Every lesson gets its turn. */
function freshLook(role: string): string[] {
  const days = config.fresh_look_days;
  const older = ready.filter((topic) => daysSince(topic.added!) >= days);
  if (older.length === 0 || !isDue('Fresh look', days, role)) return [];
  const lesson = older[Math.floor(TODAY.getTime() / 86_400_000 / days) % older.length]!;
  return [`Fresh look at "${lesson.id}". Is one thing clearly better in another way? Then change it. If not, change nothing. Write "Fresh look at ${lesson.id}" in the log, in both cases.`];
}

// --- GitHub ------------------------------------------------------------------

/**
 * Only a green check brings the new version online. So every other end is a reason to look, also "cancelled": GitHub says this when the time ran out.
 * It says the same about a waiting check when a newer push takes its place. So "cancelled" counts only for the newest push.
 * Without an answer from GitHub, the list goes on.
 */
async function redOnGitHub(): Promise<string[]> {
  const [, repo] = /([\w.-]+\/[\w.-]+?)(?:\.git)?\s*$/.exec(await run('git', ['remote', 'get-url', 'origin'])) ?? [];
  const answer = await run('gh', ['api', `repos/${repo}/actions/runs?branch=main&per_page=20`]);
  try {
    const checks: { id: number; status: string; conclusion: string | null }[] = JSON.parse(answer).workflow_runs; // the newest first
    const last = checks.find(({ status, conclusion }, index) => status === 'completed' && (conclusion !== 'cancelled' || index === 0));
    if (!last || last.conclusion === 'success') return [];
    const end = last.conclusion === 'cancelled' ? 'stopped before its end, often because the time ran out' : 'is red';
    return [`FIRST OF ALL: the last check on GitHub ${end}. So the site is not up to date. To see the reason there: gh api repos/${repo}/actions/runs/${last.id}/jobs. Then run "npm run check" here. Is nothing wrong? Then your next push starts a new check.`];
  } catch {
    return [];
  }
}

// --- The teacher -------------------------------------------------------------

function lesson(): string[] {
  const repairs = new Problems();
  checkInbox(readInbox(), topics, repairs);
  return [
    ...repairs.list.map((repair) => `Repair the inbox. ${repair}`),
    ...wishes.filter((wish) => wish.ids.length === 0).map((wish) => `New wish in the inbox, line ${wish.line}: ${wish.words}`),
    ...goneWishes(),
    ...ready.filter((topic) => topic.hint).map((topic) => `The lesson "${topic.id}" is online, but it still has a "hint" in content/topics.yml. Does the lesson show this already? If not, add it. Then take the hint out: ${topic.hint}`),
    ...nextLessons(),
    ...noticedFor('lesson').map((line) => `From the report: ${line}`),
  ];
}

/** Topics on the path without a wish. The owner deleted the line, and maybe that was an accident. */
function goneWishes(): string[] {
  const wanted = new Set(wishes.flatMap((wish) => wish.ids));
  const gone = topics.filter((topic) => topic.status === 'coming' && topic.origin === 'inbox' && !wanted.has(topic.id));
  if (gone.length > wishes.length) return [`${gone.length} wishes are gone from the inbox at once, more than there are left. That looks like an accident. Take no topic off the path, and ask the owner.`];
  return gone.map((topic) => `The wish for "${topic.id}" is gone from the inbox. Does no new wish mean the same? Then take the topic off the path.`);
}

/** The wishes that begin with "first:", and the lessons that must come before them. */
function wantedFirst(): Set<string> {
  const ids = new Set(wishes.filter((wish) => wish.isFirst).flatMap((wish) => wish.ids));
  // The list grows during this walk, so it also finds what a need needs. It ends at a lesson that is online.
  for (const id of ids) topics.find((topic) => topic.id === id && topic.status === 'coming')?.needs.forEach((need) => ids.add(need));
  return ids;
}

/**
 * The lessons for this run. What a lesson needs is ready, and the order of the path decides, with Now before Later.
 * But every second lesson comes from the focus of the owner, also when it is Later. A wish with "first:" comes before all others.
 * The second lesson is chosen as if the first one were online already.
 */
function nextLessons(): string[] {
  const first = wantedFirst();
  const done = new Set(ready.map((topic) => topic.id));
  const lines: string[] = [];
  while (lines.length < config.lessons_per_run) {
    const open = topics.filter((topic) => !done.has(topic.id) && topic.needs.every((id) => done.has(id)));
    const wanted = open.find((topic) => first.has(topic.id));
    const inFocus = done.size % 2 === 1 ? open.find((topic) => config.focus.includes(topic.area)) : undefined;
    const next = wanted ?? inFocus ?? open.find((topic) => topic.track === 'now') ?? open[0];
    if (!next) break;
    lines.push(`${lines.length === 0 ? 'Write the lesson' : 'Then write the lesson'} ${describe(next)}`);
    done.add(next.id);
  }
  return lines;
}

/** Everything that the teacher needs to begin a lesson. */
function describe(topic: Topic): string {
  const together = [...topic.related.map((link) => link.to), ...topics.filter((other) => other.related.some((link) => link.to === topic.id)).map((other) => other.id)];
  const after = topics.filter((other) => other.needs.includes(topic.id)).map((other) => other.id);
  const list = (ids: string[]) => ids.join(', ') || 'nothing';
  return `"${topic.title}": npm run new -- ${topic.area} ${topic.id}
     ${KINDS.level} ${topic.level}. ${CONNECTIONS['learn-first']}: ${list(topic.needs)}. ${CONNECTIONS['works-together-with']}: ${list(together)}. ${CONNECTIONS['comes-after']}: ${list(after)}.${topic.hint ? `\n     Hint: ${topic.hint}` : ''}`;
}

// --- The designer ------------------------------------------------------------

/** The designer looks at every new lesson once. One more in each run than the teacher writes, so the list never gets longer. */
function visual(): string[] {
  const work = [
    ...noticedFor('visual').map((line) => `From the report: ${line}`),
    ...ready.filter((topic) => !topic.viewed).map((topic) => `The lesson "${topic.id}" is new. Look at its drawings, and at its place on the map, with fresh eyes. Then write the day at "viewed" in content/topics.yml.`),
  ];
  return work.length > 0 ? work.slice(0, config.lessons_per_run + 1) : freshLook('visual');
}

// --- The caretaker -----------------------------------------------------------

async function maintenance(): Promise<string[]> {
  const [links, audit, updates] = await Promise.all([checkLinks(), run('npm', ['audit', '--json']), isDue('Packages', MONTH) ? findUpdates() : []]);
  const danger = JSON.parse(audit || '{}').metadata?.vulnerabilities?.total ?? 0;
  const old = ready.filter((topic) => daysSince(`${topic.checked}-01`) > 6 * MONTH);
  const work = [
    ...(danger > 0 ? [`npm audit names ${danger} security problems in the packages. Update them now.`] : []),
    ...links.gone.map((line) => `Dead link: ${line}`),
    ...noticedFor('owner').filter(isAnswered).map((line) => `The owner answered. Do it, and take the line out of the report: ${line}`),
    ...oldNames(),
    ...noticedFor('maintenance').map((line) => `From the report: ${line}`),
    ...old.map((topic) => `Read the sources of "${topic.id}" again. The last time was ${topic.checked}.`),
    ...(updates.length > 0 ? [`Packages. There are newer versions: ${updates.join(', ')}. Write "Packages" in the log.`] : []),
    ...(isDue('Path check', MONTH) ? ['Path check. Is the path still the shortest way to design a system and to decide well? See automations/maintenance.md. Write "Path check" in the log.'] : []),
  ];
  return work.length > 0 ? work : freshLook('maintenance');
}

/**
 * The site takes every name from site/names.ts and site.config.yml. But the docs are plain text.
 * So when the owner renames something, the caretaker writes the new name into these files too.
 */
function oldNames(): string[] {
  const names: Record<string, string[]> = {
    'README.md': [`# ${config.name}\n`, `${config.base})`],
    'docs/LESSONS.md': [...PARTS.map(({ title }, index) => `| ${index + 1}. ${title} |`), ...Object.entries(LEVELS).map(([level, name]) => `| ${level}. ${name} |`)],
    'docs/DESIGN.md': Object.values({ ...TRACKS, ...STATES }).map((name) => `| ${name} |`),
  };
  return Object.entries(names).flatMap(([file, words]) => {
    const text = readFileSync(file, 'utf8');
    const missing = words.filter((word) => !text.includes(word)).map((word) => word.trim());
    return missing.length > 0 ? [`A new name. ${file} still has an old one. Write there: ${missing.join(' and ')}`] : [];
  });
}

/** Newer versions of the npm packages, and of the steps that GitHub runs. */
async function findUpdates(): Promise<string[]> {
  const node = process.versions.node.split('.')[0];
  const outdated = JSON.parse((await run('npm', ['outdated', '--json'])) || '{}') as Record<string, { current: string; latest: string }>;
  const packages = Object.entries(outdated)
    .filter(([name, { latest }]) => name !== '@types/node' || latest.startsWith(`${node}.`)) // the types follow the version of Node.js
    .map(([name, { current, latest }]) => `${name} ${current} to ${latest}`);

  const steps = [...globSync('.github/workflows/*.yml').map((file) => readFileSync(file, 'utf8')).join('\n').matchAll(/uses: ([\w-]+\/[\w-]+)@\w+ # v([\d.]+)/g)];
  const newer = await Promise.all(steps.map(async ([, name, version]) => {
    const tags = [...(await run('git', ['ls-remote', '--tags', `https://github.com/${name}`])).matchAll(/^(\w{40})\s+refs\/tags\/v(\d+\.\d+\.\d+)(\^\{\})?$/gm)];
    const latest = tags.sort((a, b) => a[2]!.localeCompare(b[2]!, 'en', { numeric: true }) || (a[3] ? 1 : -1)).at(-1);
    return latest && latest[2] !== version ? [`${name} v${version} to v${latest[2]} (${latest[1]})`] : [];
  }));
  return [...packages, ...new Set(newer.flat())];
}

// --- The answer --------------------------------------------------------------

const roles: Record<string, () => string[] | Promise<string[]>> = { lesson, visual, maintenance };
const role = process.argv[2] ?? '';
if (!roles[role]) {
  console.error(`Say who asks: npm run todo -- ${Object.keys(roles).join(' | ')}`);
  process.exit(1);
}

const [red, work] = await Promise.all([redOnGitHub(), roles[role]()]);
const all = [...red, ...work];
if (all.length === 0) {
  console.log('Nothing to do. Stop here: read nothing more, change nothing, write nothing.');
} else {
  console.log(all.map((line, index) => `${index + 1}. ${line}`).join('\n'));
  const waiting = noticedFor('owner').filter((line) => !isAnswered(line));
  if (waiting.length > 0) console.log(`\nThese lines wait for the owner. Name them in your summary:\n${waiting.map((line) => `   ${line}`).join('\n')}`);
}
