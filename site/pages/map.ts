// Map: the big picture. The build writes the shapes, the names and the list.
// site/scripts/map.ts puts everything in its place and makes it move.

import { html, raw, type Html } from '../html.ts';
import { icon, mark, type MarkName } from '../icons/icons.ts';
import { CONNECTIONS, KINDS, STATES, TABS, TRACKS } from '../names.ts';
import type { Area, Topic } from '../types.ts';
import { eyebrow, filters, markName, stateWord, type Progress, type TopicView } from './parts.ts';

type Point = [number, number];

/** How far the soft shape of an area goes around its topics. */
export const SHAPE_ROOM = 62;

/** The smallest shape around a group of points, like an elastic band around pins. */
export function band(points: Point[]): Point[] {
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (sorted.length < 3) return sorted;
  const turn = (o: Point, a: Point, b: Point) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list: Point[]): Point[] => {
    const result: Point[] = [];
    for (const point of list) {
      while (result.length > 1 && turn(result.at(-2)!, result.at(-1)!, point) <= 0) result.pop();
      result.push(point);
    }
    return result.slice(0, -1);
  };
  return [...half(sorted), ...half(sorted.reverse())];
}

const areaShape = (area: Area, topics: Topic[]): Html => {
  const corners = band(topics.map((topic) => topic.place));
  // A very thick line with round corners makes the shape soft. A line needs two points, also when there is one topic.
  const points = [...corners, corners[0]!.map((number) => number + 0.1)].map((point) => point.join(',')).join(' ');
  return html`<polygon class="map-shape area-${area.id}" data-area="${area.id}" points="${points}" stroke-width="${SHAPE_ROOM * 2}"/>`;
};

const MARKS: Record<MarkName, string> = { ...TRACKS, ...STATES };

const legend = html`<details class="map-legend">
<summary>Legend</summary>
<ul>
${Object.entries(MARKS).map(([name, words]) => html`<li>${mark(name as MarkName)}${words}</li>`)}
<li><svg class="map-legend-line" viewBox="0 0 24 11" aria-hidden="true"><path d="M1 5.5h20M17 2l4 3.5L17 9"/></svg>Learn this first</li>
<li><svg class="map-legend-line map-legend-thin" viewBox="0 0 24 11" aria-hidden="true"><path d="M1 5.5h22"/></svg>Work together</li>
</ul>
<p>The colour says the area.</p>
</details>`;

/** One topic in the list, with all its connections in words. */
function listItem(topic: Topic, view: TopicView, all: Topic[]): Html {
  const link = (id: string) => html`<a href="#${id}">${all.find((item) => item.id === id)!.title}</a>`;
  const after = all.filter((item) => item.needs.includes(topic.id));
  const together = [
    ...topic.related.map((item) => ({ id: item.to, why: item.why })),
    ...all.flatMap((other) => other.related.filter((item) => item.to === topic.id).map((item) => ({ id: other.id, why: item.why }))),
  ];
  const commaList = (ids: string[]) => ids.map((id, index) => html`${index > 0 && ', '}${link(id)}`);
  return html`<li class="map-item area-${topic.area}" id="${topic.id}" data-topic="${topic.id}" data-track="${topic.track}" tabindex="-1">
<h3>${topic.title}</h3>
<p>${topic.short}.</p>
<p class="row-meta"><span class="state">${mark(markName(view))}<span data-state-word>${stateWord(view)}</span></span><span>${KINDS.level} ${topic.level}</span></p>
<dl>
${topic.needs.length > 0 && html`<div><dt>${CONNECTIONS['learn-first']}</dt><dd>${commaList(topic.needs)}</dd></div>`}
${after.length > 0 && html`<div><dt>${CONNECTIONS['comes-after']}</dt><dd>${commaList(after.map((item) => item.id))}</dd></div>`}
${together.map(({ id, why }) => html`<div><dt>${CONNECTIONS['works-together-with']}</dt><dd>${link(id)}. ${why}.</dd></div>`)}
</dl>
${view.address && html`<p><a href="${view.address}">Open the lesson</a></p>`}
</li>`;
}

/** What the script of the map needs to know about a topic. */
export type MapTopic = TopicView & Pick<Topic, 'place' | 'needs' | 'related'>;

