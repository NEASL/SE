// Text check. It reads the texts of the site and the docs, and finds what the writing rules forbid:
//   - a sentence with more than 25 words
//   - a long dash or an emoji
//   - a word like `just` or `easy`, or a word of hype
//   - a log with too many lines, because the next agent needs only the newest ones
//
// Words in `code marks` and in code blocks do not count.
// A drawing can make its own sentences. So this check plays with every drawing, and reads what it says.
// Nobody checks content/inbox.md: these are the words of the owner.

import { globSync, readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import type { Drawing, SeeIt, Sequence } from '../site/viz/kit.ts';
import { Problems } from './content.ts';
import { wordsOf } from './play.ts';

const MOST_WORDS = 25;
const MOST_LOG_LINES = 30;
const FORBIDDEN = /\b(?:just|simply|obviously|easy|easily|of course|seamless(?:ly)?|leverages?|effortless(?:ly)?|awesome|amazing|cutting-edge|game.changer)\b/i;
const LONG_DASH = /[\u2013\u2014]/;
const EMOJI = /\p{Extended_Pictographic}/u;

const problems = new Problems();
let count = 0;

/** Takes away the signs of Markdown, so only the words are left. */
const onlyWords = (text: string): string =>
  text
    .replace(/`[^`]*`/g, 'code')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/<[^>]*>/g, ' ')
    .replace(/https?:\/\/\S+/g, 'link')
    .replace(/[*_#>]/g, ' ');

function checkText(file: string, line: number | undefined, text: string): void {
  const words = onlyWords(text);
  const forbidden = FORBIDDEN.exec(words);
  if (forbidden) problems.add(file, line, `take out the word "${forbidden[0]}". See "How to write" in AGENTS.md.`);
  if (LONG_DASH.test(words)) problems.add(file, line, 'there is a long dash. Use a comma, or make two sentences.');
  if (EMOJI.test(words)) problems.add(file, line, 'there is an emoji.');

  for (const sentence of words.split(/(?<=[.!?:]["')]*)\s+|\|/)) {
    const length = sentence.split(/\s+/).filter((word) => /[\p{L}\p{N}]/u.test(word)).length;
    if (length > 0) count += 1;
    if (length > MOST_WORDS) problems.add(file, line, `this sentence has ${length} words. At most ${MOST_WORDS}: "${sentence.trim().slice(0, 60)}..."`);
  }
}

/** Markdown: a paragraph can go over more than one line, so the lines that belong together are read together. */
function checkMarkdown(file: string): void {
  let isCode = false;
  let start = 1;
  let block: string[] = [];
  const finish = () => {
    if (block.length > 0) checkText(file, start, block.join(' '));
    block = [];
  };
  readFileSync(file, 'utf8').split('\n').forEach((line, index) => {
    const isFence = /^\s*```/.test(line);
    if (isFence) isCode = !isCode;
    const startsNew = /^\s*(?:[-*] |\d+\. |#|\||>|:::|<)/.test(line);
    if (isFence || isCode || line.trim() === '' || startsNew) finish();
    if (isFence || isCode || line.trim() === '') return;
    if (block.length === 0) start = index + 1;
    block.push(line.replace(/^\s*(?:[-*]|\d+\.) (?:\[[ x]\] )?/, ''));
  });
  finish();
}

/** YAML: the comments and the values. */
const checkYaml = (file: string): void =>
  readFileSync(file, 'utf8').split('\n').forEach((line, index) => checkText(file, index + 1, line.replace(/^[\s#-]*(?:[\w-]+:\s)?/, '')));

/** Code: only the texts between quotes. They come on the screen. */
const checkCode = (file: string): void =>
  readFileSync(file, 'utf8').split('\n').forEach((line, index) => {
    if (/^\s*(?:\/\/|\/?\*)/.test(line)) return;
    for (const [, , text] of line.matchAll(/(["'`])((?:(?!\1)[^\\]|\\.)*)\1/g)) if (/\s\w+\s/.test(text!)) checkText(file, index + 1, text!);
  });

/** The sentences under the drawings of a lesson. Many of them have a number or a name inside that changes. */
async function checkDrawings(file: string): Promise<void> {
  const { default: seeIt, drawings = {} } = (await import(pathToFileURL(file).href)) as { default: SeeIt<any> | Sequence; drawings?: Record<string, Drawing> };
  for (const drawing of [seeIt, ...Object.values(drawings)]) if (typeof drawing !== 'function') for (const text of wordsOf(drawing)) checkText(file, undefined, text);
}

const filesOf = (...patterns: string[]) => globSync(patterns).filter((file) => !/node_modules|private|PROMPT_|content\/inbox\.md/.test(file)).sort();

const files = {
  markdown: filesOf('*.md', 'content/**/*.md', 'docs/**/*.md', 'automations/*.md', 'tests/*.md'),
  yaml: filesOf('*.yml', 'content/*.yml', 'design/*.yml'),
  code: filesOf('content/**/*.ts', 'site/{pages,scripts,viz}/*.ts'),
};
files.markdown.forEach(checkMarkdown);
files.yaml.forEach(checkYaml);
files.code.forEach(checkCode);
for (const file of filesOf('content/lessons/**/viz.ts')) await checkDrawings(file);

const logLines = readFileSync('docs/LOG.md', 'utf8').match(/^- /gm)?.length ?? 0;
if (logLines > MOST_LOG_LINES) problems.add('docs/LOG.md', undefined, `the log has ${logLines} lines. Take out the older half. Git keeps them, and "npm run todo" finds them there.`);

problems.stopIfAny();
console.log(`Text check: ${count} sentences are short and plain.`);
