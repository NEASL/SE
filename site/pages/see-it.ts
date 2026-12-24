// "See it", the box where the reader plays, in its two forms. What happens after a tap is in site/viz/player.ts.

import { html, type Html } from '../html.ts';
import { icon } from '../icons/icons.ts';
import type { SeeIt, Sequence } from '../viz/kit.ts';

const startAgain = html`<button class="button see-it-again" type="button" data-again>${icon('again', 'icon-small')}Start again</button>`;

/** The reader changes something. The first drawing and its words are there without JavaScript. */
export const seeItBox = ({ kind, title, start, draw, words, controls }: SeeIt<any>, script: string): Html => html`<div class="see-it" data-see-it="${script}">
<p class="see-it-kind">${kind}</p>
<h3>${title}</h3>
<div class="d-stage">${draw(start)}</div>
<p class="see-it-words" aria-live="polite">${words(start)}</p>
<div class="see-it-controls needs-js" role="group" aria-label="Play with the drawing">
${controls.map((control) => html`<button class="button" type="button" data-control${control.on ? html` aria-pressed="${control.on(start)}"` : ''}>${control.label}</button>`)}
${startAgain}
</div>
</div>`;

/** After reading the words, the eyes need a moment for the drawing. */
const SECONDS_TO_LOOK = 2;

const secondsFor = (text: string, wordsPerMinute: number): number =>
  Math.ceil((text.split(/\s+/).length / wordsPerMinute) * 60) + SECONDS_TO_LOOK;

/** Things happen one after the other. All steps are in the page, so they are also there on paper and without JavaScript. */
export const sequenceBox = ({ title, steps }: Sequence, wordsPerMinute: number): Html => html`<div class="see-it" data-sequence>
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
