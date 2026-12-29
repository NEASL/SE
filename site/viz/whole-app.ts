// The picture of the whole app, in "How it connects" of every lesson.
// It is always the same, so after a few lessons the reader knows it by heart. Only the place of the lesson has a colour.
//
//   on the left    the way of an order, from the guest to the data
//   on the right   the way of a change, from your computer to the server
//
// The names stand in STOPS in site/names.ts, and the place of a lesson stands in content/topics.yml: "stands: [image, server]".
// The lesson "Architecture in one picture" explains it, and there the reader can take its parts away. So "drawApp" is on its own.

import { html, type Html } from '../html.ts';
import { STOPS } from '../names.ts';
import type { Stop } from '../types.ts';
import { arrow, arrowBack, box, figure, part } from './kit.ts';

const inWords = new Intl.ListFormat('en-GB', { type: 'conjunction' });

type StopId = keyof typeof STOPS;

/** The drawing itself. "stop" says what one part looks like, and "server" is the box around three of them, with its name. */
export const drawApp = (stop: (id: StopId) => Html, server: { look: 'topic' | 'quiet' | 'dashed'; name: Html }): Html => html`<div class="d-app">
<div class="d-app-ways">
${part('The way of an order', box({ label: 'Guest', note: 'taps on a drink' }), arrow(), stop('page'), arrow(), stop('request'), arrow())}
${part('The way of a change', stop('computer'), arrow(), stop('git'), arrow(), stop('tests'), arrow())}
</div>
<div class="d-box d-app-server d-${server.look}">
${stop('service')}${arrowBack()}${stop('image')}
${arrow()}
${stop('data')}<div class="d-app-name">${server.name}</div>
</div>
</div>`;

export function wholeApp(stands: Stop[]): Html {
  const look = (id: Stop) => (stands.includes('all') || stands.includes(id) ? 'topic' : 'quiet');
  const drawing = drawApp((id) => box({ label: STOPS[id].name, note: STOPS[id].does, look: look(id) }), {
    look: look('server'),
    name: html`<span class="d-label">${STOPS.server.name}</span><span class="d-note">${STOPS.server.does}</span>`,
  });
  const here = stands.includes('all') ? 'the whole app' : inWords.format(stands.map((id) => STOPS[id as StopId].name));
  return figure(drawing, html`An order goes down on the left, and a change goes down on the right. You are here: <strong>${here}</strong>.`);
}
