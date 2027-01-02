// The parts that most drawings share, so they look like one family.
//
//   box        a thing: a program, a computer, a file
//   box in box something runs inside something else
//   arrow      data or a request moves this way
//   lines      real text: a request, a file, or what a program prints
//   table      rows of data, or who knows what
//   bars       numbers to compare
//   screen     the window of a browser, with a real small page inside
//   dashed     optional, empty, or "instead of"
//   topic look the colour of the area: the topic of this lesson
//   now look   the accent colour: the one thing to look at right now
//
// The kit is a start and not a limit. Does a lesson need something that is not here?
// Then write it in its viz.ts with html`...`, and its look in a file viz.css next to it. See "Drawings" in docs/DESIGN.md.
//
// A drawing is made of normal HTML, so text keeps its size and wraps on a small phone.

import { html, raw, type Html } from '../html.ts';

type Look = 'quiet' | 'topic' | 'now' | 'dashed';

type BoxOptions = {
  label: string;
  note?: string | undefined;
  look?: Look;
  inside?: Html | Html[] | false;
  /** A name for this box. With it, the box can move from one place to another. */
  key?: string;
  /** The key of the box where a new box comes from. */
  from?: string | undefined;
};

const words = ({ label, note }: Pick<BoxOptions, 'label' | 'note'>): Html => html`<span class="d-label">${label}</span>${note && html`<span class="d-note">${note}</span>`}`;

export function box({ label, note, look = 'quiet', inside, key, from }: BoxOptions): Html {
  const names = raw(`${key ? ` data-key="${key}"` : ''}${from ? ` data-from="${from}"` : ''}`);
  return html`<div class="d-box d-${look}"${names}>${words({ label, note })}${inside && html`<div class="d-inside">${inside}</div>`}</div>`;
}

type TapBox = Pick<BoxOptions, 'label' | 'note' | 'look'> & {
  /** Which of the "taps" of this drawing it starts, and with which value: ['look', 3]. */
  tap: [name: string, value: string | number];
  /** For a box that is chosen or not. */
  isOn?: boolean;
};

/** A box that the reader can tap on, inside the drawing. The drawing says in "taps" what happens then. */
export const tapBox = ({ label, note, look = 'quiet', tap: [name, value], isOn }: TapBox): Html =>
  html`<button class="d-box d-tap d-${look}" type="button" data-tap="${name}" data-value="${value}"${isOn === undefined ? '' : html` aria-pressed="${isOn}"`}>${words({ label, note })}</button>`;

type Line = { text: string; look?: 'now' | 'topic' | 'warn' | 'quiet' | 'gone' };
type Cell = string | Line | Html;

const lookOf = (line: string | Line): string => (typeof line !== 'string' && line.look ? ` d-line-${line.look}` : '');

/**
 * Real text, line by line: a request, a file, or what a program prints. Show this in place of a box that only talks about it.
 * A line can be the one to look at (now), the topic, a problem (warn), less important (quiet), or not valid any more (gone).
 */
export const lines = (...all: (string | Line)[]): Html =>
  html`<pre class="d-lines">${all.map((line) => html`<span class="d-line${lookOf(line)}">${typeof line === 'string' ? line : line.text}</span>`)}</pre>`;

/** A small table. The first cell of a row is its name, and every cell can have the look of a line. */
export const table = (head: string[], ...rows: Cell[][]): Html => {
  const cell = (content: Cell, index: number) => {
    const tag = raw(index === 0 ? 'th scope="row"' : 'td');
    const inside = typeof content === 'string' || 'html' in content ? content : html`<span class="d-line${lookOf(content)}">${content.text}</span>`;
    return html`<${tag}>${inside}</${raw(index === 0 ? 'th' : 'td')}>`;
  };
  const title = (name: string) => (name === '' ? html`<td></td>` : html`<th scope="col">${name}</th>`);
  return html`<table class="d-table"><thead><tr>${head.map(title)}</tr></thead><tbody>${rows.map((row) => html`<tr>${row.map(cell)}</tr>`)}</tbody></table>`;
};

type Bar = {
  label: string;
  value: number;
  /** The value in words, like "8 MB". */
  says: string;
  look?: 'topic' | 'now';
};

/** Numbers to compare, as bars from the same line. All of them have the same scale: "most" is the number at the full width. */
export const bars = (most: number, ...all: Bar[]): Html =>
  html`<div class="d-bars">${all.map(({ label, value, says, look = 'topic' }) => html`<div class="d-bar d-${look}"><span class="d-label">${label}</span><span class="d-bar-value">${says}</span><svg class="d-bar-line" width="100%" height="8" aria-hidden="true" focusable="false"><rect class="d-bar-rail" width="100%" height="8" rx="4"/><rect class="d-bar-fill" width="${Math.min(100, (100 * value) / most).toFixed(2)}%" height="8" rx="4"/></svg></div>`)}</div>`;

/** The window of a browser, with its address. Inside is a small page that looks real. */
export const screen = (address: string, ...inside: Html[]): Html =>
  html`<div class="d-screen"><span class="d-screen-address">${address}</span><div class="d-screen-page">${inside}</div></div>`;

const drawArrow = (looks: string, label: string): Html =>
  html`<div class="d-arrow ${looks}">${label && html`<span class="d-arrow-label">${label}</span>`}<svg class="d-arrow-line" viewBox="0 0 40 12" aria-hidden="true" focusable="false"><path d="M1 6h36"/><path d="m32 1.5 5 4.5-5 4.5"/></svg></div>`;

/** An arrow to the next thing. It points down, or to the right inside a wide flow. */
export const arrow = (label = '', look: Look = 'quiet'): Html => drawArrow(`d-${look}`, label);

