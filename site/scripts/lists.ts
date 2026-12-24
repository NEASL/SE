// Marks and filters in every list: Path, Lessons and Map.

import { html } from '../html.ts';
import { NEXT_BADGE, STATES } from '../names.ts';
import { getMarks, onMarks } from './progress.ts';
import { KEYS, read, write } from './storage.ts';

const all = <T extends Element = HTMLElement>(selector: string, root: ParentNode = document): T[] => [...root.querySelectorAll<T>(selector)];

/** Shows the state of every topic on the page: the mark, and the word next to it. */
export function showMarks(): void {
  const marks = getMarks();
  for (const item of all('[data-topic]')) {
    const state = marks[item.dataset.topic!];
    const shape = item.querySelector<SVGUseElement>('.mark use');
    if (shape) {
      shape.dataset.first ??= shape.getAttribute('href')!; // the mark without any progress
      shape.setAttribute('href', state ? `#mark-${state}` : shape.dataset.first);
    }
    const word = item.querySelector<HTMLElement>('[data-state-word]');
    if (word) {
      word.dataset.first ??= word.textContent!;
      word.textContent = state ? `${word.dataset.first} · ${STATES[state].toLowerCase()}` : word.dataset.first;
    }
  }
}

/** On the path, the first lesson that I did not read yet gets a ring and a badge. */
function showNextStep(): void {
  const marks = getMarks();
  all('.row-next').forEach((row) => row.classList.remove('row-next'));
  all('[data-timeline] .badge').forEach((badge) => badge.remove());
  const next = all('[data-timeline] [data-topic]').find((row) => !('coming' in row.dataset) && !marks[row.dataset.topic!]);
  if (!next) return;
  next.classList.add('row-next');
  next.querySelector('.row-title')!.insertAdjacentHTML('beforeend', html` <span class="badge">${NEXT_BADGE}</span>`.html);
}

// --- Filters -----------------------------------------------------------------

type Show = 'all' | 'now' | 'later';

/** The map listens to this, because it must draw again. */
export const FILTER_EVENT = 'topics-filtered';

function applyFilters(): void {
  const show = (read(KEYS.show) ?? 'all') as Show;
  const hideKnown = read(KEYS.hideKnown) === 'yes';
  const marks = getMarks();

  all('[data-show]').forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.show === show)));
  all('[data-hide-known]').forEach((button) => button.setAttribute('aria-pressed', String(hideKnown)));

  const topics = all('.row[data-topic], .map-topic, .map-item');
  for (const topic of topics) {
    const wrongTrack = show !== 'all' && topic.dataset.track !== show;
    topic.hidden = wrongTrack || (hideKnown && marks[topic.dataset.topic!] === 'known');
  }
  for (const group of all('[data-group]')) group.hidden = all('[data-topic]', group).every((topic) => topic.hidden);
  for (const message of all('[data-nothing-left]')) message.hidden = topics.some((topic) => !topic.hidden);
  document.dispatchEvent(new Event(FILTER_EVENT));
}

export function setUpLists(): void {
  const hasFilters = document.querySelector('.filters') !== null;
  onMarks(() => {
    showMarks();
    showNextStep();
    if (hasFilters) applyFilters();
  });
  for (const button of all('[data-show]')) {
    button.addEventListener('click', () => {
      write(KEYS.show, button.dataset.show!);
      applyFilters();
    });
  }
  for (const button of all('[data-hide-known]')) {
    button.addEventListener('click', () => {
      write(KEYS.hideKnown, read(KEYS.hideKnown) === 'yes' ? 'no' : 'yes');
      applyFilters();
    });
  }
}