/** The small card about one topic. It opens after a tap. */
export function mapCard(topic: MapTopic, all: MapTopic[], progress: Progress | undefined): Html {
  const link = (id: string) => html`<button class="link" type="button" data-go="${id}">${all.find((item) => item.id === id)!.title}</button>`;
  return html`<button class="map-card-close" type="button" data-close aria-label="Close">${icon('cross', 'icon-small')}</button>
${eyebrow(topic.area, topic.areaName, `${KINDS.level} ${topic.level}`)}
<h2 tabindex="-1">${topic.title}</h2>
<p class="map-card-short">${topic.short}.</p>
${topic.needs.length > 0 && html`<p class="map-card-first"><span>${CONNECTIONS['learn-first']}:</span> ${topic.needs.map((id, index) => html`${index > 0 && ', '}${link(id)}`)}</p>`}
<p class="area-${topic.area}"><span class="state">${mark(markName(topic, progress))}${stateWord(topic, progress)}</span></p>
${topic.address && html`<p class="map-card-open"><a class="button button-main" href="${topic.address}">Open the lesson</a></p>`}`;
}

export function mapPage(areas: Area[], topics: Topic[], views: TopicView[]): Html {
  const viewOf = (topic: Topic) => views.find((view) => view.id === topic.id)!;
  const used = areas.filter((area) => topics.some((topic) => topic.area === area.id));
  const own = (area: Area) => topics.filter((topic) => topic.area === area.id);
  const data: MapTopic[] = topics.map((topic) => ({ ...viewOf(topic), place: topic.place, needs: topic.needs, related: topic.related }));

  return html`<h1 class="visually-hidden" tabindex="-1">${TABS.map}</h1>
<div class="map needs-js" data-map>
<div class="map-top">${filters}<button class="button map-to-list" type="button" data-map-list-button>${icon('list', 'icon-small')}As a list</button></div>
<div class="map-stage" data-map-stage role="group" aria-label="Map of all topics. Arrow keys move it, plus and minus zoom. The button As a list shows the same in words.">
<svg class="map-drawing" aria-hidden="true" focusable="false">
<g data-map-shapes>${used.map((area) => areaShape(area, own(area)))}</g>
<g data-map-lines>
<path class="map-line map-line-thin" data-lines="related"/>
<path class="map-line" data-lines="needs"/>
<path class="map-line map-line-lit map-line-thin" data-lines="related-lit"/>
<path class="map-line map-line-lit" data-lines="needs-lit"/>
</g>
</svg>
<div class="map-layer" data-map-layer>
<div data-map-words aria-hidden="true"></div>
${used.map((area) => html`<button class="map-area area-${area.id}" type="button" data-area="${area.id}">${area.name}</button>`)}
${topics.map((topic) => html`<button class="map-topic area-${topic.area}" type="button" data-topic="${topic.id}" data-track="${topic.track}" aria-pressed="false">${mark(markName(viewOf(topic)))}<span class="map-label"><span class="map-name">${topic.title}</span><span class="map-short">${topic.short}</span></span></button>`)}
</div>
</div>
<div class="map-bottom">
${legend}
<div class="map-buttons" role="group" aria-label="Zoom">
<button class="round-button" type="button" data-zoom="in" aria-label="Zoom in">${icon('plus', 'icon-small')}</button>
<button class="round-button" type="button" data-zoom="out" aria-label="Zoom out">${icon('minus', 'icon-small')}</button>
<button class="round-button" type="button" data-zoom="all" aria-label="Show all">${icon('fit', 'icon-small')}</button>
</div>
<aside class="map-card" data-map-card aria-live="polite" hidden></aside>
</div>
</div>
<div class="map-list" data-map-list>
<p class="needs-js"><button class="button" type="button" data-map-back>${icon('map', 'icon-small')}Show the map</button></p>
<h2 class="title">The map as a list</h2>
<p class="lead">Every topic with its connections, in the order of the path.</p>
${used.map((area) => html`<section class="area-${area.id}"><h2 class="heading map-list-area">${icon(viewOf(own(area)[0]!).areaIcon)}${area.name}</h2><ul class="map-items">${own(area).map((topic) => listItem(topic, viewOf(topic), topics))}</ul></section>`)}
</div>
<script type="application/json" id="map-data">${raw(JSON.stringify(data).replaceAll('<', '\\u003c'))}</script>`;
}
