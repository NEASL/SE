// The picture of the whole app, in "How it connects" of every lesson.
// It is always the same, so after a few lessons the reader knows it by heart. Only the place of the lesson has a colour.
//
//   on the left    the way of an order, from the guest to the data
//   on the right   the way of a change, from your computer to the server
//
// The names stand in STOPS in site/names.ts, and the place of a lesson stands in content/topics.yml: "stands: [image, server]".

import { html, type Html } from '../html.ts';
import { STOPS } from '../names.ts';
import type { Stop } from '../types.ts';
import { arrow, arrowBack, box, figure, part } from './kit.ts';

const inWords = new Intl.ListFormat('en-GB', { type: 'conjunction' });

export function wholeApp(stands: Stop[]): Html {
  const isHere = (id: Stop) => stands.includes('all') || stands.includes(id);
  const look = (id: Stop) => (isHere(id) ? 'topic' : 'quiet');
  const stop = (id: keyof typeof STOPS) => box({ label: STOPS[id].name, note: STOPS[id].does, look: look(id) });

  const drawing = html`<div class="d-app">
<div class="d-app-ways">
${part('The way of an order', box({ label: 'Guest', note: 'taps on a drink' }), arrow(), stop('page'), arrow(), stop('request'), arrow())}
${part('The way of a change', stop('computer'), arrow(), stop('git'), arrow(), stop('tests'), arrow())}
</div>
<div class="d-box d-app-server d-${look('server')}">
${stop('service')}${arrowBack()}${stop('image')}
${arrow()}
${stop('data')}<div class="d-app-name"><span class="d-label">${STOPS.server.name}</span><span class="d-note">${STOPS.server.does}</span></div>
</div>
</div>`;
  const here = stands.includes('all') ? 'the whole app' : inWords.format(stands.map((id) => STOPS[id as keyof typeof STOPS].name));
  return figure(drawing, html`An order goes down on the left, and a change goes down on the right. You are here: <strong>${here}</strong>.`);
}
