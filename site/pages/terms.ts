// Terms: the glossary, A to Z. Every term has its own address, like terms/#image.

import { html, type Html } from '../html.ts';
import { KINDS, TABS } from '../names.ts';
import type { Term } from '../types.ts';
import { searchField, type TopicView } from './parts.ts';

const NO_LETTER = 'Numbers and signs';

/** The heading that a name belongs under. Names like "127.0.0.1" and "|" come after Z. */
function firstLetter(name: string): string {
  const letter = name.replace(/^[^\p{L}\p{N}]+/u, '').charAt(0).toUpperCase();
  return /\p{L}/u.test(letter) ? letter : NO_LETTER;
}

type Entry = { name: string; term: Term; isOtherName: boolean };

/**
 * A term has one entry. Another name of it gets a short line that points to that entry,
 * but only when it stands under another letter. Otherwise you see both together anyway.
 */
function entries(terms: Term[]): Entry[] {
  return terms
    .flatMap((term) => [
      { name: term.name, term, isOtherName: false },
      ...term.also
        .filter((name) => firstLetter(name) !== firstLetter(term.name))
        .map((name) => ({ name, term, isOtherName: true })),
    ])
    .sort((a, b) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base' }));
}

function entryRow({ name, term, isOtherName }: Entry, topics: TopicView[]): Html {
  if (isOtherName) return html`<div class="term-row"><dt>${name}</dt><dd>See <a href="#${term.id}">${term.name}</a></dd></div>`;
  const lesson = topics.find((topic) => topic.id === term.topic);
  return html`<div class="term-row" id="${term.id}" tabindex="-1">
<dt>${term.name}</dt>
<dd>${term.meaning}${term.also.length > 0 && html`<span class="term-also">Also: ${term.also.join(', ')}</span>`}${lesson?.address && html`<span class="term-also">${KINDS.lesson}: <a href="${lesson.address}">${lesson.title}</a></span>`}</dd>
</div>`;
}

export function termsPage(terms: Term[], topics: TopicView[]): Html {
  const all = entries(terms);
  const letters = [...new Set(all.map((entry) => firstLetter(entry.name)))].sort((a, b) => Number(a === NO_LETTER) - Number(b === NO_LETTER));
  return html`<h1 class="title" tabindex="-1">${TABS.terms}</h1>
<p class="lead">Every word that the lessons explain, in two sentences or less.</p>
${searchField('Search terms, lessons and notes')}
<div data-search-hides>
${letters.map((letter) => html`<section class="letter">
<h2 class="heading">${letter}</h2>
<dl class="term-list">${all.filter((entry) => firstLetter(entry.name) === letter).map((entry) => entryRow(entry, topics))}</dl>
</section>`)}
</div>`;
}
