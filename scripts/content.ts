// Reads the files that people edit: site.config.yml, design/tokens.yml, content/*.yml and the inbox.
// If something is wrong, it says so in one plain sentence, with the file and the line.

import { existsSync, globSync, readFileSync } from 'node:fs';
import { isNode, LineCounter, parseDocument } from 'yaml';
import { isIcon } from '../site/icons/icons.ts';
import { STOPS } from '../site/names.ts';
import type { Area, Config, Term, Topic, Track } from '../site/types.ts';

type Path = (string | number)[];
type YamlFile = { file: string; data: any; line: (path: Path) => number };

/** Collects everything that is wrong, so one run shows all of it. */
export class Problems {
  readonly list: string[] = [];

  add(file: string, line: number | undefined, text: string): void {
    this.list.push(`${file}${line === undefined ? '' : `, line ${line}`}: ${text}`);
  }

  /** Stops the build in a friendly way when there is at least one problem. */
  stopIfAny(): void {
    if (this.list.length === 0) return;
    console.error(`\nI found ${this.list.length === 1 ? 'one problem' : `${this.list.length} problems`} in the files:\n`);
    for (const text of this.list) console.error(`  ${text}`);
    console.error('');
    process.exit(1);
  }
}

/** Reads a YAML file and remembers on which line everything is. */
export function readYaml(file: string, problems: Problems): YamlFile {
  if (!existsSync(file)) {
    problems.add(file, 1, 'this file is missing.');
    problems.stopIfAny();
  }
  const lines = new LineCounter();
  const doc = parseDocument(readFileSync(file, 'utf8'), { lineCounter: lines });

  for (const error of doc.errors) {
    const hint =
      error.code === 'DUPLICATE_KEY' ? 'the same word is used twice in one item.'
      : error.code === 'TAB_AS_INDENT' ? 'there is a tab here. Use spaces.'
      : 'this is not valid YAML. Often a ":" inside a text is the reason. Then put quotes around the text.';
    problems.add(file, lines.linePos(error.pos[0]).line, hint);
  }
  problems.stopIfAny(); // without valid YAML the other checks make no sense

  const line = (path: Path): number => {
    // Look for the thing itself. If it is missing, take the item around it.
    for (let length = path.length; length > 0; length -= 1) {
      const node = doc.getIn(path.slice(0, length), true);
      if (isNode(node) && node.range) return lines.linePos(node.range[0]).line;
    }
    return 1;
  };
  return { file, data: doc.toJS(), line };
}

const isText = (value: unknown): value is string => typeof value === 'string' && value.trim() !== '';
const isItem = (value: unknown): value is object => typeof value === 'object' && value !== null && !Array.isArray(value);
const isDay = (value: unknown): value is string => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
const isColour = (value: unknown): value is string => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);
const orList = (words: readonly (string | number)[]): string => words.map((word) => `"${word}"`).join(' or ');

/** Reports words that the build does not know. Most of the time that is a typing mistake. */
function checkKeys(yaml: YamlFile, path: Path, item: object, allowed: string[], problems: Problems): void {
  for (const key of Object.keys(item)) {
    if (!allowed.includes(key)) {
      problems.add(yaml.file, yaml.line([...path, key]), `I do not know the word "${key}" here. Use one of these: ${allowed.join(', ')}.`);
    }
  }
}

/** The words that hold a list, and what such a list looks like. */
const LISTS: Record<string, { fits: (value: unknown) => boolean; like: string }> = {
  also: { fits: isText, like: '[one name, "443"]. Numbers need quotes' },
  needs: { fits: isText, like: '[terminal, npm]' },
  related: { fits: isItem, like: 'the one under "docker" in content/topics.yml' },
  stands: { fits: isText, like: '[image, server]' },
  place: { fits: Number.isFinite, like: '[420, 180]' },
};

/** Reads a file that is a list of items. When its form is wrong it stops here, because the other checks could not read it. */
function readItems<Item extends { id: string }>(file: string, problems: Problems): { yaml: YamlFile; items: Item[] } {
  const yaml = readYaml(file, problems);
  const items: any[] = Array.isArray(yaml.data) ? yaml.data : [];
  if (yaml.data && items !== yaml.data) problems.add(file, 1, 'this file must be a list. Every item starts with "- id: ".');

  items.forEach((item, index) => {
    if (!isItem(item)) return problems.add(file, yaml.line([index]), 'every item must start with "- id: ", with its other words under it.');
    for (const [word, value] of Object.entries(item)) {
      const list = LISTS[word];
      if (list && value !== null && !(Array.isArray(value) && value.every(list.fits))) problems.add(file, yaml.line([index, word]), `"${word}" must be a list, like ${list.like}.`);
    }
  });
  problems.stopIfAny();
  checkIds(yaml, items, problems);
  return { yaml, items };
}

