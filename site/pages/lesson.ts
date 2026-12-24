// A lesson: the top, the 11 parts, and the buttons at the end.

import { html, type Html } from '../html.ts';
import { icon, mark } from '../icons/icons.ts';
import { CONNECTIONS, END_BUTTONS, KINDS, STATES, SUB_TITLES, TABS } from '../names.ts';
import type { Term, Topic } from '../types.ts';
import { arrow, box, figure, flow, part, stack, type SeeIt } from '../viz/kit.ts';
import { closedBlock, eyebrow, markName, stateWord, type TopicView } from './parts.ts';

type PartText = { id: string; title: string; text: Html };

type LessonPage = {
  topic: Topic;
  topics: Topic[];
  view: TopicView;
  parts: PartText[];
  sources: Html;
  terms: Term[];
  /** The interactive part, and the address of its script. */
  seeIt: SeeIt<any>;
  script: string;
  next: TopicView | undefined;
  base: string;
};

/** The month of the last check, in words: "2026-12" becomes "December 2026". */
export const monthInWords = (month: string): string =>
  new Date(`${month}-01T00:00:00Z`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });

/** The box where the reader plays. The first drawing and its words are there without JavaScript. */
const seeItBox = ({ kind, title, start, draw, words, controls }: SeeIt<any>, script: string): Html => html`<div class="see-it" data-see-it="${script}">
<p class="see-it-kind">${kind}</p>
<h3>${title}</h3>
<div class="d-stage">${draw(start)}</div>
<p class="see-it-words" aria-live="polite">${words(start)}</p>
<div class="see-it-controls needs-js" role="group" aria-label="Play with the drawing">
${controls.map((control) => html`<button class="button" type="button" data-control${control.on ? html` aria-pressed="${control.on(start)}"` : ''}>${control.label}</button>`)}
<button class="button see-it-again" type="button" data-again>${icon('again', 'icon-small')}Start again</button>
</div>
</div>`;

/** The small map in "How it connects". It comes from topics.yml, like the big map. */
function neighbours(topic: Topic, topics: Topic[]): Html {
  const before = topics.filter((other) => topic.needs.includes(other.id));
  const after = topics.filter((other) => other.needs.includes(topic.id));
  const together = topics.filter((other) => topic.related.some((link) => link.to === other.id) || other.related.some((link) => link.to === topic.id));

  const names = (list: Topic[]) => list.map((other) => other.title).join(', ');
  const column = (title: string, list: Topic[]) => part(title, stack(...list.map((other) => box({ label: other.title }))));
  const { 'learn-first': nameBefore, 'works-together-with': nameTogether, 'comes-after': nameAfter } = CONNECTIONS;
  const words = [
    before.length > 0 && `${nameBefore}: ${names(before)}.`,
    after.length > 0 && `${nameAfter}: ${names(after)}.`,
    together.length > 0 && `${nameTogether}: ${names(together)}.`,
  ];
  return figure(
    flow(
      ...(before.length > 0 ? [column(nameBefore, before), arrow()] : []),
      stack(box({ label: topic.title, look: 'topic' }), ...(together.length > 0 ? [column(nameTogether, together)] : [])),
      ...(after.length > 0 ? [arrow(), column(nameAfter, after)] : []),
    ),
    words.filter(Boolean).join(' '),
    { textSaysIt: true },
  );
}

/** The meaning of a term. It is on the page already, so a tap shows it at once. */
export const termCards = (terms: Term[], base: string): Html[] =>
  terms.map((term) => html`<div class="term-card" id="term-${term.id}" popover><p><strong>${term.name}.</strong> ${term.meaning}</p><p><a href="${base}terms/#${term.id}">See it in ${TABS.terms}</a></p></div>`);

function partSection({ id, title, text }: PartText, page: LessonPage): Html {
  if (id === 'in-short') return html`<section class="in-short" id="${id}"><h2>${title}.</h2> ${text}</section>`;
  if (id === 'see-it') return html`<section id="${id}"><h2 class="title">${title}</h2>${text}${seeItBox(page.seeIt, page.script)}</section>`;
  if (id === 'how-it-connects') {
    return html`<section id="${id}"><h2 class="title">${title}</h2>${neighbours(page.topic, page.topics)}${text}<p><a href="${page.base}map/#${page.topic.id}">See it on the map</a></p></section>`;
  }
  if (id === 'take-it-with-you') {
    return html`<section id="${id}"><h2 class="title">${title}</h2><div class="remember">${text}</div>
<div class="sources"><h3>${SUB_TITLES.sources}</h3>${page.sources}<p>Last checked: ${monthInWords(page.topic.checked!)}</p></div></section>`;
  }
  return html`<section id="${id}"><h2 class="title">${title}</h2>${text}</section>`;
}

export function lessonPage(page: LessonPage): Html {
  const { view, topic, parts, terms, next, base } = page;
  return html`<article class="lesson area-${topic.area}" data-lesson="${topic.id}" data-topic="${topic.id}" data-track="${topic.track}">
<p class="back"><a href="${base}lessons/">${icon('back', 'icon-small')}${TABS.lessons}</a></p>
${eyebrow(topic.area, view.areaName, `${KINDS.level} ${topic.level}`, `${view.minutes} min read`)}
<h1 class="title" tabindex="-1">${topic.title}</h1>
<p class="lesson-state"><span class="state">${mark(markName(view))}<span data-state-word>${stateWord(view)}</span></span></p>
${closedBlock('On this page', html`<ol class="contents">${parts.map(({ id, title }) => html`<li><a href="#${id}">${title}</a></li>`)}</ol>`)}
${parts.map((part) => partSection(part, page))}
<section class="lesson-end" data-lesson-end>
<div class="needs-js button-row">
<button class="button button-main" type="button" data-set="known" aria-pressed="false">${icon('check', 'icon-small')}<span data-set-word>${END_BUTTONS.known.off}</span></button>
<button class="button" type="button" data-set="read" aria-pressed="false">${icon('check', 'icon-small')}<span data-set-word>${END_BUTTONS.read.off}</span></button>
</div>
<p class="quiet-line needs-js">Tap again to undo. Only this browser remembers it.</p>
${next && (next.address
  ? html`<p class="next-lesson"><span>Next on the path</span><a href="${next.address}">${next.title}</a></p>`
  : html`<p class="next-lesson"><span>Next on the path</span>${next.title}<span>${STATES.coming}</span></p>`)}
</section>
${termCards(terms, base)}
</article>`;
}