/** The way back, for example an answer. It points up, or to the left inside a wide flow. */
export const arrowBack = (label = '', look: Look = 'quiet'): Html => drawArrow(`d-${look} d-back`, label);

/** Steps from top to bottom, on every screen. */
export const column = (...items: Html[]): Html => html`<div class="d-column">${items}</div>`;

/** Steps from left to right. On a phone they go from top to bottom. */
export const flow = (...items: Html[]): Html => html`<div class="d-column d-flow">${items}</div>`;

/** Things next to each other, always with the same width. */
export const row = (...items: Html[]): Html => html`<div class="d-row">${items}</div>`;

/** Things of the same kind. They go to a new line when there is no more room. */
export const group = (...items: Html[]): Html => html`<div class="d-group">${items}</div>`;

/** Things on top of each other, like the layers of an image. */
export const stack = (...items: Html[]): Html => html`<div class="d-stack">${items}</div>`;

/** Parts below each other that need no arrow, for example because their names have numbers. */
export const parts = (...items: Html[]): Html => html`<div class="d-parts">${items}</div>`;

/** A name above a part of the drawing. */
export const part = (title: string, ...items: Html[]): Html =>
  html`<div class="d-part"><span class="d-part-title">${title}</span>${items}</div>`;

/**
 * A still drawing in the text. The words under it say the same as the drawing.
 * When the text right below says it already, the words are only there for a screen reader.
 */
export const figure = (drawing: Html, words: string | Html, { textSaysIt = false } = {}): Html =>
  html`<figure class="drawing"><div class="d-stage">${drawing}</div><figcaption${textSaysIt && raw(' class="visually-hidden"')}>${words}</figcaption></figure>`;

// --- Drawings that you can play with -----------------------------------------
//
//   seeIt      the reader changes something, and sees what happens
//   sequence   things happen one after the other. The reader plays them, or goes one step forward or back

/** A button. Each tap does something: "Send", "Build an image". With "on", it is a switch that is on or off. */
export type Action<State> = {
  label: string;
  /** What happens after a tap: the old state goes in, the new state comes out. */
  tap: (state: State) => State;
  /** For a switch, or for one of the answers of a choice: is this on at this moment? */
  on?: (state: State) => boolean;
};

/** One question, with its answers next to each other. One of them is chosen. */
export type Choice<State> = { ask: string; choose: Action<State>[] };

/** A line to move, for everything that has more and less: the day, the width of a screen, the number of copies. */
export type Slider<State> = {
  ask: string;
  from: number;
  to: number;
  at: (state: State) => number;
  /** The value in words, like "768 px". */
  says: (state: State) => string;
  move: (state: State, to: number) => State;
};

/** A field to type in. "tries" are good examples to tap on, so nobody has to type on a phone. With [], a choice under the drawing has them. */
export type Field<State> = {
  ask: string;
  text: (state: State) => string;
  type: (state: State, text: string) => State;
  /** What the Enter key does, for a line that must be sent or run first. A box to tap on does the same. */
  enter?: (state: State) => State;
  tries: string[];
};

export type Control<State> = Action<State> | Choice<State> | Slider<State> | Field<State>;

export const isAction = <State>(control: Control<State>): control is Action<State> => 'tap' in control;
export const isChoice = <State>(control: Control<State>): control is Choice<State> => 'choose' in control;
export const isSlider = <State>(control: Control<State>): control is Slider<State> => 'move' in control;
export const isField = <State>(control: Control<State>): control is Field<State> => 'type' in control;

/** Everything in the controls that is a button, in the order of the page. The page and the player both count this way. */
export const buttonsOf = <State>(controls: Control<State>[]): Action<State>[] => [
  ...controls.filter(isField).flatMap((field) => field.tries.map((line) => ({ label: line, tap: (state: State) => field.type(state, line) }))),
  ...controls.filter((control) => !isField(control)).flatMap((control) => (isChoice(control) ? control.choose : isAction(control) ? [control] : [])),
];

/**
 * A drawing to play with. It has a start state, a drawing of a state, one or two sentences about it, and the controls.
 * The build draws the start state, so the page says something without JavaScript.
 * The same state always gives the same drawing. So "Start again" works, and the tests can try everything.
 */
export type SeeIt<State> = {
  /** One or two words that say what the reader does: "Type it", "Switch", "Slider", "Build it", "Break it", "Find it". */
  kind: string;
  title: string;
  start: State;
  draw: (state: State) => Html;
  words: (state: State) => string;
  controls: Control<State>[];
  /** What happens after a tap on a box in the drawing. See tapBox. */
  taps?: Record<string, (state: State, value: string) => State>;
};

export const seeIt = <State>(drawing: SeeIt<State>): SeeIt<State> => drawing;

type Step = {
  /** What happens, in a few words: "The shell looks for the program". */
  name: string;
  /** The whole drawing at this moment. Things that stay keep their place, and what happens now has the accent colour. */
  drawing: Html;
  /** One or two sentences about this step. */
  words: string;
};

/**
 * A sequence. The page adds everything else: the buttons, the number of each step, and the time to read it.
 * A box with a "key" travels from its place in one step to its place in the next one.
 */
export type Sequence = { title: string; steps: Step[] };

export const sequence = (drawing: Sequence): Sequence => drawing;

export const isSequence = (drawing: SeeIt<any> | Sequence): drawing is Sequence => 'steps' in drawing;

/** What a lesson brings in "drawings": a still drawing, or one to play with. "::drawing name" shows both. */
export type Drawing = (() => Html) | SeeIt<any> | Sequence;