function checkIds(yaml: YamlFile, items: { id?: unknown }[], problems: Problems): void {
  const seen = new Set<string>();
  items.forEach((item, index) => {
    const line = yaml.line([index, 'id']);
    if (!isText(item.id) || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(item.id)) {
      problems.add(yaml.file, line, 'every item needs an "id" of small letters, numbers and "-", like "docker-on-mac".');
    } else if (seen.has(item.id)) {
      problems.add(yaml.file, line, `the id "${item.id}" is used twice. An id must be unique.`);
    } else {
      seen.add(item.id);
    }
  });
}

/** Says which text fields are missing or empty. */
function checkTexts(yaml: YamlFile, path: Path, item: any, fields: string[], problems: Problems): void {
  for (const field of fields) {
    if (!isText(item[field])) problems.add(yaml.file, yaml.line([...path, field]), `"${item.id}" needs a text for "${field}".`);
  }
}

// --- site.config.yml ---------------------------------------------------------

export function readConfig(problems: Problems): Config {
  const yaml = readYaml('site.config.yml', problems);
  const config = (yaml.data ?? {}) as Config;
  const wrong = (key: string, text: string) => problems.add(yaml.file, yaml.line([key]), text);

  checkKeys(yaml, [], config, ['name', 'description', 'base', 'default_theme', 'lessons_per_run', 'focus', 'fresh_look_days', 'reading_speed', 'moved'], problems);
  if (!isText(config.name)) wrong('name', 'the site needs a name.');
  if (!isText(config.description)) wrong('description', 'the site needs a description of one line.');
  if (!isText(config.base) || !/^\/([\w.-]+\/)*$/.test(config.base)) wrong('base', '"base" must start and end with a slash, like "/my-repo/".');
  if (!['dark', 'light'].includes(config.default_theme)) wrong('default_theme', '"default_theme" must be "dark" or "light".');
  for (const key of ['lessons_per_run', 'fresh_look_days'] as const) {
    if (!Number.isInteger(config[key]) || config[key] < 0) wrong(key, `"${key}" must be a whole number, like 2. With 0 it is switched off.`);
  }
  config.focus ??= [];
  const known = readAreas(new Problems()).map((area) => area.id);
  if (!Array.isArray(config.focus)) wrong('focus', '"focus" must be a list of areas, like [backend, mindset].');
  else for (const id of config.focus) if (!known.includes(id)) wrong('focus', `there is no area "${id}". Use one or more of these: ${known.join(', ')}.`);
  if (!(config.reading_speed > 0)) wrong('reading_speed', '"reading_speed" must be a number above 0, like 180.');
  config.moved ??= {};
  const isMoved = (address: unknown): boolean => typeof address === 'string' && /^([a-z0-9-]+\/)+$/.test(address);
  if (!isItem(config.moved) || !Object.entries(config.moved).flat().every(isMoved)) wrong('moved', '"moved" needs lines like this: "lessons/old-name/: lessons/new-name/".');
  return config;
}

// --- content/areas.yml -------------------------------------------------------

export function readAreas(problems: Problems): Area[] {
  const { yaml, items: areas } = readItems<Area>('content/areas.yml', problems);

  areas.forEach((area, index) => {
    checkKeys(yaml, [index], area, ['id', 'name', 'about', 'colour', 'icon'], problems);
    checkTexts(yaml, [index], area, ['name', 'about'], problems);
    for (const theme of ['dark', 'light'] as const) {
      if (!isColour(area.colour?.[theme])) {
        problems.add(yaml.file, yaml.line([index, 'colour']), `"${area.id}" needs a colour for the ${theme} theme, like "#3F4FB8".`);
      }
    }
    if (!isIcon(area.icon)) problems.add(yaml.file, yaml.line([index, 'icon']), `there is no icon with the name "${area.icon}". See site/icons/icons.ts.`);
  });
  return areas;
}

// --- content/topics.yml ------------------------------------------------------

