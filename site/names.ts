// The names of things. Each one stands here once.
// All pages, lists, buttons, lessons and tests take it from here, and so does the search.
//
// Example: change 'Later' to 'Some day' and run "npm run build". The whole site follows.
//          An agent changes the docs later.
// Do not: change what stands on the left, like "later" or "see-it".
//          Links, saved progress and the content use it.
//
// Some names have their own place:
//   the name and the address of the site   site.config.yml
//   areas, topics and terms                content/areas.yml, content/topics.yml, content/terms.yml
// A whole sentence is not a name. It stands in the file of its page, in site/pages/.
//
// This file also runs in the browser, so it holds only words.

import type { IconName } from './icons/icons.ts';
import type { Level, Track } from './types.ts';

/** The five tabs, in the order on the screen. The word on the left is also the address, like "path/". */
export const TABS = { start: 'Start', path: 'Path', lessons: 'Lessons', map: 'Map', terms: 'Terms' };

/** The types of things. */
export const KINDS = { lesson: 'Lesson', note: 'Note', term: 'Term', level: 'Level' };

/** The three levels of the path. */
export const LEVELS: Record<Level, string> = { 1: 'First steps', 2: 'Daily work', 3: 'Senior view' };

/** When the owner wants to learn a topic. */
export const TRACKS: Record<Track, string> = { now: 'Now', later: 'Later' };

/** What can be true for a lesson: nobody wrote it yet, or the reader did something with it. */
export const STATES = { coming: 'Not written yet', read: 'Read', known: 'Known' };

/** The other two choices next to Now and Later. */
export const FILTERS = { all: 'All', hideKnown: 'Hide what I know' };

/** How two topics belong together. The map and every lesson use these words. */
export const CONNECTIONS = {
  'learn-first': 'Learn first',
  'works-together-with': 'Works together with',
  'comes-after': 'Comes after',
};

/**
 * The whole app. An order goes from the page to the data, and a change goes from your computer to the server.
 * Every lesson shows this picture, see site/viz/whole-app.ts. In content/topics.yml, "stands" says where a lesson stands in it.
 */
export const STOPS = {
  page: { name: 'Page', does: 'shows the menu' },
  request: { name: 'Request', does: 'carries the order' },
  service: { name: 'Service', does: 'takes the order' },
  data: { name: 'Data', does: 'keeps the order' },
  computer: { name: 'Your computer', does: 'you change a line' },
  git: { name: 'Git', does: 'keeps the history' },
  tests: { name: 'Tests', does: 'say if it works' },
  image: { name: 'Image', does: 'the packed app' },
  server: { name: 'Server', does: 'runs all of this' },
};

/** The badge at the lesson to read next. */
export const NEXT_BADGE = 'Start here';

/** The two buttons at the end of a lesson, before and after a tap. */
export const END_BUTTONS = {
  known: { off: 'I know this now', on: 'You know this' },
  read: { off: 'Mark as read', on: 'Read' },
};

/** The 11 parts of every lesson, in this order. The shapes of the icons are in site/icons/icons.ts. */
export const PARTS = [
  { id: 'in-short', title: 'In short', icon: 'bulb' },
  { id: 'the-problem', title: 'The problem', icon: 'warning' },
  { id: 'see-it', title: 'See it', icon: 'eye' },
  { id: 'how-it-works', title: 'How it works', icon: 'gear' },
  { id: 'example', title: 'Example', icon: 'cup' },
  { id: 'common-mistakes', title: 'Common mistakes', icon: 'bug' },
  { id: 'think-like-a-senior', title: 'Think like a senior', icon: 'scales' },
  { id: 'you-and-the-agent', title: 'You and the agent', icon: 'person-and-robot' },
  { id: 'how-it-connects', title: 'How it connects', icon: 'map' },
  { id: 'take-it-with-you', title: 'Take it with you', icon: 'bookmark' },
  { id: 'two-questions', title: 'Two questions', icon: 'question' },
] as const satisfies { id: string; title: string; icon: IconName }[];

export type Part = (typeof PARTS)[number];
export type PartId = Part['id'];

/** The sub titles that are the same in every lesson. */
export const SUB_TITLES = {
  'what-people-did-before': 'What people did before',
  'why-this-was-the-solution': 'Why this was the solution',
  'one-level-deeper': 'One level deeper',
  'the-six-questions': 'The six questions',
  'what-the-agent-can-do': 'What the agent can do',
  'what-you-decide': 'What you decide',
  'what-you-check-before-you-accept-it': 'What you check before you accept it',
  ...CONNECTIONS,
  sources: 'Sources',
  understand: 'Understand',
  decide: 'Decide',
};

/** What a lesson says about each common mistake. */
export const MISTAKE = { 'you-see': 'You see', why: 'Why', fix: 'Fix' };
