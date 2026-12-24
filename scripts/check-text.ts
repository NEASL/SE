// Text check. It reads the texts of the site and the docs, and finds what the writing rules forbid:
//   - a sentence with more than 25 words
//   - a long dash or an emoji
//   - a word like `just` or `easy`, or a word of hype
//
// Words in `code marks` and in code blocks do not count.
// Nobody checks content/inbox.md: these are the words of the owner.

import { globSync, readFileSync } from 'node:fs';
import { Problems } from './content.ts';

const MOST_WORDS = 25;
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

function checkText(file: string, line: number, text: string): void {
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

const filesOf = (...patterns: string[]) => globSync(patterns).filter((file) => !/node_modules|private|PROMPT_|content\/inbox\.md/.test(file)).sort();

const files = {
  markdown: filesOf('*.md', 'content/**/*.md', 'docs/**/*.md', 'automations/*.md', 'tests/*.md'),
  yaml: filesOf('*.yml', 'content/*.yml', 'design/*.yml'),
  code: filesOf('content/**/*.ts', 'site/{pages,scripts,viz}/*.ts'),
};
files.markdown.forEach(checkMarkdown);
files.yaml.forEach(checkYaml);
files.code.forEach(checkCode);

problems.stopIfAny();
console.log(`Text check: ${count} sentences are short and plain.`);
