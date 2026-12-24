// Start: how far I am, the lesson to do next, and the three after it.
// The numbers live only in the browser, so site/scripts/start.ts draws this page again with them.

import { html, type Html } from '../html.ts';
import { icon } from '../icons/icons.ts';
import { KINDS, NEXT_BADGE, STATES, TABS } from '../names.ts';
import { closedBlock, emptyState, topicRow, type Progress, type TopicView } from './parts.ts';

export type Marks = Record<string, Progress | undefined>;

const lessonWord = (count: number): string => (count === 1 ? 'lesson' : 'lessons');

/** The part of Start that changes with the progress of the reader. */
export function progressView(topics: TopicView[], marks: Marks): Html {
  const written = topics.filter((topic) => topic.address);
  const known = written.filter((topic) => marks[topic.id] === 'known').length;
  const read = written.filter((topic) => marks[topic.id] === 'read').length;
  const toRead = written.length - known - read;

  // The next lesson is the first one on the path that is written and not read yet.
  const next = written.find((topic) => !marks[topic.id]);
  const after = topics.slice(next ? topics.indexOf(next) + 1 : 0).filter((topic) => !marks[topic.id]).slice(0, 3);
  const about = (topic: TopicView) => `${topic.areaName} · ${KINDS.level} ${topic.level}`;

  return html`<section class="numbers" aria-label="My progress">
<p class="big-number"><span class="display">${known}</span> <span class="unit">${lessonWord(known)} ${STATES.known.toLowerCase()}</span></p>
<p class="progress"><progress class="bar" value="${known}" max="${topics.length}" aria-label="My way on the path"></progress><span>${known} of ${topics.length} topics on the path</span></p>
<dl class="stats">
<div><dt>${STATES.read}</dt><dd>${read}</dd></div>
<div><dt>To read</dt><dd>${toRead}</dd></div>
</dl>
</section>
<section>
<h2 class="title">Next</h2>
${next
  ? html`<ul class="rows">${topicRow(next, { about: about(next), badge: NEXT_BADGE })}</ul><p><a class="button button-main" href="${next.address}">Open the lesson</a></p>`
  : emptyState('check', 'You read every lesson', 'A new one comes soon. The map shows what is next.')}
</section>
${after.length > 0 && html`<section>
<h2 class="heading">After that</h2>
<ul class="rows">${after.map((topic) => topicRow(topic, { about: about(topic) }))}</ul>
</section>`}`;
}

export const startPage = (topics: TopicView[]): Html => html`<h1 class="visually-hidden" tabindex="-1">${TABS.start}</h1>
<div data-progress-view>${progressView(topics, {})}</div>
<p class="quiet-line" data-storage-note hidden>Your browser does not keep data for this site, so your marks stay only until you leave this page.</p>
<section class="needs-js">
${closedBlock('Backup', html`<p>Your marks live only in this browser. With a short code you can move them to another device.</p>
<p><button class="button" type="button" data-backup-copy>${icon('copy', 'icon-small')}<span data-copy-word>Copy my progress</span></button></p>
<form data-backup-form>
<label class="field"><span class="field-label">Paste a code</span><span class="field-box"><input type="text" name="code" autocomplete="off" autocapitalize="none" spellcheck="false"></span></label>
<p class="button-row"><button class="button" type="submit">Load this code</button><button class="button" type="button" data-backup-undo hidden>Undo</button></p>
</form>
<p class="quiet-line" role="status" data-backup-message></p>`)}
</section>
<noscript><p class="quiet-line">Your progress needs JavaScript. All lessons, terms and the map as a list work without it.</p></noscript>
<script type="application/json" id="topics">${{ html: JSON.stringify(topics).replaceAll('<', '\\u003c') }}</script>`;