/** Two topics on the map stay at least this far from each other, so a finger can choose one. */
const LEAST_ROOM = 80;
/** And a line stays this far from every topic that it does not connect. Nearer than that, it looks like a line to this topic. */
const LEAST_ROOM_FOR_A_LINE = 12;
const TOPIC_WORDS = ['id', 'title', 'short', 'hint', 'also', 'area', 'level', 'track', 'status', 'origin', 'needs', 'related', 'stands', 'place', 'checked', 'added', 'viewed'];
const PLACES_IN_THE_APP = [...Object.keys(STOPS), 'all'];

const NOWHERE: Topic['place'] = [NaN, NaN]; // a topic without a place gets its own message

/** How near the line between two topics comes to a third one. */
function distanceToLine({ place: [x, y] = NOWHERE }: Topic, { place: [x1, y1] = NOWHERE }: Topic, { place: [x2, y2] = NOWHERE }: Topic): number {
  const [right, down] = [x2 - x1, y2 - y1];
  const at = ((x - x1) * right + (y - y1) * down) / (right ** 2 + down ** 2); // 0 is the start of the line, and 1 its end
  const nearest = Math.min(1, Math.max(0, at));
  return Math.hypot(x - x1 - nearest * right, y - y1 - nearest * down);
}

export function readTopics(areas: Area[], problems: Problems): Topic[] {
  const { yaml, items: topics } = readItems<Topic>('content/topics.yml', problems);

  const position = new Map(topics.map((topic, index) => [topic.id, index]));
  const usedByOthers = new Set(topics.flatMap((topic) => [...(topic.needs ?? []), ...(topic.related ?? []).map((link) => link.to)]));

  topics.forEach((topic, index) => {
    const wrong = (path: Path, text: string) => problems.add(yaml.file, yaml.line([index, ...path]), text);
    const oneOf = (field: keyof Topic, words: readonly (string | number)[]) => {
      if (!words.includes(topic[field] as string)) wrong([field], `"${field}" of "${topic.id}" must be ${orList(words)}.`);
    };

    topic.also ??= [];
    topic.needs ??= [];
    topic.related ??= [];
    topic.stands ??= [];

    checkKeys(yaml, [index], topic, TOPIC_WORDS, problems);
    checkTexts(yaml, [index], topic, ['title', 'short', ...('hint' in topic ? ['hint'] : [])], problems);
    if (!areas.some((area) => area.id === topic.area)) wrong(['area'], `there is no area "${topic.area}". See content/areas.yml.`);
    oneOf('level', [1, 2, 3]);
    oneOf('track', ['now', 'later']);
    oneOf('status', ['coming', 'ready']);
    oneOf('origin', ['inbox', 'bridge']);

    if (index > 0 && topic.level < topics[index - 1]!.level) wrong(['level'], `"${topic.id}" is level ${topic.level}, but it comes after a higher level. Move it up.`);

    topic.needs.forEach((id, at) => {
      const place = position.get(id);
      if (place === undefined) wrong(['needs', at], `"${topic.id}" needs "${id}", but there is no topic with that id.`);
      // Because of this rule, "learn this first" can never go in a circle.
      else if (place >= index) wrong(['needs', at], `"${topic.id}" needs "${id}" first, so "${id}" must come earlier in this file.`);
    });

    topic.related.forEach((link, at) => {
      if (!position.has(link.to)) wrong(['related', at], `"${topic.id}" is related to "${link.to}", but there is no topic with that id.`);
      if (!isText(link.word) || !isText(link.why)) wrong(['related', at], `the link from "${topic.id}" to "${link.to}" needs a "word" for the map and a "why" of one sentence.`);
    });

    const unknown = topic.stands.find((stop) => !PLACES_IN_THE_APP.includes(stop));
    if (topic.stands.length === 0 || unknown) wrong(['stands'], `"stands" of "${topic.id}" says where it stands in the whole app, like [image, server]. ${unknown ? `I do not know "${unknown}". ` : ''}Use one or more of these: ${PLACES_IN_THE_APP.join(', ')}.`);

    if (topic.needs.length + topic.related.length === 0 && !usedByOthers.has(topic.id)) wrong(['id'], `"${topic.id}" has no connection. Every topic needs at least one.`);

    // Agents may only add a topic when it closes a gap. A gap has something on its other side.
    const isNeeded = topics.some((other) => other.needs?.includes(topic.id));
    const together = topic.related.length + topics.filter((other) => other.related?.some((link) => link.to === topic.id)).length;
    if (topic.origin === 'bridge' && !isNeeded && together < 2) wrong(['origin'], `"${topic.id}" is a bridge, but no other topic needs it. Take it out, or put it in the inbox as a wish of the owner.`);

    const [x, y] = topic.place ?? [];
    if (!Number.isFinite(x) || !Number.isFinite(y)) wrong(['place'], `"${topic.id}" needs a place on the map, like [420, 180].`);
    const tooClose = topics.slice(0, index).find((other) => Math.hypot(other.place?.[0] - x!, other.place?.[1] - y!) < LEAST_ROOM);
    if (tooClose) wrong(['place'], `on the map, "${topic.id}" is too close to "${tooClose.id}". Keep at least ${LEAST_ROOM} between them.`);
    for (const id of [...topic.needs, ...topic.related.map((link) => link.to)]) {
      const end = topics.find((other) => other.id === id);
      const inTheWay = end && topics.find((other) => other !== topic && other !== end && distanceToLine(other, topic, end) < LEAST_ROOM_FOR_A_LINE);
      if (inTheWay) wrong(['place'], `on the map, the line between "${topic.id}" and "${id}" runs through "${inTheWay.id}". Move one of the three by 20 or 30, and best the newest one.`);
    }

    if (topic.status === 'ready') {
      const folder = `content/lessons/${topic.area}/${topic.id}`;
      for (const file of ['lesson.md', 'viz.ts']) {
        if (!existsSync(`${folder}/${file}`)) wrong(['status'], `"${topic.id}" is ready, but ${folder}/${file} does not exist.`);
      }
      if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(topic.checked ?? '')) wrong(['checked'], `"${topic.id}" is ready, so it needs the month of the last check, like "checked: 2026-12".`);
      if (!isDay(topic.added)) wrong(['added'], `"${topic.id}" is ready, so it needs the day it went online, like "added: 2026-12-24".`);
    }
    if (topic.viewed !== undefined && !isDay(topic.viewed)) wrong(['viewed'], `"viewed" of "${topic.id}" must be a day, like 2026-12-24.`);
  });

  for (const file of globSync('content/lessons/*/*/lesson.md')) {
    const [, , area, id] = file.split('/');
    if (!topics.some((topic) => topic.id === id && topic.area === area && topic.status === 'ready')) {
      problems.add(file, undefined, `this lesson is not on the site. Finish it and write "status: ready" in ${yaml.file}, or take the folder away.`);
    }
  }
  return topics;
}

