// The map: what happens when the reader chooses a topic, an area or the list.
//
// The other parts of the map:
//   map-view.ts     which part of the map is on the screen
//   map-draw.ts     puts everything in its place
//   map-names.ts    finds a place for every name, so that no name covers another one
//   map-move.ts     fingers, mouse, trackpad and keyboard

import { mapCard, type MapTopic } from '../pages/map.ts';
import { FILTER_EVENT } from './lists.ts';
import { arrangeAgain, buttonOf, isShown, level, lightUp, measureAgain, selected, topicOf } from './map-draw.ts';
import { distance, onStage, wasDragged, ZOOM_STEP } from './map-move.ts';
import { FAR, find, fit, measure, openSpace, partAround, size, stage, topics, travelTo, view, viewOn, zoomAt } from './map-view.ts';
import { getMarks, onMarks } from './progress.ts';

const card = find('[data-map-card]');

// --- Choosing a topic --------------------------------------------------------

const fillCard = (topic: MapTopic): void => { card.innerHTML = mapCard(topic, topics, getMarks()[topic.id]).html; };

/** Lights up a topic and its lines, and opens its card. Without a topic, it closes the card. */
function select(topic: MapTopic | undefined, { goThere = false } = {}): void {
  if (!topic && selected && card.contains(document.activeElement)) buttonOf.get(selected.id)!.focus();
  lightUp(topic);
  card.hidden = !topic;
  if (topic) fillCard(topic);
  // The address remembers the topic, so Back from a lesson comes back to it.
  history.replaceState('map', '', topic ? `#${topic.id}` : location.pathname);
  if (topic) bringIntoView(topic, goThere);
}

/** Moves the map when something covers the topic, or when the reader came from somewhere else. */
function bringIntoView(topic: MapTopic, always: boolean): void {
  const [x, y] = topic.place;
  const space = openSpace();
  const onScreen = { x: (x - view.x) * view.zoom + size.width / 2, y: (y - view.y) * view.zoom + size.height / 2 };
  const air = 40; // room for the name
  const isInside = onScreen.x > space.left + air && onScreen.x < space.right - air && onScreen.y > space.top + air && onScreen.y < space.bottom - air;
  if (isInside && !always) return;
  travelTo(viewOn({ left: x, top: y, right: x, bottom: y }, always ? Math.max(view.zoom, 1) : view.zoom));
}

/** From far away, a tap on an area goes to its topics. */
function goToArea(area: string): void {
  const target = fit(partAround(topics.filter((topic) => topic.area === area)));
  travelTo({ ...target, zoom: Math.max(target.zoom, FAR * 1.2) });
}

/** The last tap on the map, and what the map looked like before it. */
let lastTap = { x: 0, y: 0, time: -Infinity, selected, view };

// A double tap zooms in. The first tap may have opened the card, right under the finger.
// So the whole map looks at the second tap before a button in the card can get it.
find('[data-map]').addEventListener('click', (event) => {
  const tap = onStage(event);
  const isKeyboard = event.detail === 0;
  if (isKeyboard || wasDragged || event.timeStamp - lastTap.time > 300 || distance(tap, lastTap) > 30) return;
  event.preventDefault();
  event.stopPropagation();
  lastTap.time = -Infinity;
  if (selected !== lastTap.selected) select(lastTap.selected);
  travelTo(zoomAt(lastTap.view.zoom * ZOOM_STEP, tap, lastTap.view));
}, { capture: true });

stage.addEventListener('click', (event) => {
  const isKeyboard = event.detail === 0;
  if (wasDragged && !isKeyboard) return;
  lastTap = { ...onStage(event), time: event.timeStamp, selected, view };

  const target = event.target as Element;
  const topic = topicOf.get(target.closest<HTMLElement>('.map-topic')?.dataset.topic ?? '');
  const area = target.closest<HTMLElement>('[data-area]')?.dataset.area;
  if (topic) {
    select(topic === selected && !isKeyboard ? undefined : topic);
    if (isKeyboard) card.querySelector('h2')!.focus();
  } else if (area && level === 'far') {
    goToArea(area);
  } else if (selected) {
    select(undefined);
  }
});

card.addEventListener('click', (event) => {
  const target = event.target as Element;
  if (target.closest('[data-close]')) return select(undefined);
  const id = target.closest<HTMLElement>('[data-go]')?.dataset.go;
  if (!id) return;
  select(topicOf.get(id), { goThere: true });
  card.querySelector('h2')!.focus();
});

addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && selected) select(undefined);
});

// With the Tab key you can reach a topic that is not on the screen. Then the map goes there.
stage.addEventListener('focusin', (event) => {
  const button = event.target as HTMLElement;
  const topic = topicOf.get(button.dataset.topic ?? '');
  if (topic && button.matches(':focus-visible')) bringIntoView(topic, false);
});

// --- The map as a list -------------------------------------------------------

const showsList = (): boolean => document.body.classList.contains('shows-list');

function showList(isList: boolean): void {
  if (isList === showsList()) return;
  document.body.classList.toggle('shows-list', isList);
  scrollTo(0, 0);
  measure();
}

find('[data-map-list-button]').addEventListener('click', () => {
  history.pushState('list', '', '#list');
  showList(true);
  find('[data-map-back]').focus();
});
find('[data-map-back]').addEventListener('click', () => {
  history.pushState('map', '', location.pathname);
  showList(false);
  find('[data-map-list-button]').focus();
});

/** The address says what to show: #list, a topic like #docker, or nothing. */
function followAddress(): void {
  const id = decodeURIComponent(location.hash.slice(1));
  // Inside the list, a link like #npm goes to that topic in the list. The map marks its own steps with "map".
  const isInList = showsList() && topicOf.has(id) && history.state !== 'map';
  if (id === 'list' || isInList) return showList(true);
  showList(false);
  const topic = topicOf.get(id);
  if (topic !== selected) select(topic, { goThere: true });
}
addEventListener('hashchange', followAddress);
addEventListener('popstate', followAddress);

// --- Start -------------------------------------------------------------------

new ResizeObserver(() => {
  measure();
  arrangeAgain();
}).observe(stage);
measure();

document.addEventListener(FILTER_EVENT, () => {
  if (selected && !isShown(selected)) select(undefined);
  arrangeAgain();
});
onMarks(() => {
  if (selected) fillCard(selected);
});
void document.fonts.ready.then(measureAgain);

history.replaceState(location.hash === '#list' ? 'list' : 'map', '');
if (location.hash) followAddress();
