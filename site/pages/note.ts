// A note: one small question, a short answer, and a link to its lesson.

import { html, type Html } from '../html.ts';
import { icon } from '../icons/icons.ts';
import { KINDS, TABS } from '../names.ts';
import type { Term } from '../types.ts';
import { termCards } from './lesson.ts';
import type { NoteView } from './lessons.ts';
import { eyebrow, type TopicView } from './parts.ts';

export const notePage = (note: NoteView, text: Html, lesson: TopicView, terms: Term[], base: string): Html => html`<article class="lesson note area-${note.area}">
<p class="back"><a href="${base}lessons/">${icon('back', 'icon-small')}${TABS.lessons}</a></p>
${eyebrow(note.area, note.areaName, KINDS.note)}
<h1 class="title" tabindex="-1">${note.title}</h1>
<section class="note-text">${text}</section>
<p class="next-lesson"><span>Goes with</span><a href="${lesson.address}">${lesson.title}</a></p>
${termCards(terms, base)}
</article>`;
