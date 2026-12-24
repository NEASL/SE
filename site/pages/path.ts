// Path: every topic in learning order, on a line with three levels.

import { html, type Html } from '../html.ts';
import { KINDS, LEVELS, TABS } from '../names.ts';
import type { Level } from '../types.ts';
import { filters, nothingLeft, topicRow, type TopicView } from './parts.ts';

export const pathPage = (topics: TopicView[]): Html => html`<h1 class="title" tabindex="-1">${TABS.path}</h1>
<p class="lead">Every topic in learning order. Start at the top and take one small step at a time.</p>
${filters}
${([1, 2, 3] as Level[]).map((level) => {
  const steps = topics.filter((topic) => topic.level === level);
  return steps.length > 0 && html`<section class="level" data-group>
<h2 class="heading">${LEVELS[level]}</h2>
<p class="level-note">${KINDS.level} ${level} · ${steps.length} ${steps.length === 1 ? 'topic' : 'topics'}</p>
<ol class="rows timeline" data-timeline>${steps.map((topic) => topicRow(topic, { about: topic.areaName }))}</ol>
</section>`;
})}
${nothingLeft}`;
