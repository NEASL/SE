// Search on Lessons and Terms. It finds lessons, notes and terms while I type.
// The index is a small file from the build. It loads when I first use the field.

import { html } from '../html.ts';
import { chevron } from '../icons/icons.ts';
import { STATES } from '../names.ts';
import { emptyState } from '../pages/parts.ts';

export type SearchEntry = {
  /** What it is, in words: a lesson, a note, a term, or not written yet. */
  kind: string;
  title: string;
  text: string;
  /** Other names for the same thing. */
  also: string;
  address: string;
};

const MOST_RESULTS = 20;
const plain = (text: string): string => text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');

/** Gives points for one word: the closer to the start of the title, the better. Zero means: not found. */
function points(entry: SearchEntry, word: string): number {
  const title = plain(entry.title);
  if (title.startsWith(word)) return 12;
  if (title.split(/[^\p{L}\p{N}]+/u).some((part) => part.startsWith(word))) return 8;
  if (plain(entry.also).split(/[^\p{L}\p{N}]+/u).some((part) => part.startsWith(word))) return 6;
  if (plain(entry.also).split(/\s+/).includes(word)) return 6; // a sign, like "|"
  if (title.includes(word)) return 4;
  return plain(entry.text).split(/[^\p{L}\p{N}]+/u).some((part) => part.startsWith(word)) ? 2 : 0;
}

export function find(entries: SearchEntry[], query: string): SearchEntry[] {
  const typed = plain(query).split(/\s+/).filter(Boolean);
  const clean = typed.map((word) => word.replace(/^[^\p{L}\p{N}]+/u, '')).filter(Boolean);
  const words = clean.length > 0 ? clean : typed; // Only signs? Then the reader looks for a sign, like "|".
  if (words.length === 0) return [];
  return entries
    .map((entry) => {
      const each = words.map((word) => points(entry, word));
      const total = each.includes(0) ? 0 : each.reduce((sum, value) => sum + value, 0);
      return { entry, total: total && total + (entry.kind === STATES.coming ? 0 : 1) };
    })
    .filter(({ total }) => total > 0)
    .sort((a, b) => b.total - a.total)
    .slice(0, MOST_RESULTS)
    .map(({ entry }) => entry);
}

const box = document.querySelector<HTMLElement>('[data-search]')!;
const input = box.querySelector('input')!;
const results = box.querySelector<HTMLElement>('[data-search-results]')!;
const count = box.querySelector<HTMLElement>('[data-search-count]')!;
const list = document.querySelector<HTMLElement>('[data-search-hides]')!;

let index: Promise<SearchEntry[]> | undefined;

/** Loads the index once. Without a connection there is none, and the next letter tries it again. */
const loadIndex = (): Promise<SearchEntry[] | undefined> =>
  (index ??= fetch(`${document.body.dataset.base}search.json`).then((answer) => answer.json())).catch(() => (index = undefined));

async function search(): Promise<void> {
  const query = input.value.trim();
  const entries = query ? await loadIndex() : [];
  if (query !== input.value.trim()) return; // I typed on while the index was loading

  results.hidden = !query;
  list.hidden = Boolean(query);
  if (!query) {
    count.textContent = '';
    return;
  }
  if (!entries) {
    count.textContent = 'The search needs a connection';
    results.innerHTML = emptyState('search', 'The search needs a connection', 'Try it again when you are online.').html;
    return;
  }
  const found = find(entries, query);
  count.textContent = `${found.length} ${found.length === 1 ? 'result' : 'results'}`;
  results.innerHTML = found.length === 0
    ? emptyState('search', 'Nothing found', 'Try another word, or a shorter one.').html
    : html`<ul class="rows">${found.map((entry) => html`<li class="row"><a class="row-link" href="${entry.address}"><span class="row-text"><span class="row-title">${entry.title}</span><span class="row-note">${entry.text}</span><span class="row-meta">${entry.kind}</span></span>${chevron}</a></li>`)}</ul>`.html;
}

input.addEventListener('focus', () => void loadIndex(), { once: true });
input.addEventListener('input', () => void search());
input.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  input.value = '';
  void search();
});
// A term in the results can be on this same page. Then the list must come back first.
results.addEventListener('click', (event) => {
  const link = (event.target as Element).closest('a');
  if (link && link.pathname === location.pathname) {
    input.value = '';
    void search();
  }
});
if (location.hash === '#search') input.focus();
if (input.value) void search(); // the browser can keep an old search after Back
