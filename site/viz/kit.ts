// The kit of parts for every drawing on the site. All drawings use only these parts,
// so they look like one family.
//
//   box        a thing: a program, a machine, a file
//   box in box something runs inside something else
//   arrow      data or a request moves this way
//   dashed     optional, empty, or "instead of"
//   topic look the colour of the area: the topic of this lesson
//   now look   the accent colour: the one thing to look at right now
//
// A drawing is made of normal HTML, so text keeps its size and wraps on a small phone.

import { html, raw, type Html } from '../html.ts';

type Look = 'quiet' | 'topic' | 'now' | 'dashed';

type BoxOptions = {
  label: string;
  note?: string;
  look?: Look;
  inside?: Html | Html[] | false;
  /** A name for this box. With it, the box can move from one place to another. */
  key?: string;
  /** The key of the box where a new box comes from. */
  from?: string | undefined;
};

export function box({ label, note, look = 'quiet', inside, key, from }: BoxOptions): Html {
  const names = raw(`${key ? ` data-key="${key}"` : ''}${from ? ` data-from="${from}"` : ''}`);
  return html`<div class="d-box d-${look}"${names}><span class="d-label">${label}</span>${note && html`<span class="d-note">${note}</span>`}${inside && html`<div class="d-inside">${inside}</div>`}</div>`;
}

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

/** A name above a part of the drawing. */
export const part = (title: string, ...items: Html[]): Html =>
  html`<div class="d-part"><span class="d-part-title">${title}</span>${items}</div>`;

/**
 * A still drawing in the text. The words under it say the same as the drawing.
 * When the text right below says it already, the words are only there for a screen reader.
 */
export const figure = (drawing: Html, words: string, { textSaysIt = false } = {}): Html =>
  html`<figure class="drawing"><div class="d-stage">${drawing}</div><figcaption${textSaysIt && raw(' class="visually-hidden"')}>${words}</figcaption></figure>`;

// --- Drawings that you can play with -----------------------------------------
//
//   seeIt      the reader changes something, and sees what happens
//   sequence   things happen one after the other. The reader plays them, or goes one step forward or back

export type Kind = 'Switch' | 'Layers' | 'Slider' | 'Build it' | 'Break it';

export type Control<State> = {
  label: string;
  /** What happens after a tap: the old state goes in, the new state comes out. */
  tap: (state: State) => State;
  /** For a switch: is this the choice of this moment? */
  on?: (state: State) => boolean;
};

/**
 * One "See it" part. It has a start state, a drawing of a state, one or two sentences about it,
 * and the buttons. The build draws the start state, so the page says something without JavaScript.
 */
export type SeeIt<State> = {
  kind: Kind;
  title: string;
  start: State;
  draw: (state: State) => Html;
  words: (state: State) => string;
  controls: Control<State>[];
};

export const seeIt = <State>(drawing: SeeIt<State>): SeeIt<State> => drawing;

export type Step = {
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
