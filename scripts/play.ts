// Plays with a drawing like a curious reader, but without a browser. It tries every control, again and again.
//
//   npm run build    finds a drawing that breaks, or a button that never does anything
//   check-text.ts    reads the sentences that a drawing makes by itself

import { buttonsOf, isField, isSequence, isSlider, type SeeIt, type Sequence } from '../site/viz/kit.ts';
import { countSentences } from './content.ts';

/** What somebody can type into a field. The browser tests use this list too. */
export const STRANGE_TEXTS = ['', ' ', 'x', '"', "it's", '$', '*', '\\', '|', '<b>bold</b> & more', '\u00e9 \u6f22\u5b57 \u{1f642}', 'word '.repeat(40), 'w'.repeat(200)];

/** Enough to find a strange order of taps. A drawing with a field has no end. */
const MOST_STATES = 300;
const MOST_SENTENCES = 3;

type Move<State> = { of: string; make: (state: State) => State };

/** Places on a slider, from one end to the other. At most 21, also when the slider is long. */
export function placesOn(from: number, to: number): number[] {
  const steps = Math.min(20, to - from);
  return Array.from({ length: steps + 1 }, (_, step) => Math.round(from + ((to - from) * step) / steps));
}

/** Everything that a reader can do in this moment. */
function movesIn<State>({ controls, taps = {} }: SeeIt<State>, drawing: string): Move<State>[] {
  const tap = (name: string, value: string): Move<State> => {
    const change = taps[name];
    if (!change) throw new Error(`the drawing has a box with the tap "${name}", but "taps" does not know it`);
    return { of: `a tap on "${name}"`, make: (state) => change(state, plain(value)) };
  };
  return [
    ...buttonsOf(controls).map(({ label, tap: make }) => ({ of: `the button "${label}"`, make })),
    ...controls.filter(isSlider).flatMap(({ ask, from, to, move }) => placesOn(from, to).map((place) => ({ of: `the slider "${ask}"`, make: (state: State) => move(state, place) }))),
    ...controls.filter(isField).flatMap(({ ask, type }) => STRANGE_TEXTS.map((text) => ({ of: `the field "${ask}"`, make: (state: State) => type(state, text) }))),
    ...[...drawing.matchAll(/ data-tap="([^"]*)" data-value="([^"]*)"/g)].map(([, name, value]) => tap(name!, value!)),
  ];
}

/** The text of an attribute, as a browser reads it. */
const plain = (text: string): string => text.replace(/&(amp|lt|gt|quot|#39);/g, (_, name: string) => ({ amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'" })[name]!);

/** A state never changes. A tap makes a new one, or "Start again" would not bring the first drawing back. */
function freeze<Value>(value: Value): Value {
  if (typeof value === 'object' && value !== null && !Object.isFrozen(value)) Object.values(Object.freeze(value)).forEach(freeze);
  return value;
}

/** Goes from the start to every state that it can find. Returns all sentences on the way, and what is wrong. */
export function play<State>(seeIt: SeeIt<State>): { words: Set<string>; problems: string[] } {
  const words = new Set<string>();
  const problems = new Set<string>();
  const shown = new Map<string, string>(); // a state, and what it looks like
  const waiting: State[] = [];
  const silent = new Set<string>();

  const look = (state: State): string => {
    const key = JSON.stringify(state);
    if (!shown.has(key)) {
      const text = seeIt.words(freeze(state));
      const drawing = seeIt.draw(state).html;
      if (text.trim() === '' || countSentences(text) > MOST_SENTENCES) problems.add(`the words under a drawing need 1 to ${MOST_SENTENCES} sentences: "${text}"`);
      words.add(text);
      shown.set(key, `${drawing}${text}`);
      waiting.push(state);
    }
    return shown.get(key)!;
  };

  try {
    const first = look(seeIt.start);
    for (const { of } of movesIn(seeIt, first)) silent.add(of);
    while (waiting.length > 0 && shown.size < MOST_STATES) {
      const state = waiting.shift()!;
      const before = look(state);
      for (const { of, make } of movesIn(seeIt, before)) if (look(make(state)) !== before) silent.delete(of);
    }
    for (const of of silent) problems.add(`${of} never changes anything.`);
  } catch (error) {
    problems.add(`it stops with an error: ${(error as Error).message}`);
  }
  return { words, problems: [...problems].map((problem) => `"${seeIt.title}": ${problem}`) };
}

/** The sentences under a drawing, in every state that we can find. */
export const wordsOf = (drawing: SeeIt<any> | Sequence): string[] => (isSequence(drawing) ? drawing.steps.map((step) => step.words) : [...play(drawing).words]);
