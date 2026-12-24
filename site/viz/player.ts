// Makes a "See it" part work in the browser. It listens to the buttons, shows the next drawing,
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

/** The reader changes something: each button makes a new state, and the stage shows it. */
export function playSeeIt<State>(root: HTMLElement, { start, draw, words, controls }: SeeIt<State>): void {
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

/** Things happen one after the other: one step forward, one step back, or all of them by themselves. */
export function playSequence(root: HTMLElement): void {
  const steps = [...root.querySelectorAll<HTMLElement>('.step')];
  const button = (name: string) => root.querySelector<HTMLElement>(`[data-${name}]`)!;
  const last = steps.length - 1;
  let at = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;

  function show(next: number): void {
    const before = places(steps[at]!);
    steps[at]!.removeAttribute('aria-current');
    at = Math.min(Math.max(next, 0), last);
    steps[at]!.setAttribute('aria-current', 'step');
    button('back').setAttribute('aria-disabled', String(at === 0));
    button('next').setAttribute('aria-disabled', String(at === last));
    button('spoken').textContent = steps[at]!.querySelector('.step-words')!.textContent;
    if (!lessMotion.matches) travel(steps[at]!, before);
  }

  function pause(): void {
    clearTimeout(timer);
    timer = undefined;
    root.removeAttribute('data-playing');
  }

  /** Shows the next step at once, waits until the reader has read it, and goes on. At the last step it stops, and from there it begins again. */
  function play(): void {
    show(at === last ? 0 : at + 1);
    if (at === last) return pause();
    timer = setTimeout(play, Number(steps[at]!.dataset.seconds) * 1000);
    root.setAttribute('data-playing', '');
  }

  /** Whoever goes to a step by hand takes over, so nothing moves on alone. */
  const goTo = (step: () => number) => () => { pause(); show(step()); };

  button('play').addEventListener('click', () => (timer ? pause() : play()));
  button('back').addEventListener('click', goTo(() => at - 1));
  button('next').addEventListener('click', goTo(() => at + 1));
  button('again').addEventListener('click', goTo(() => 0));
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
}
