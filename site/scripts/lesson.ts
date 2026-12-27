// A lesson: the drawings to play with, the meaning of a word, and the buttons at the end.

import { END_BUTTONS } from '../names.ts';
import type { Progress } from '../pages/parts.ts';
import { playSeeIt, playSequence } from '../viz/player.ts';
import { getMarks, onMarks, setMark } from './progress.ts';

/** Shows the meaning of a word next to that word. Without this, the word is a link to Terms. */
export function setUpTerms(): void {
  for (const link of document.querySelectorAll<HTMLAnchorElement>('.term')) {
    const card = document.getElementById(`term-${link.dataset.term}`);
    if (!card?.showPopover) continue;
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', (event) => {
      event.preventDefault();
      card.showPopover({ source: link }); // so the Tab key goes from the word into its card
      const word = [...link.getClientRects()].at(-1)!;
      const page = document.documentElement.getBoundingClientRect();
      const { offsetWidth: width, offsetHeight: height } = card;
      const side = parseFloat(getComputedStyle(document.querySelector('main')!).paddingLeft);
      const gap = parseFloat(getComputedStyle(card).paddingTop) / 2;
      const roomBelow = innerHeight - word.bottom - parseFloat(getComputedStyle(document.body).paddingBottom);
      const top = roomBelow > height + 2 * gap ? word.bottom + gap : word.top - height - gap;
      card.style.top = `${top - page.top}px`;
      card.style.left = `${Math.min(Math.max(word.left, side), innerWidth - width - side)}px`;
    });
  }
}

/**
 * Makes the drawings work. A sequence has all its steps in the page already. The others need the script of their lesson:
 * without a connection, the first drawing stays, and the controls go.
 */
export async function setUpDrawings(lesson: HTMLElement): Promise<void> {
  lesson.querySelectorAll<HTMLElement>('[data-sequence]').forEach(playSequence);
  const boxes = lesson.querySelectorAll<HTMLElement>('[data-see-it]');
  if (boxes.length === 0) return;
  const loaded = await import(lesson.dataset.drawings!).catch(() => undefined);
  for (const box of boxes) {
    const name = box.dataset.seeIt;
    if (loaded) playSeeIt(box, name ? loaded.drawings[name] : loaded.default);
    else box.querySelectorAll<HTMLElement>('.needs-js').forEach((controls) => { controls.hidden = true; });
  }
}

export function setUpLesson(lesson: HTMLElement): void {
  const id = lesson.dataset.lesson!;
  const buttons = [...lesson.querySelectorAll<HTMLElement>('[data-set]')];

  onMarks(() => {
    const state = getMarks()[id];
    for (const button of buttons) {
      const name = button.dataset.set as Progress;
      const isOn = state === name || (name === 'read' && state === 'known'); // what you know, you also read
      button.setAttribute('aria-pressed', String(isOn));
      button.querySelector('[data-set-word]')!.textContent = END_BUTTONS[name][isOn ? 'on' : 'off'];
    }
  });

  for (const button of buttons) {
    button.addEventListener('click', () => {
      const state = getMarks()[id];
      if (button.dataset.set === 'known') setMark(id, state === 'known' ? 'read' : 'known');
      else setMark(id, state ? undefined : 'read');
    });
  }

  // Whoever reaches the end has read the lesson. This happens once per visit, so "undo" stays undone.
  const watcher = new IntersectionObserver((entries) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    watcher.disconnect();
    if (!getMarks()[id]) setMark(id, 'read');
  });
  watcher.observe(lesson.querySelector('[data-lesson-end]')!);
}
