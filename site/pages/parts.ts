// Small parts that more than one page uses.
// This file also runs in the browser, so it may not read files.

import { html, type Html } from '../html.ts';
import { chevron, icon, mark, type IconName, type MarkName } from '../icons/icons.ts';
import type { Level, Track } from '../types.ts';

/** What the reader did with a lesson. No state means: not started. */
export type Progress = 'read' | 'known';

/** A topic, with only the things that a list needs. */
export type TopicView = {
  id: string;
  title: string;
  short: string;
  area: string;
  areaName: string;
  areaIcon: IconName;
  level: Level;
  track: Track;
  /** Only a lesson that is written has an address and a reading time. */
  address?: string;
  minutes?: number;
};

export const TRACK_WORDS: Record<Track, string> = { now: 'Now', later: 'Later' };

/** Picks the mark: the state wins, then "not written yet", then Now or Later. */
export const markName = (topic: TopicView, progress?: Progress): MarkName =>
  progress ?? (topic.address ? topic.track : 'coming');

/** The word next to the mark. It says the same as the mark. */
export const stateWord = (topic: TopicView, progress?: Progress): string => {
  const track = TRACK_WORDS[topic.track];
  if (progress) return `${track} · ${progress}`;
  return topic.address ? track : `${track} · not written yet`;
};

type RowOptions = {
  /** What stands behind the state: the area, the level, or both. */
  about: string;
  badge?: string | undefined;
  progress?: Progress | undefined;
};

/** One topic in a list. A tap anywhere opens the lesson, when there is one. */
export function topicRow(topic: TopicView, { about, badge, progress }: RowOptions): Html {
  const text = html`<span class="row-text">
<span class="row-title">${topic.title}${badge && html` <span class="badge">${badge}</span>`}</span>
<span class="row-note">${topic.short}</span>
<span class="row-meta"><span class="state">${mark(markName(topic, progress))}<span data-state-word>${stateWord(topic, progress)}</span></span><span>${about}</span>${topic.minutes && html`<span>${topic.minutes} min read</span>`}</span>
</span>`;
  return html`<li class="row area-${topic.area}" data-topic="${topic.id}" data-track="${topic.track}"${topic.address ? '' : html` data-coming`}>
${topic.address ? html`<a class="row-link" href="${topic.address}">${text}${chevron}</a>` : html`<div class="row-link">${text}</div>`}
</li>`;
}

/** The switch All, Now, Later, and the button "Hide what I know". They need JavaScript. */
export const filters = html`<div class="filters needs-js" role="group" aria-label="What to show">
<div class="switch">
<button type="button" data-show="all" aria-pressed="true">All</button>
<button type="button" data-show="now" aria-pressed="false">Now</button>
<button type="button" data-show="later" aria-pressed="false">Later</button>
</div>
<button class="toggle" type="button" data-hide-known aria-pressed="false">${icon('check', 'icon-small')}Hide what I know</button>
</div>`;

export function emptyState(name: IconName, title: string, text: Html | string): Html {
  return html`<div class="empty"><span class="empty-circle">${icon(name, 'icon-empty')}</span><p class="empty-title">${title}</p><p class="empty-text">${text}</p></div>`;
}

/** Shown when a filter hides everything. */
export const nothingLeft = html`<div class="needs-js" data-nothing-left hidden>${emptyState('check', 'Nothing here', 'The filters hide every topic. Choose "All", and switch off "Hide what I know".')}</div>`;

/** The search field on Lessons and Terms. The results take the place of the list. */
export const searchField = (label: string): Html => html`<div class="needs-js" data-search>
<label class="field"><span class="field-label">${label}</span>
<span class="field-box">${icon('search', 'icon-small')}<input type="search" name="q" autocomplete="off" autocapitalize="none" spellcheck="false" enterkeyhint="search"></span></label>
<p class="visually-hidden" role="status" data-search-count></p>
<div data-search-results hidden></div>
</div>`;

/** The small label above a title, with the colour line of the area. */
export const eyebrow = (area: string, ...pieces: string[]): Html =>
  html`<p class="eyebrow area-${area}">${pieces.join(' · ')}</p>`;

/** A closed block: a sub title that opens with a tap. */
export const closedBlock = (title: Html | string, body: Html): Html =>
  html`<details class="closed"><summary><span class="closed-title">${title}</span>${chevron}</summary><div class="closed-body">${body}</div></details>`;
