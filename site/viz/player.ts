// Makes a "See it" part work in the browser: it listens to the buttons, draws the new state,
// and lets boxes travel from their old place to their new place.

import type { SeeIt } from './kit.ts';

const lessMotion = matchMedia('(prefers-reduced-motion: reduce)');

/** Remembers where every box with a name is. */
function places(stage: HTMLElement): Map<string, DOMRect> {
  const boxes = stage.querySelectorAll<HTMLElement>('[data-key]');
  return new Map([...boxes].map((box) => [box.dataset.key!, box.getBoundingClientRect()]));
}

/** Lets each box travel from where it was, or from the box it was made from. It never leaves the drawing on its way. */
function travel(stage: HTMLElement, before: Map<string, DOMRect>): void {
  const style = getComputedStyle(stage);
  const duration = parseFloat(style.getPropertyValue('--motion-drawing'));
  const easing = style.getPropertyValue('--motion-curve');
  const edge = stage.getBoundingClientRect();

  for (const box of stage.querySelectorAll<HTMLElement>('[data-key]')) {
    const { key = '', from = '' } = box.dataset;
    const old = before.get(key) ?? before.get(from);
    if (!old) continue;
    const now = box.getBoundingClientRect();
    const left = Math.max(edge.left, Math.min(old.left, edge.right - now.width));
    const [x, y] = [left - now.left, old.top - now.top];
    if (Math.abs(x) < 1 && Math.abs(y) < 1) continue;
    const isNew = !before.has(key);
    box.animate(
      [{ transform: `translate(${x}px, ${y}px)`, opacity: isNew ? 0.3 : 1, zIndex: 1 }, { transform: 'none', opacity: 1, zIndex: 1 }],
      { duration, easing },
    );
  }
}

export function play<State>(root: HTMLElement, { start, draw, words, controls }: SeeIt<State>): void {
  const stage = root.querySelector<HTMLElement>('.d-stage')!;
  const text = root.querySelector<HTMLElement>('.see-it-words')!;
  const buttons = root.querySelectorAll<HTMLButtonElement>('[data-control]');
  let state = start;

  function show(next: State): void {
    const before = places(stage);
    state = next;
    stage.innerHTML = draw(state).html;
    text.textContent = words(state);
    buttons.forEach((button, index) => {
      const { on } = controls[index]!;
      if (on) button.setAttribute('aria-pressed', String(on(state)));
    });
    if (!lessMotion.matches) travel(stage, before);
  }

  buttons.forEach((button, index) => button.addEventListener('click', () => show(controls[index]!.tap(state))));
  root.querySelector('[data-again]')!.addEventListener('click', () => show(start));
}