// --- content/inbox.md --------------------------------------------------------

export const INBOX = 'content/inbox.md';

/** One line from the owner. An agent adds the arrow with the topics, and the tick. */
export type Wish = { line: number; words: string; list: 'new' | Track; isFirst: boolean; ids: string[]; isDone: boolean };

/** The titles in the inbox, and the list that begins there. Inside "Now" and "Later", a title with "###" is the name of an area. */
const INBOX_TITLES: Record<string, Wish['list']> = { '# Inbox': 'new', '## New: write here': 'new', '## Now': 'now', '## Later': 'later' };

/** What an agent writes behind a wish: "→ docker", or "→ docker, npm". */
const ARROW = /→\s*([a-z0-9-]+(?:\s*,\s*[a-z0-9-]+)*)$/;

/**
 * Finds the wishes. The owner writes them in a browser, so every line is good: "Redis", "- Redis" or a whole question.
 * Nothing gets lost: a wish in the wrong place, or a title that somebody changed, counts as a wish too. Then an agent looks at it.
 * An explanation is not a wish. It starts with "> **" and ends with a full stop.
 */
export function readWishes(text: string, topics: Topic[]): Wish[] {
  const wishes: Wish[] = [];
  let list: Wish['list'] = 'new';
  text.split('\n').map((line) => line.trim()).forEach((line, index) => {
    const nextList = INBOX_TITLES[line];
    if (nextList) list = nextList;
    if (nextList || (list !== 'new' && line.startsWith('### ')) || /^> \*\*.+\.$/.test(line)) return;

    const [, tick = '', words = ''] = /^(?:[-*+]\s+)?(?:\[([ x]?)\]\s*)?(.*)$/i.exec(line)!;
    if (!/[\p{L}\p{N}]/u.test(words)) return;

    // An arrow counts only when all its topics exist. If not, it is a part of what the owner wrote.
    const ids = ARROW.exec(words)?.[1]!.split(/\s*,\s*/) ?? [];
    const allExist = ids.every((id) => topics.some((topic) => topic.id === id));
    wishes.push({ line: index + 1, words, list, isFirst: /^\P{L}*first\s*:/iu.test(words), ids: allExist ? ids : [], isDone: tick.toLowerCase() === 'x' });
  });
  return wishes;
}

