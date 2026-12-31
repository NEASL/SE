// Makes a drawing work in the browser. It listens to the controls, shows the next drawing,
// and lets boxes travel from their old place to their new place.

import { buttonsOf, isField, isSlider, type SeeIt } from './kit.ts';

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

/** Every new drawing is new HTML. So the box that the reader tapped on is gone, and its twin gets the focus back. */
function rememberTap(stage: HTMLElement): () => void {
  const tapped = document.activeElement;
  if (!(tapped instanceof HTMLElement) || !stage.contains(tapped)) return () => {};
  const { tap, value } = tapped.dataset;
  return () => [...stage.querySelectorAll<HTMLElement>('[data-tap]')].find((box) => box.dataset.tap === tap && box.dataset.value === value)?.focus({ preventScroll: true });
}

/** The reader changes something: each control makes a new state, and the stage shows it. */
export function playSeeIt<State>(root: HTMLElement, { start, draw, words, controls, taps = {} }: SeeIt<State>): void {
  const stage = root.querySelector<HTMLElement>('.d-stage')!;
  const text = root.querySelector<HTMLElement>('.see-it-words')!;
  const actions = buttonsOf(controls);
  const buttons = root.querySelectorAll<HTMLButtonElement>('[data-control]');
  const sliders = controls.filter(isSlider);
  const sliderBoxes = [...root.querySelectorAll<HTMLElement>('[data-slider]')];
  const fields = controls.filter(isField);
  const inputs = root.querySelectorAll<HTMLInputElement>('[data-field] input');
  let state = start;

  /** While the reader plays, the drawing only gets higher. So the controls stay under the finger. With a new width, it begins again. */
  let [highest, width] = [0, 0];
  function keepHeight(): void {
    if (width !== stage.offsetWidth) [highest, width] = [0, stage.offsetWidth];
    stage.style.minHeight = '';
    highest = Math.max(highest, stage.offsetHeight);
    stage.style.minHeight = `${highest}px`;
  }

  function show(next: State): void {
    const before = places(stage);
    const focusAgain = rememberTap(stage);
    keepHeight();
    state = next;
    stage.innerHTML = draw(state).html;
    keepHeight();
    focusAgain();
    text.textContent = words(state);
    buttons.forEach((button, index) => {
      const { on } = actions[index]!;
      if (on) button.setAttribute('aria-pressed', String(on(state)));
    });
    sliders.forEach(({ at, says }, index) => {
      const input = sliderBoxes[index]!.querySelector('input')!;
      input.value = String(at(state));
      input.setAttribute('aria-valuetext', says(state));
      sliderBoxes[index]!.querySelector('[data-says]')!.textContent = says(state);
    });
    fields.forEach((field, index) => {
      const input = inputs[index]!;
      if (input.value !== field.text(state)) input.value = field.text(state); // only then, or the cursor jumps while you type
    });
    if (!lessMotion.matches) travel(stage, before);
  }

  buttons.forEach((button, index) => button.addEventListener('click', () => show(actions[index]!.tap(state))));
  sliders.forEach((slider, index) => sliderBoxes[index]!.querySelector('input')!.addEventListener('input', (event) => show(slider.move(state, Number((event.target as HTMLInputElement).value)))));
  fields.forEach((field, index) => {
    const input = inputs[index]!;
    input.addEventListener('input', () => show(field.type(state, input.value)));
    input.addEventListener('keydown', ({ key }) => {
      if (key !== 'Enter') return;
      if (field.enter) show(field.enter(state));
      // On a phone, Enter also closes the keyboard, so the reader sees the whole drawing.
      if (matchMedia('(pointer: coarse)').matches) input.blur();
    });
  });
  stage.addEventListener('click', (event) => {
    const { tap = '', value = '' } = (event.target as Element).closest<HTMLElement>('[data-tap]')?.dataset ?? {};
    const change = taps[tap];
    if (change) show(change(state, value));
  });
  root.querySelector('[data-again]')!.addEventListener('click', () => show(start));
  addEventListener('resize', () => { if (highest > 0 && width !== stage.offsetWidth) keepHeight(); });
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
