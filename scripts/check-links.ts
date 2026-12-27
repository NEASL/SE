// Checks every link to another website:  npm run links
//
// It is not a part of "npm run check", because other websites are down sometimes, and that must not stop a push.
// The maintenance run uses it. It names only links that are really gone. Some websites refuse
// automatic tools. Such an answer does not say that the page is gone, so the check only counts it.

import { execFile } from 'node:child_process';
import { globSync, readFileSync } from 'node:fs';
import { promisify } from 'node:util';
import { INBOX } from './content.ts';

const AT_ONCE = 8;
const GONE = ['404', '410'];
const NO_ANSWER = '000';

/** An address like coffee.example is invented. This ending is reserved for examples, so no real website has it. */
const isInvented = (link: string): boolean => new URL(link).hostname.endsWith('.example');

type Place = { file: string; line: number };

/** Every link, with all places where it stands. */
function findLinks(): Map<string, Place[]> {
  const links = new Map<string, Place[]>();
  const files = globSync(['*.md', 'content/**/*.md', 'docs/**/*.md', 'automations/*.md', 'site/pages/*.ts']);
  for (const file of files.filter((name) => name !== INBOX).sort()) { // a wish is not on the site, and its words belong to the owner
    readFileSync(file, 'utf8').split('\n').forEach((text, index) => {
      for (const [link] of text.matchAll(/https:\/\/[^\s)"'<>`$]+/g)) {
        if (!isInvented(link)) links.set(link, [...(links.get(link) ?? []), { file, line: index + 1 }]);
      }
    });
  }
  return links;
}

/** Asks for a page, and returns the number that the website answers with, like 200 or 404. */
async function ask(link: string): Promise<string> {
  const curl = promisify(execFile)('curl', ['--silent', '--location', '--max-time', '20', '--retry', '1', '--output', '/dev/null', '--write-out', '%{http_code}', link.split('#')[0]!]);
  return curl.then(({ stdout }) => stdout, (error) => error.stdout || NO_ANSWER);
}

/** Returns one line for every link that is gone, and says how many websites gave no clear answer. */
export async function checkLinks(): Promise<{ gone: string[]; unclear: string[]; count: number }> {
  const links = [...findLinks()];
  const gone: string[] = [];
  const unclear: string[] = [];
  const work = [...links];
  await Promise.all(Array.from({ length: AT_ONCE }, async () => {
    for (let next = work.shift(); next; next = work.shift()) {
      const [link, places] = next;
      const answer = await ask(link);
      if (GONE.includes(answer)) gone.push(`${places.map(({ file, line }) => `${file}, line ${line}`).join(' and ')}: ${link} is gone (${answer})`);
      else if (!/^[23]/.test(answer)) unclear.push(`${link} (${answer === NO_ANSWER ? 'no answer' : answer})`);
    }
  }));
  return { gone: gone.sort(), unclear: unclear.sort(), count: links.length };
}

if (import.meta.main) {
  const { gone, unclear, count } = await checkLinks();
  for (const line of gone) console.error(line);
  if (unclear.length > 0) console.log(`No clear answer from ${unclear.length}: ${unclear.join(', ')}`);
  console.log(gone.length === 0 ? `Link check: ${count} links, and none is gone.` : `Link check: ${gone.length} of ${count} links are gone. Use another official page.`);
  process.exitCode = gone.length === 0 ? 0 : 1;
}