export const readInbox = (): string => (existsSync(INBOX) ? readFileSync(INBOX, 'utf8') : '');

/** Compares the inbox with the topics: the titles, the place of a line, its tick, and Now or Later. Each message says what to do. */
export function checkInbox(text: string, topics: Topic[], problems: Problems): void {
  const lines = text.split('\n').map((line) => line.trim());
  const gone = Object.keys(INBOX_TITLES).filter((title) => !lines.includes(title));
  for (const title of gone) problems.add(INBOX, undefined, `the title "${title}" is gone. Write it again at its old place. This shows the old versions: git log -p ${INBOX}`);
  if (gone.length > 0) return; // without the titles, nobody can say which line belongs to which list

  const wishes = readWishes(text, topics);
  for (const { line, words, list, ids, isDone } of wishes) {
    if (list !== 'new' && ids.length === 0 && ARROW.test(words)) problems.add(INBOX, line, 'the arrow leads to a topic that does not exist.');
    if (ids.length === 0) continue; // a new wish, and `todo` tells the teacher
    const isOnline = ids.every((id) => topics.some((topic) => topic.id === id && topic.status === 'ready'));
    if (list === 'new') problems.add(INBOX, line, 'this wish has its topic. So move the line down, to "Now" or "Later".');
    if (isOnline && !isDone) problems.add(INBOX, line, 'the lesson is online, so tick this line: "- [x]".');
    if (isDone && !isOnline) problems.add(INBOX, line, 'this line has a tick, but its lesson is not online yet. So take the tick away: "- [ ]".');
  }
  for (const topic of topics) {
    const own = wishes.filter((wish) => wish.list !== 'new' && wish.ids.includes(topic.id));
    const wish = own.find((item) => item.list === 'now') ?? own[0];
    if (wish && wish.list !== topic.track) problems.add(INBOX, wish.line, `this wish is in the list "${wish.list}". So write "track: ${wish.list}" at "${topic.id}" in content/topics.yml.`);
  }
}

// --- content/terms.yml -------------------------------------------------------

/** More new words than this are too much for one lesson. */
const MOST_NEW_TERMS = 5;
export const countSentences = (text: string): number => text.split(/(?<=[.!?]["')]*)\s+/).length;

export function readTerms(topics: Topic[], problems: Problems): Term[] {
  const { yaml, items: terms } = readItems<Term>('content/terms.yml', problems);

  const names = new Map<string, string>(); // a name in small letters -> the id of its term
  terms.forEach((term, index) => {
    const wrong = (path: Path, text: string) => problems.add(yaml.file, yaml.line([index, ...path]), text);
    term.also ??= [];
    checkKeys(yaml, [index], term, ['id', 'name', 'also', 'meaning', 'topic'], problems);
    checkTexts(yaml, [index], term, ['name', 'meaning'], problems);
    if (countSentences(String(term.meaning)) > 2) wrong(['meaning'], `the meaning of "${term.id}" has more than two sentences. Keep what a beginner needs first.`);
    if (term.topic && !topics.some((topic) => topic.id === term.topic)) wrong(['topic'], `"${term.id}" points to the topic "${term.topic}", but there is no topic with that id.`);
    for (const name of [term.name, ...term.also]) {
      const key = String(name).toLowerCase();
      if (names.has(key)) wrong(['name'], `the name "${name}" belongs to two terms: "${names.get(key)}" and "${term.id}". A name can have one entry only.`);
      names.set(key, term.id);
    }
    if (terms.slice(0, index + 1).filter((other) => other.topic === term.topic).length === MOST_NEW_TERMS + 1 && term.topic) {
      wrong(['topic'], `"${term.topic}" has more than ${MOST_NEW_TERMS} new terms, and that is too much for one lesson. Make it smaller, or leave "topic" out when another lesson explains the word.`);
    }
  });
  return terms;
}
