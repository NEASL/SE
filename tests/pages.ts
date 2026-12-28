// Which pages the tests look at.
//
// GitHub looks at every page, and so do we after a change of the code or the design.
// Is only the content different? Then we look at the tabs, the model lesson, and each lesson and note that changed.
// So a push with a new lesson stays fast, also with hundreds of lessons.

import { execFileSync } from 'node:child_process';
import { globSync } from 'node:fs';

/** The model lesson, see "Lessons to learn from" in docs/LESSONS.md. It is always there, and the tests always look at it. */
export const MODEL = 'lessons/terminal/';
const ONLY_CONTENT = /^(content|docs|automations)\/|\.md$/;

/** Every page of the built site, as an address after the base: "", "path/", "lessons/docker/" and so on. */
export const ALL_PAGES = globSync('dist/**/index.html').map((file) => file.slice('dist/'.length, -'index.html'.length)).sort();

/** The files that are different from the ones on GitHub. Undefined when we cannot know. */
function changedFiles(): string[] | undefined {
  const git = (...words: string[]) => execFileSync('git', words, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).split('\n').filter(Boolean);
  try {
    return [...git('diff', '--name-only', 'origin/main'), ...git('ls-files', '--others', '--exclude-standard')];
  } catch {
    return undefined;
  }
}

function pagesToTest(): string[] {
  const changed = process.env.CI ? undefined : changedFiles();
  if (!changed || !changed.every((file) => ONLY_CONTENT.test(file))) return ALL_PAGES;
  // content/lessons/containers/docker/viz.ts and content/notes/containers/docker.md both hold the id "docker"
  const ids = new Set(changed.map((file) => /^content\/(lessons|notes)\/[^/]+\/([^/.]+)/.exec(file)).map((match) => match && `${match[1]}/${match[2]}/`));
  return ALL_PAGES.filter((address) => !/^(lessons|notes)\/./.test(address) || address === MODEL || ids.has(address));
}

export const PAGES = pagesToTest();

/** The ids of the lessons to look at. */
export const LESSONS = PAGES.map((address) => /^lessons\/(.+)\/$/.exec(address)?.[1]).filter((id) => id !== undefined);
