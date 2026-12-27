// Builds the whole site into dist/.
//
//   1. read the content, and check it
//   2. turn the lessons and notes into HTML
//   3. bundle the styles and the scripts
//   4. write the pages
//   5. write the small extra files: search index, feed, icons, pictures and so on

import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build as bundle } from 'esbuild';
import type { Html } from '../site/html.ts';
import type { IconName } from '../site/icons/icons.ts';
import { TABS } from '../site/names.ts';
import { layout, type Assets, type Page } from '../site/pages/layout.ts';
import { lessonPage } from '../site/pages/lesson.ts';
import { lessonsPage, type NoteView } from '../site/pages/lessons.ts';
import { mapPage } from '../site/pages/map.ts';
import { notFoundPage } from '../site/pages/not-found.ts';
import { notePage } from '../site/pages/note.ts';
import type { TopicView } from '../site/pages/parts.ts';
import { pathPage } from '../site/pages/path.ts';
import { playBox } from '../site/pages/see-it.ts';
import { startPage } from '../site/pages/start.ts';
import { termsPage } from '../site/pages/terms.ts';
import type { Site, Theme, Topic } from '../site/types.ts';
import { isSequence, type Drawing, type SeeIt, type Sequence } from '../site/viz/kit.ts';
import { checkInbox, Problems, readAreas, readConfig, readInbox, readTerms, readTopics } from './content.ts';
import { favicon, feed, manifest, movedPage, robots, searchIndex, sitemap } from './extras.ts';
import { lessonProblems, sequenceProblems, vizProblems } from './lesson-form.ts';
import { countWords, createRenderer, type LessonText } from './lesson-text.ts';
import { picture } from './pictures.ts';
import { play } from './play.ts';
import { allStyles, readTokens, vizStyles } from './styles.ts';

const OUT = 'dist';
/** Where the site will stand. GitHub tells the real address during the build there. */
const ORIGIN = (process.env.SITE_ORIGIN ?? 'http://localhost:4000').toLowerCase();

// --- 1. Read the content -----------------------------------------------------

const problems = new Problems();
const config = readConfig(problems);
const areas = readAreas(problems);
const topics = readTopics(areas, problems);
const terms = readTerms(topics, problems);
// Does the inbox agree with the topics? An agent repairs it at once. But when the owner writes a wish on the website,
// only GitHub builds, and a wish must never stop a new version. The next agent does the rest.
if (!process.env.GITHUB_ACTIONS) checkInbox(readInbox(), topics, problems);
const tokens = readTokens(problems);
problems.stopIfAny();

const { base } = config;
const site: Site = { config, areas, topics, terms, minutes: new Map() };
const ready = topics.filter((topic) => topic.status === 'ready');

// --- 2. Lessons and notes ----------------------------------------------------

type Lesson = LessonText & {
  topic: Topic;
  seeIt: SeeIt<any> | Sequence;
  /** The script and the styles that this lesson brings along. A lesson with only sequences and still drawings needs no script. */
  script: string | undefined;
  styles: string | undefined;
};
type Note = { view: NoteView; topic: Topic; text: Html; terms: string[] };

/** Something in a text is wrong. The message goes into the list of problems. */
class TextProblem extends Error {}

/** Runs a piece of work on one file, and remembers what is wrong with that file. */
async function check<T>(file: string, work: (fail: (text: string) => never) => T | Promise<T>): Promise<T | undefined> {
  try {
    return await work((text) => { throw new TextProblem(text); });
  } catch (error) {
    if (!(error instanceof TextProblem)) throw error;
    problems.add(file, undefined, error.message.split('\n')[0]!); // the Markdown library adds a second line about itself
    return undefined;
  }
}

const readLesson = async (topic: Topic): Promise<Lesson | undefined> => {
  const folder = `content/lessons/${topic.area}/${topic.id}`;
  const [file, vizFile] = [`${folder}/lesson.md`, `${folder}/viz.ts`];
  const markdown = readFileSync(file, 'utf8');
  const wrong = lessonProblems(markdown, topic.id);
  const wrongInViz = vizProblems(readFileSync(vizFile, 'utf8'));
  for (const problem of wrong) problems.add(file, undefined, problem);
  for (const problem of wrongInViz) problems.add(vizFile, undefined, problem);
  if (wrong.length + wrongInViz.length > 0) return undefined;

  return check(file, async (fail) => {
    const { default: seeIt, drawings = {} } = (await import(pathToFileURL(resolve(vizFile)).href)) as { default: Lesson['seeIt']; drawings?: Record<string, Drawing> };
    if (!seeIt) fail('viz.ts has no "export default seeIt(...)" or "export default sequence(...)", so the part "See it" is empty.');
    const toPlay = [seeIt, ...Object.values(drawings).filter((drawing) => typeof drawing !== 'function')];
    for (const problem of toPlay.flatMap((drawing) => (isSequence(drawing) ? sequenceProblems(drawing) : play(drawing).problems))) problems.add(vizFile, undefined, problem);
    const text = createRenderer({ site, topic, drawings, fail }).lesson(markdown);
    const stylesFile = `${folder}/viz.css`;
    return { ...text, topic, seeIt, script: toPlay.every(isSequence) ? undefined : vizFile, styles: existsSync(stylesFile) ? stylesFile : undefined };
  });
};

