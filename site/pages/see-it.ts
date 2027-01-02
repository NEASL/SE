// A drawing that the reader can play with, in its two forms. What happens after a tap is in site/viz/player.ts.

import { html, type Html } from '../html.ts';
import { icon } from '../icons/icons.ts';
import { isAction, isChoice, isField, isSequence, isSlider, type Action, type Choice, type Control, type Field, type SeeIt, type Sequence, type Slider } from '../viz/kit.ts';

const startAgain = html`<button class="button see-it-again" type="button" data-again>${icon('again', 'icon-small')}Start again</button>`;

// --- The reader changes something ----------------------------------------------

const buttons = (actions: Action<any>[], start: unknown): Html[] =>
  actions.map(({ label, on }) => html`<button class="button" type="button" data-control${on ? html` aria-pressed="${on(start)}"` : ''}>${label}</button>`);

const choiceGroup = ({ ask, choose }: Choice<any>, start: unknown): Html =>
  html`<div class="see-it-choice" role="group" aria-label="${ask}"><span class="see-it-ask">${ask}</span>${buttons(choose, start)}</div>`;

const slider = ({ ask, from, to, at, says }: Slider<any>, start: unknown): Html =>
  html`<label class="see-it-slider" data-slider><span class="see-it-ask">${ask}: <strong data-says>${says(start)}</strong></span><input type="range" min="${from}" max="${to}" value="${at(start)}" aria-valuetext="${says(start)}"></label>`;

/** A field stands above the drawing. So on a phone, the keyboard does not cover what happens. */
const field = ({ ask, text, tries }: Field<any>, start: unknown): Html => html`<div class="see-it-field needs-js">
<label class="field" data-field><span class="field-label">${ask}</span><span class="field-box"><input type="text" value="${text(start)}" maxlength="80" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done"></span></label>
${tries.length > 0 && html`<div class="see-it-tries" role="group" aria-label="Try one of these">${buttons(tries.map((label) => ({ label, tap: (state) => state })), start)}</div>`}
</div>`;

/** Buttons that follow each other stand together, two in a row. */
function controlsUnder(controls: Control<any>[], start: unknown): Html[] {
  const rows: Html[] = [];
  let together: Action<any>[] = [];
  const finish = () => {
    if (together.length > 0) rows.push(html`<div class="see-it-actions">${buttons(together, start)}</div>`);
    together = [];
  };
  for (const control of controls) {
    if (isAction(control)) {
      together.push(control);
      continue;
    }
    finish();
    if (isChoice(control)) rows.push(choiceGroup(control, start));
    if (isSlider(control)) rows.push(slider(control, start));
  }
  finish();
  return rows;
}

/**
 * The first drawing and its words are there without JavaScript.
 * The name says which drawing of the lesson this is. The one in "See it" has no name.
 */
const seeItBox = ({ kind, title, start, draw, words, controls }: SeeIt<any>, name: string): Html => html`<div class="see-it" data-see-it="${name}">
<p class="see-it-kind">${kind}</p>
<h3>${title}</h3>
${controls.filter(isField).map((control) => field(control, start))}
<div class="d-stage">${draw(start)}</div>
<p class="see-it-words" aria-live="polite">${words(start)}</p>
<div class="see-it-controls needs-js" role="group" aria-label="Play with the drawing">
${controlsUnder(controls, start)}
${startAgain}
</div>
</div>`;

// --- Things happen one after the other -------------------------------------------

/** After reading the words, the eyes need a moment for the drawing. */
const SECONDS_TO_LOOK = 2;

const secondsFor = (text: string, wordsPerMinute: number): number =>
  Math.ceil((text.split(/\s+/).length / wordsPerMinute) * 60) + SECONDS_TO_LOOK;

/** All steps are in the page, so they are also there on paper and without JavaScript. */
const sequenceBox = ({ title, steps }: Sequence, wordsPerMinute: number): Html => html`<div class="see-it" data-sequence>
<p class="see-it-kind">Steps</p>
<h3>${title}</h3>
<ol class="steps">
${steps.map(({ name, drawing, words }, index) => html`<li class="step" data-seconds="${secondsFor(`${name} ${words}`, wordsPerMinute)}"${index === 0 ? html` aria-current="step"` : ''}>
<div class="d-stage">${drawing}</div>
<p class="step-words"><span class="see-it-kind">Step ${index + 1} of ${steps.length}</span> <strong>${name}.</strong> ${words}</p>
</li>`)}
</ol>
<p class="visually-hidden" aria-live="polite" data-spoken></p>
<div class="see-it-controls needs-js" role="group" aria-label="Play the steps">
<button class="button" type="button" data-back aria-disabled="true">${icon('back', 'icon-small')}Back</button>
<button class="button" type="button" data-play><span class="when-still">${icon('play', 'icon-small')}Play</span><span class="when-playing">${icon('pause', 'icon-small')}Pause</span></button>
<button class="button" type="button" data-next>Next${icon('next', 'icon-small')}</button>
${startAgain}
</div>
</div>`;

/** The box for a drawing to play with. The one in "See it" has no name, and the others have the name from "::drawing name". */
export const playBox = (drawing: SeeIt<any> | Sequence, wordsPerMinute: number, name = ''): Html =>
  isSequence(drawing) ? sequenceBox(drawing, wordsPerMinute) : seeItBox(drawing, name);
