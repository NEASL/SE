// Page check. It reads the finished site in dist/ and finds:
//   - HTML that is not valid
//   - a link, an anchor or a file inside the site that does not exist
//   - a page that is too heavy

import { existsSync, globSync, readFileSync, statSync } from 'node:fs';
import { extname } from 'node:path';
import { gzipSync } from 'node:zlib';
import { HtmlValidate, StaticConfigLoader } from 'html-validate';
import { Problems, readConfig } from './content.ts';

const MOST_KB = 250;

const problems = new Problems();
const { base } = readConfig(problems);
const pages = globSync('dist/**/*.html').sort();
const texts = new Map(pages.map((file) => [file, readFileSync(file, 'utf8')]));

// --- Valid HTML --------------------------------------------------------------

const validator = new HtmlValidate(new StaticConfigLoader({ root: true, extends: ['html-validate:recommended'], elements: ['html5'] }));
for (const [file, text] of texts) {
  const { results } = await validator.validateString(text, file);
  for (const { message, line } of results.flatMap((result) => result.messages)) problems.add(file, line, message);
}

// --- Links -------------------------------------------------------------------

/** The file in dist/ that belongs to an address like "/SE/map/". */
function fileOf(address: string): string {
  const path = `dist/${decodeURIComponent(address.slice(base.length))}`;
  return path.endsWith('/') ? `${path}index.html` : path;
}

const anchorsOf = new Map([...texts].map(([file, text]) => [file, new Set([...text.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]))]));

function checkAddress(where: string, address: string): void {
  if (/^(?:https?:|mailto:|data:)/.test(address)) return; // outside of the site: see "npm run links"
  const [path = '', anchor] = address.split('#');
  if (path && !path.startsWith(base)) {
    problems.add(where, undefined, `the link "${address}" does not start with "${base}", so it leads outside of the site.`);
    return;
  }
  const file = path ? fileOf(path) : where;
  if (!existsSync(file)) problems.add(where, undefined, `the link "${address}" leads to a page or a file that does not exist.`);
  else if (anchor && anchorsOf.has(file) && !anchorsOf.get(file)!.has(anchor)) problems.add(where, undefined, `the link "${address}" leads to a place that does not exist on that page.`);
}

const withoutScripts = (text: string): string => text.replace(/<script type="application\/json"[\s\S]*?<\/script>/g, '');
for (const [file, text] of texts) {
  for (const [, address] of withoutScripts(text).matchAll(/\s(?:href|src|data-see-it)="([^"]*)"/g)) checkAddress(file, address!.replaceAll('&amp;', '&'));
  const picture = /property="og:image" content="https?:\/\/[^/]+([^"]+)"/.exec(text)?.[1];
  if (picture) checkAddress(file, picture);
}
for (const { address } of JSON.parse(readFileSync('dist/search.json', 'utf8')) as { address: string }[]) checkAddress('dist/search.json', address);
for (const { src } of (JSON.parse(readFileSync('dist/manifest.webmanifest', 'utf8')) as { icons: { src: string }[] }).icons) checkAddress('dist/manifest.webmanifest', src);

// --- Weight ------------------------------------------------------------------

/** GitHub Pages sends text in a compressed form. Pictures and fonts are compressed already. */
const weightOf = (file: string): number =>
  ['.html', '.css', '.js', '.svg', '.json', '.webmanifest'].includes(extname(file)) ? gzipSync(readFileSync(file)).length : statSync(file).size;

/** A page with everything that it loads: styles, font and scripts, and the scripts that those need. */
function filesFor(page: string): Set<string> {
  const files = new Set([page]);
  for (const file of files) {
    if (!['.html', '.js', '.css'].includes(extname(file))) continue;
    for (const [, name] of readFileSync(file, 'utf8').matchAll(/([\w-]+-[A-Z0-9]{8}\.(?:js|css|woff2))/g)) files.add(`dist/assets/${name}`);
  }
  return files;
}

let heaviest = { page: '', kb: 0 };
for (const page of pages) {
  const kb = [...filesFor(page)].reduce((sum, file) => sum + weightOf(file), 0) / 1024;
  if (kb > heaviest.kb) heaviest = { page, kb };
  if (kb > MOST_KB) problems.add(page, undefined, `this page weighs ${Math.round(kb)} KB. At most ${MOST_KB} KB, so it stays fast on a phone.`);
}

problems.stopIfAny();
console.log(`Page check: ${pages.length} pages are valid and every link works. The heaviest is ${heaviest.page.slice(5)} with ${Math.round(heaviest.kb)} KB.`);