const MOST_NOTE_WORDS = 200;
const readNote = (file: string): Promise<Note | undefined> =>
  check(file, (fail) => {
    const [, title, lesson, text] = /^---\ntitle: (.+)\nlesson: ([\w-]+)\n---\n([\s\S]+)$/.exec(readFileSync(file, 'utf8')) ?? fail('a note starts with "---", a line "title: ...", a line "lesson: ..." and "---".');
    const topic = ready.find((item) => item.id === lesson) ?? fail(`the note belongs to the lesson "${lesson}", but there is no such lesson yet.`);
    if (!title!.endsWith('?')) fail('the title of a note is a question, so it ends with "?".');
    if (countWords(text!) > MOST_NOTE_WORDS) fail(`this note has ${countWords(text!)} words, and at most ${MOST_NOTE_WORDS} fit on one screen. Keep only the answer, or make it a part of the lesson.`);
    const id = basename(file, '.md');
    const area = areas.find((item) => item.id === basename(dirname(file))) ?? fail('the folder of a note must be the id of an area.');
    const renderer = createRenderer({ site, topic, drawings: {}, fail });
    const html = renderer.renderBlock(text!);
    return {
      view: { id, title: title!, area: area.id, areaName: area.name, lessonTitle: topic.title, address: `${base}notes/${id}/` },
      topic,
      text: html,
      terms: [...renderer.usedTerms],
    };
  });

/** All files with one ending, in a folder and in the folders inside it. */
const filesIn = (folder: string, ending: string): string[] =>
  existsSync(folder) ? readdirSync(folder, { recursive: true, encoding: 'utf8' }).filter((name) => name.endsWith(ending)).sort().map((name) => `${folder}/${name}`) : [];

const lessons = (await Promise.all(ready.map(readLesson))).filter((lesson) => lesson !== undefined);
const notes = (await Promise.all(filesIn('content/notes', '.md').map(readNote))).filter((note) => note !== undefined);

/** The closed blocks do not count. They are for readers who want to know more. */
const MOST_MINUTES = 15;
for (const { topic, words } of lessons) {
  const minutes = Math.ceil(words / config.reading_speed);
  site.minutes.set(topic.id, minutes);
  if (minutes > MOST_MINUTES) problems.add(`content/lessons/${topic.area}/${topic.id}/lesson.md`, undefined, `this lesson takes ${minutes} minutes to read. At most ${MOST_MINUTES}: put details into closed blocks, or make two lessons.`);
}
problems.stopIfAny();

const views = topics.map((topic): TopicView => {
  const area = areas.find((item) => item.id === topic.area)!;
  return {
    id: topic.id,
    title: topic.title,
    short: topic.short,
    area: area.id,
    areaName: area.name,
    areaIcon: area.icon as IconName,
    level: topic.level,
    track: topic.track,
    ...(topic.status === 'ready' && { address: `${base}lessons/${topic.id}/`, minutes: site.minutes.get(topic.id)! }),
  };
});
const viewOf = (topic: Topic): TopicView => views.find((view) => view.id === topic.id)!;

// --- 3. Styles and scripts ---------------------------------------------------

rmSync(OUT, { recursive: true, force: true });

const { metafile } = await bundle({
  entryPoints: {
    main: 'site/scripts/main.ts',
    map: 'site/scripts/map.ts',
    search: 'site/scripts/search.ts',
    ...Object.fromEntries(lessons.flatMap(({ topic, script, styles }) => [...(script ? [[`drawings-${topic.id}`, script]] : []), ...(styles ? [[`styles-${topic.id}`, styles]] : [])])),
    styles: 'all-styles',
  },
  plugins: [{
    name: 'all styles in one file',
    setup(esbuild) {
      esbuild.onResolve({ filter: /^all-styles$/ }, () => ({ path: 'all-styles', namespace: 'styles' }));
      esbuild.onLoad({ filter: /.*/, namespace: 'styles' }, () => ({ contents: allStyles(tokens, areas), loader: 'css', resolveDir: 'site/styles' }));
      esbuild.onLoad({ filter: /viz\.css$/ }, ({ path }) => ({ contents: vizStyles(path, tokens), loader: 'css' }));
    },
  }],
  outdir: `${OUT}/assets`,
  entryNames: '[name]-[hash]', // a changed file gets a new name, so a browser never uses an old one
  chunkNames: 'shared-[hash]',
  assetNames: '[name]-[hash]',
  loader: { '.woff2': 'file' },
  bundle: true,
  splitting: true,
  format: 'esm',
  minify: true,
  metafile: true,
  target: ['safari17', 'chrome120', 'firefox125'],
});

/** The public address of a file that the bundler made. */
function assetOf(name: string): string {
  const file = Object.keys(metafile.outputs).find((output) => new RegExp(`/${name}-[A-Z0-9]+\\.\\w+$`).test(output));
  if (!file) throw new Error(`The bundler did not make a file for "${name}".`);
  return base + file.slice(OUT.length + 1);
}

