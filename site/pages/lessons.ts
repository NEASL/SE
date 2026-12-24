// Lessons: all lessons and notes, grouped by area, with search.

import { html, type Html } from '../html.ts';
import { chevron, icon } from '../icons/icons.ts';
import { KINDS, TABS } from '../names.ts';
import type { Area } from '../types.ts';
import { filters, nothingLeft, searchField, topicRow, type TopicView } from './parts.ts';

/** A note, with only the things that a list needs. */
export type NoteView = { id: string; title: string; area: string; areaName: string; lessonTitle: string; address: string };

function areaGroup(area: Area, topics: TopicView[]): Html {
  const written = topics.filter((topic) => topic.address).length;
  return html`<details class="group area-${area.id}" data-group open>
<summary>${icon(topics[0]!.areaIcon, 'icon group-icon')}<h2 class="group-text"><span class="heading">${area.name}</span><span class="group-meta">${written} of ${topics.length} written</span></h2>${chevron}</summary>
<ol class="rows numbered">${topics.map((topic) => topicRow(topic, { about: `${KINDS.level} ${topic.level}` }))}</ol>
</details>`;
}

export const lessonsPage = (areas: Area[], topics: TopicView[], notes: NoteView[]): Html => html`<h1 class="title" tabindex="-1">${TABS.lessons}</h1>
<p class="lead">All lessons by area, from basic to advanced. Notes answer one small question.</p>
${searchField('Search lessons, notes and terms')}
<div data-search-hides>
${filters}
${areas.map((area) => {
  const own = topics.filter((topic) => topic.area === area.id);
  return own.length > 0 && areaGroup(area, own);
})}
${nothingLeft}
${notes.length > 0 && html`<section class="notes">
<h2 class="heading">Notes</h2>
<ul class="rows">${notes.map((note) => html`<li class="row area-${note.area}"><a class="row-link" href="${note.address}"><span class="row-text"><span class="row-title">${note.title}</span><span class="row-meta"><span class="eyebrow">${note.areaName}</span><span>Goes with ${note.lessonTitle}</span></span></span>${chevron}</a></li>`)}</ul>
</section>`}
</div>`;
