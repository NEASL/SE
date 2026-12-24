// Privacy check. It stops private things before they reach the public repo.
//
// What it reads:
//   - every file and every file name, also files that are not committed yet
//   - every old version of every file in the git history
//   - the text, the author and the email of every commit
//   - the names of all branches and tags
//
// It says where something is, and never what it is. So the output is safe to share.
//
// How to run it:
//   npm run check -- privacy                        everything
//   npm run check -- privacy --strict               also fail when there is no list of private words
//   node scripts/check-privacy.ts --message <file>  one commit message (git does this for you)

import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';

type Finding = { what: string; where: string };

const GIT_LIMIT = 1024 ** 3; // git may print a lot of text, so allow up to 1 GB

/** A computer can write a letter like "é" in two ways. This gives both the same form. */
const oneForm = (text: string): string => text.normalize('NFC');

// --- The private words -------------------------------------------------------

/**
 * Private words come from a file on this computer, or from a secret in the cloud.
 * There is one word on each line. In the cloud, commas between the words work too.
 */
function readPrivateWords(): string[] {
  const fromFile = existsSync('private-words.txt') ? readFileSync('private-words.txt', 'utf8').split('\n') : [];
  const fromSecret = (process.env.PRIVATE_WORDS ?? '').split(/[\n,]/);
  return [...fromFile, ...fromSecret]
    .map((line) => oneForm(line.trim().replace(/^["']+|["']+$/g, '')))
    .filter((line) => line.length > 1 && !line.startsWith('#') && /[\p{L}\p{N}]/u.test(line));
}

/**
 * Makes a pattern for one private word.
 * "Blue Harbor" also finds "blue-harbor", "blue_harbor" and "BlueHarbor".
 * A short word (under 5 letters) counts only as a whole word, or it would match everywhere.
 */
function wordPattern(word: string): string {
  const parts = word.split(/[\s._-]+/).map((part) => part.replace(/[\\^$.*+?()[\]{}|/]/g, '\\$&'));
  const pattern = parts.join('[\\s._-]*');
  return word.length < 5 ? `(?<![\\p{L}\\p{N}])${pattern}(?![\\p{L}\\p{N}])` : pattern;
}

const privateWords = readPrivateWords();
const privatePattern = privateWords.length
  ? new RegExp(privateWords.map(wordPattern).join('|'), 'giu')
  : null;

// --- What we look for --------------------------------------------------------

const EMAIL = /[A-Z0-9._%+-]+@(?:[A-Z0-9-]+\.)+[A-Z]{2,}/gi;

/** These addresses belong to GitHub itself. They say nothing about a person. */
const isSafeEmail = (email: string) =>
  /@users\.noreply\.github\.com$/i.test(email) ||
  ['noreply@github.com', 'support@github.com', 'git@github.com'].includes(email.toLowerCase());

const COMPUTER_PATHS: RegExp[] = [
  /\/Users\/(?!you\b)[A-Za-z0-9._-]+/,
  /\/home\/(?!you\b|node\b)[A-Za-z0-9._-]+/,
  /[A-Z]:\\+Users\\+(?!you\b)[A-Za-z0-9._-]+/i,
  /\/var\/folders\/[a-z0-9]/,
];

const KEYS: RegExp[] = [
  /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
  /\bgh[pousr]_[A-Za-z0-9]{30,}/, // GitHub
  /\bgithub_pat_[A-Za-z0-9_]{30,}/,
  /\bglpat-[A-Za-z0-9_-]{20,}/, // GitLab
  /\bnpm_[A-Za-z0-9]{30,}/,
  /\bsk-[A-Za-z0-9_-]{20,}/, // AI services
  /\bAKIA[0-9A-Z]{16}\b/, // AWS
  /\bAIza[0-9A-Za-z_-]{30,}/, // Google
  /\bxox[abprs]-[A-Za-z0-9-]{10,}/, // Slack
  /\bdckr_pat_[A-Za-z0-9_-]{20,}/, // Docker Hub
  /\beyJ[A-Za-z0-9_-]{15,}\.eyJ[A-Za-z0-9_-]{15,}\./, // login token (JWT)
];

/** How an agent writes a commit message: without these things. */
const NOT_IN_COMMITS: [RegExp, string][] = [
  [/^\s*co-authored-by:/im, 'a "Co-Authored-By" line'],
  [/https?:|\bwww\.|\b[a-z0-9-]+\.(?:ai|app|com|dev|io|net|org)\b/i, 'a link'],
  [/\bgenerated (?:with|by)\b|^\s*claude-session:/im, 'a line about AI'],
];

/** Hides in our own output what we found. A file name, for example, can hold a private word. */
const mask = (text: string): string =>
  [privatePattern, EMAIL, ...KEYS, ...COMPUTER_PATHS].reduce((result, pattern) => (pattern ? result.replace(new RegExp(pattern, 'giu'), '•••') : result), oneForm(text));

/** Checks one line of text. Returns what is wrong with it. */
function problemsInLine(text: string): string[] {
  const line = oneForm(text);
  const found: string[] = [];
  if ((line.match(EMAIL) ?? []).some((email) => !isSafeEmail(email))) found.push('email address');
  if (KEYS.some((pattern) => pattern.test(line))) found.push('key or token');
  if (COMPUTER_PATHS.some((pattern) => pattern.test(line))) found.push('path on a computer');
  if (privatePattern && line.search(privatePattern) >= 0) found.push('private word');
  return found;
}

const findings: Finding[] = [];

function checkText(text: string, where: string): void {
  text.split('\n').forEach((line, index) => {
    for (const what of problemsInLine(line)) findings.push({ what, where: `${where}, line ${index + 1}` });
  });
}

function checkName(name: string, kind: string): void {
  for (const what of problemsInLine(name)) findings.push({ what, where: `the ${kind} "${name}"` });
}

/** In pictures and fonts we look only for private words and computer paths. */
function checkBinary(data: Buffer, where: string): void {
  const text = data.toString('latin1');
  if (privatePattern && text.search(privatePattern) >= 0) findings.push({ what: 'private word', where });
  if (COMPUTER_PATHS.some((pattern) => pattern.test(text))) findings.push({ what: 'path on a computer', where });
}

function checkContent(data: Buffer, where: string): void {
  const isBinary = data.subarray(0, 8000).includes(0);
  if (isBinary) checkBinary(data, where);
  else checkText(data.toString('utf8'), where);
}

// --- Reading git -------------------------------------------------------------

const git = (args: string[], input?: string): Buffer =>
  execFileSync('git', args, { input, maxBuffer: GIT_LIMIT, stdio: ['pipe', 'pipe', 'ignore'] });

const gitLines = (args: string[], split = '\n'): string[] =>
  git(args).toString('utf8').split(split).filter(Boolean);

function checkFilesOnDisk(): number {
  const files = gitLines(['ls-files', '-z', '--cached', '--others', '--exclude-standard'], '\0');
  for (const file of new Set(files)) {
    checkName(file, 'file name');
    if (existsSync(file) && statSync(file).isFile()) checkContent(readFileSync(file), file);
  }
  return files.length;
}

/** Reads every version of every file that git knows, also deleted ones. */
function checkHistory(): number {
  // Two files with the same content are one version for git. So the names need their own look.
  const allNames = gitLines(['log', '--all', '-m', '--no-renames', '--name-only', '-z', '--format='], '\0');
  for (const name of new Set(allNames)) checkName(name.trim(), 'file name in the history');

  const names = new Map<string, string>(); // id of a version -> file name
  for (const line of gitLines(['rev-list', '--objects', '--all'])) {
    const space = line.indexOf(' ');
    if (space > 0) names.set(line.slice(0, space), line.slice(space + 1));
  }
  for (const line of gitLines(['ls-files', '-s'])) {
    const [info, name] = line.split('\t');
    names.set(info!.split(' ')[1]!, name!);
  }
  if (names.size === 0) return 0;

  const all = git(['cat-file', '--batch'], [...names.keys()].join('\n') + '\n');
  let at = 0;
  let count = 0;
  while (at < all.length) {
    const endOfLine = all.indexOf(10, at);
    const [id, type, size] = all.subarray(at, endOfLine).toString('utf8').split(' ');
    const start = endOfLine + 1;
    const end = start + Number(size);
    if (type === 'blob') {
      checkContent(all.subarray(start, end), `${names.get(id!) ?? 'a file'} (version ${id!.slice(0, 7)} in the history)`);
      count += 1;
    }
    at = end + 1;
  }
  return count;
}

/**
 * The owner also commits on the website of GitHub. Nothing can warn them there before the commit, and nobody can change it later.
 * So a harmless word like "asp.net" must not keep this check red forever: in such a commit, only private things count.
 */
const WEBSITE = 'noreply@github.com';

function checkMessage(message: string, where: string, committerEmail = ''): void {
  checkText(message, where);
  if (committerEmail.toLowerCase() === WEBSITE) return;
  for (const [pattern, what] of NOT_IN_COMMITS) {
    if (pattern.test(message)) findings.push({ what, where });
  }
}

function checkCommits(): number {
  const commits = gitLines(['log', '--all', '--format=%H%x00%an%x00%ae%x00%cn%x00%ce%x00%B%x01'], '\x01')
    .map((entry) => entry.trim())
    .filter(Boolean);
  for (const entry of commits) {
    const [id = '', author = '', authorEmail = '', committer = '', committerEmail = '', message = ''] = entry.split('\0');
    const where = `commit ${id.slice(0, 7)}`;
    if (!isSafeEmail(authorEmail)) findings.push({ what: 'email that is not a noreply address', where: `the author of ${where}` });
    if (!isSafeEmail(committerEmail)) findings.push({ what: 'email that is not a noreply address', where: `the committer of ${where}` });
    checkText(`${author}\n${committer}`, `the names in ${where}`);
    checkMessage(message, `the text of ${where}`, committerEmail);
  }
  return commits.length;
}

function checkBranchesAndTags(): number {
  const names = gitLines(['for-each-ref', '--format=%(refname:short)', 'refs/heads', 'refs/remotes', 'refs/tags']);
  names.push(git(['branch', '--show-current']).toString('utf8').trim());
  for (const name of names) if (name) checkName(name, 'branch or tag name');
  return names.length;
}

// --- Run ---------------------------------------------------------------------

const args = process.argv.slice(2);
const strict = args.includes('--strict');
const messageFile = args.includes('--message') ? args[args.indexOf('--message') + 1] : undefined;

let summary: string;
if (messageFile) {
  // Git adds help lines that start with "#". They never become part of the commit.
  const message = readFileSync(messageFile, 'utf8').split('\n').filter((line) => !line.startsWith('#')).join('\n');
  checkMessage(message, 'the commit message');
  summary = 'the commit message';
} else {
  const files = checkFilesOnDisk();
  const versions = checkHistory();
  const commits = checkCommits();
  checkBranchesAndTags();
  summary = `${files} files, ${versions} versions in the history and ${commits} commits`;
}

const unique = [...new Set(findings.map(({ what, where }) => mask(`  ${what} found in ${where}`)))];

if (unique.length > 0) {
  console.error('Privacy check: STOP. Nothing may be committed or pushed.\n');
  console.error(unique.join('\n'));
  console.error('\nTake it out of the file. Is it already in the history? Then ask the owner first.');
  process.exit(1);
}

if (privateWords.length === 0) {
  const text = 'There is no list of private words. The owner adds it, see "The private words" in automations/README.md. Never invent words to get past this check.';
  if (strict) {
    console.error(`Privacy check: STOP. ${text}`);
    process.exit(1);
  }
  console.warn(`Privacy check: note. ${text}`);
}

console.log(`Privacy check: nothing private found in ${summary}.`);