const assets: Assets = {
  styles: assetOf('styles'),
  main: assetOf('main'),
  map: assetOf('map'),
  search: assetOf('search'),
  font: assetOf('inter'),
  themeColours: tokens.colours.bg!,
};

// --- 4. Pages ----------------------------------------------------------------

function write(file: string, text: string | Buffer): void {
  mkdirSync(dirname(`${OUT}/${file}`), { recursive: true });
  writeFileSync(`${OUT}/${file}`, text);
}

const addresses: string[] = [];

function writePage(page: Page): void {
  addresses.push(page.address);
  write(`${page.address}index.html`, layout(page, config, assets, ORIGIN));
}

const termsOf = (ids: string[]) => terms.filter((term) => ids.includes(term.id));
const noteViews = notes.map((note) => note.view);

writePage({ address: '', title: config.name, description: config.description, tab: 'start', body: startPage(views) });
writePage({ address: 'path/', title: TABS.path, description: `All ${topics.length} topics in learning order, in three levels.`, tab: 'path', body: pathPage(views) });
writePage({ address: 'lessons/', title: TABS.lessons, description: 'All lessons and notes by area, from basic to advanced.', tab: 'lessons', scripts: [assets.search], body: lessonsPage(areas, views, noteViews) });
writePage({ address: 'map/', title: TABS.map, description: `The big picture: ${topics.length} topics and how they connect.`, tab: 'map', className: 'page-map', scripts: [assets.map], body: mapPage(areas, topics, views) });
writePage({ address: 'terms/', title: TABS.terms, description: 'Every special word of the lessons, in two sentences or less.', tab: 'terms', scripts: [assets.search], body: termsPage(terms, views) });

for (const { topic, parts, sources, terms: used, seeIt, script, styles } of lessons) {
  const at = topics.indexOf(topic);
  writePage({
    address: `lessons/${topic.id}/`,
    title: topic.title,
    description: `${topic.short}.`,
    tab: 'lessons',
    picture: topic.area,
    type: 'article',
    ...(styles && { styles: [assetOf(`styles-${topic.id}`)] }),
    body: lessonPage({
      topic,
      topics,
      view: viewOf(topic),
      parts,
      sources,
      terms: termsOf(used),
      seeIt: playBox(seeIt, config.reading_speed),
      drawings: script && assetOf(`drawings-${topic.id}`),
      next: topics[at + 1] && viewOf(topics[at + 1]!),
      base,
    }),
  });
}

for (const { view, topic, text, terms: used } of notes) {
  writePage({
    address: `notes/${view.id}/`,
    title: view.title,
    description: `A short answer. It goes with the lesson about ${topic.title}.`,
    tab: 'lessons',
    picture: view.area,
    type: 'article',
    body: notePage(view, text, viewOf(topic), termsOf(used), base),
  });
}

// --- 5. Extras ---------------------------------------------------------------

write('404.html', layout({ address: '404.html', title: 'This page does not exist', description: config.description, body: notFoundPage(base) }, config, assets, ORIGIN));
const usedTerms = new Map([...lessons.map(({ topic, terms: used }) => [topic.id, used] as const), ...notes.map(({ view, terms: used }) => [view.id, used] as const)].map(([id, used]) => [id, termsOf(used)]));
write('search.json', JSON.stringify(searchIndex(site, views, noteViews, usedTerms)));
write('feed.xml', feed(site, ORIGIN));
write('sitemap.xml', sitemap(addresses.map((address) => ORIGIN + base + address)));
write('robots.txt', robots(ORIGIN + base));
write('manifest.webmanifest', manifest(config, tokens.colours));
write('favicon.svg', favicon(tokens.colours));

/** What other people may do with the texts, the code and the font. The footer has a link to each one. */
const LICENCES = { 'texts.txt': 'content/LICENSE.txt', 'code.txt': 'LICENSE', 'inter-font.txt': 'site/font/OFL.txt' };
for (const [name, file] of Object.entries(LICENCES)) write(`licences/${name}`, readFileSync(file, 'utf8'));
for (const [from, to] of Object.entries(config.moved)) {
  if (addresses.includes(from)) problems.add('site.config.yml', undefined, `"moved" has the old address "${from}", but there is still a page with that address.`);
  write(`${from}index.html`, movedPage(base + to));
}
problems.stopIfAny();

/** The colour of the page and of the mark, in the theme that a new visitor sees. */
const inColour = (colour: Record<Theme, string>) => ({ page: tokens.colours.bg![config.default_theme], mark: colour[config.default_theme] });
for (const [name, size] of [['apple-touch-icon', 180], ['icon-192', 192], ['icon-512', 512]] as const) write(`${name}.png`, picture(size, size, size * 0.56, inColour(tokens.colours.accent!)));
/** Chats and social media show this picture next to a link. An area has the mark in its own colour. */
for (const { id, colour } of [{ id: 'site', colour: tokens.colours.accent! }, ...areas]) write(`previews/${id}.png`, picture(1200, 630, 320, inColour(colour)));

console.log(`Built ${addresses.length} pages, ${lessons.length} of ${topics.length} lessons, in ${OUT}/.`);
