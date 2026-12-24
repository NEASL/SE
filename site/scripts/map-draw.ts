// Draws the map: puts every mark, name, line and word in its place for the zoom of this moment.
//
// Moving the map is cheap: everything goes to the left or the right together.
// Zooming is more work: the names keep their size, so each one needs a new place.

import { band, SHAPE_ROOM, type MapTopic } from '../pages/map.ts';
import { placeAreaName, placeNames, placeWord, stepAside, type Box, type Line, type Name, type Point, type Side } from './map-names.ts';
import { CLOSE, FAR, find, onShow, redraw, size, stage, startPart, topics, view } from './map-view.ts';

type Link = { from: MapTopic; to: MapTopic; kind: 'needs' | 'related'; word?: HTMLElement };
type Label = { element: HTMLElement; width: number; height: number; lineHeight: number };

const layer = find('[data-map-layer]');
const shapes = find<SVGGElement>('[data-map-shapes]');
const lineGroup = find<SVGGElement>('[data-map-lines]');
const areaNames = [...stage.querySelectorAll<HTMLElement>('.map-area')];

export const topicOf = new Map(topics.map((topic) => [topic.id, topic]));
export const buttonOf = new Map([...stage.querySelectorAll<HTMLElement>('.map-topic')].map((button) => [button.dataset.topic!, button]));
export const isShown = (topic: MapTopic): boolean => !buttonOf.get(topic.id)!.hidden;

const links: Link[] = topics.flatMap((topic) => [
  ...topic.needs.map((id): Link => ({ kind: 'needs', from: topicOf.get(id)!, to: topic })),
  ...topic.related.map((related): Link => ({ kind: 'related', from: topic, to: topicOf.get(related.to)!, word: newWord(related.word) })),
]);

function newWord(text: string): HTMLElement {
  const word = document.createElement('span');
  word.className = 'map-word';
  word.textContent = text;
  find('[data-map-words]').append(word);
  return word;
}

/** The chosen topic. Its own lines are lit, and the rest is quiet. */
export let selected: MapTopic | undefined;

export function lightUp(topic: MapTopic | undefined): void {
  selected = topic;
  const near = new Set(links.flatMap((link) => (link.from === topic ? [link.to] : link.to === topic ? [link.from] : [])));
  stage.classList.toggle('is-quiet', topic !== undefined);
  for (const [id, button] of buttonOf) {
    const own = topicOf.get(id)!;
    button.setAttribute('aria-pressed', String(own === topic));
    button.classList.toggle('is-lit', own === topic || near.has(own));
  }
  arrangeAgain();
}

// --- One frame ---------------------------------------------------------------

let drawnZoom = 0;
/** What you see at this zoom: only areas, also the topics, or also what they mean. */
export let level: 'far' | 'middle' | 'close' | undefined;
const lastSides = new Map<string, Side>();

onShow(() => {
  if (view.zoom !== drawnZoom) arrange();
  const x = Math.round(size.width / 2 - view.x * view.zoom);
  const y = Math.round(size.height / 2 - view.y * view.zoom);
  shapes.setAttribute('transform', `translate(${x} ${y}) scale(${view.zoom})`);
  lineGroup.setAttribute('transform', `translate(${x} ${y})`);
  layer.style.transform = `translate(${x}px, ${y}px)`;
});

/** Finds all places again, also when the zoom is the same. */
export function arrangeAgain(): void {
  drawnZoom = 0;
  redraw();
}

/** The same, but names can have another size now. Happens once, when the font is there. */
export function measureAgain(): void {
  level = undefined;
  areaPlaces.clear();
  arrangeAgain();
}

const put = (element: HTMLElement, x: number, y: number): void => { element.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`; };
const place = ({ place: [x, y] }: MapTopic): Point => ({ x: x * view.zoom, y: y * view.zoom });
/** The room that a mark takes. A name may not come in there. */
const markBox = ({ x, y }: Point): Box => ({ left: x - 7, top: y - 7, right: x + 7, bottom: y + 7 });

function arrange(): void {
  drawnZoom = view.zoom;
  const next = drawnZoom < FAR ? 'far' : drawnZoom < CLOSE ? 'middle' : 'close';
  if (next !== level) changeLevel(next);

  const taken = arrangeAreas();
  if (level === 'far') return;
  const shown = topics.filter(isShown);
  for (const topic of shown) {
    const at = place(topic);
    put(buttonOf.get(topic.id)!, at.x, at.y);
    taken.push(markBox(at));
  }
  const lines = arrangeLines();
  arrangeNames(shown, lines.map(({ line }) => line), taken);
  for (const { link, line, isLit } of lines) {
    if (!link.word) continue;
    const box = (level === 'close' || isLit) && placeWord(line, link.word.offsetWidth, link.word.offsetHeight, taken);
    link.word.classList.toggle('has-no-room', !box);
    link.word.classList.toggle('is-lit', isLit);
    if (box) put(link.word, box.left, box.top);
  }
}

function changeLevel(next: NonNullable<typeof level>): void {
  level = next;
  stage.classList.toggle('is-far', level === 'far');
  stage.classList.toggle('is-close', level === 'close');
  lastSides.clear();
  for (const name of areaNames) (name as HTMLButtonElement).disabled = level !== 'far'; // only far away, a tap on an area does something
  if (level !== 'far') measureLabels();
}

// --- Names of areas ----------------------------------------------------------

/** The search for a good place takes a moment. So it runs once for each of these zooms. */
const AREA_STEPS = [1, 0.7, 0.55, FAR];
const areaPlaces = new Map<number, Map<string, Point>>();
const ownTopics = (area: string): MapTopic[] => topics.filter((topic) => topic.area === area);

function findAreaPlaces(zoom: number): Map<string, Point> {
  const at = ([x, y]: [number, number]): Point => ({ x: x * zoom, y: y * zoom });
  const marks = topics.map((topic) => markBox(at(topic.place)));
  const lines = links.map((link) => ({ from: at(link.from.place), to: at(link.to.place) }));
  return new Map(areaNames.map((name) => {
    const shape = band(ownTopics(name.dataset.area!).map((topic) => topic.place)).map(at);
    const { x, y } = placeAreaName(shape, SHAPE_ROOM * zoom, name.offsetWidth, name.offsetHeight, marks, lines);
    return [name.dataset.area!, { x: x / zoom, y: y / zoom }];
  }));
}

/** Where the middle of the name belongs. Far away: in the middle of the topics. Nearer: where it covers no mark. */
function areaPlace(area: string): Point {
  if (level === 'far') {
    const places = ownTopics(area).map((topic) => topic.place);
    const average = (axis: 0 | 1) => places.reduce((sum, place) => sum + place[axis], 0) / places.length;
    return { x: average(0), y: average(1) };
  }
  const step = AREA_STEPS.find((zoom) => zoom <= view.zoom)!;
  if (!areaPlaces.has(step)) areaPlaces.set(step, findAreaPlaces(step));
  return areaPlaces.get(step)!.get(area)!;
}

function arrangeAreas(): Box[] {
  const shown: { name: HTMLElement; box: Box }[] = [];
  for (const name of areaNames) {
    const area = name.dataset.area!;
    const isEmpty = !ownTopics(area).some(isShown); // the filter hides every topic of this area
    name.hidden = isEmpty;
    shapes.querySelector(`[data-area="${area}"]`)!.toggleAttribute('hidden', isEmpty);
    if (isEmpty) continue;
    const middle = areaPlace(area);
    const [left, top] = [middle.x * view.zoom - name.offsetWidth / 2, middle.y * view.zoom - name.offsetHeight / 2];
    shown.push({ name, box: { left, top, right: left + name.offsetWidth, bottom: top + name.offsetHeight } });
  }
  const boxes = shown.map(({ box }) => box);
  if (level === 'far') stepAside(boxes);
  for (const { name, box } of shown) put(name, box.left, box.top);
  return boxes;
}

// --- Lines -------------------------------------------------------------------

/** Draws all lines that have a topic at both ends. */
function arrangeLines(): { link: Link; line: Line; isLit: boolean }[] {
  const paths = { needs: '', related: '', 'needs-lit': '', 'related-lit': '' };
  const drawn = [];
  for (const link of links) {
    if (!isShown(link.from) || !isShown(link.to)) continue;
    const line = { from: place(link.from), to: place(link.to) };
    const isLit = selected !== undefined && (link.from === selected || link.to === selected);
    paths[`${link.kind}${isLit ? '-lit' : ''}`] += linePath(line, link.kind === 'needs');
    drawn.push({ link, line, isLit });
  }
  for (const [name, path] of Object.entries(paths)) lineGroup.querySelector(`[data-lines="${name}"]`)!.setAttribute('d', path);
  return drawn;
}

/** A line from mark to mark. "Learn this first" gets an arrow at its end. */
function linePath({ from, to }: Line, hasArrow: boolean): string {
  const length = Math.hypot(to.x - from.x, to.y - from.y);
  const [x, y] = [(to.x - from.x) / length, (to.y - from.y) / length];
  const [gap, head] = [10, 6];
  if (length < 2 * gap + head) return '';
  const end = { x: to.x - x * gap, y: to.y - y * gap };
  const wing = (side: 1 | -1) => `${(end.x - head * x + side * head * 0.6 * y).toFixed(1)} ${(end.y - head * y - side * head * 0.6 * x).toFixed(1)}`;
  const tip = `${end.x.toFixed(1)} ${end.y.toFixed(1)}`;
  return `M${(from.x + x * gap).toFixed(1)} ${(from.y + y * gap).toFixed(1)}L${tip}${hasArrow ? `M${wing(1)}L${tip}L${wing(-1)}` : ''}`;
}

// --- Names of topics ---------------------------------------------------------

const labels = new Map<string, Label>();

/** Makes the box of each name as small as its text. On its own, a browser leaves empty space next to a wrapped text. */
function measureLabels(): void {
  const elements = topics.map((topic) => buttonOf.get(topic.id)!.querySelector<HTMLElement>('.map-label')!);
  elements.forEach((element) => { element.style.width = ''; });
  const widths = elements.map((element) => Math.max(...[...element.children].map(textWidth)));
  elements.forEach((element, index) => { element.style.width = `${Math.ceil(widths[index]!) + 1}px`; });
  elements.forEach((element, index) => {
    const lineHeight = parseFloat(getComputedStyle(element.firstElementChild!).lineHeight);
    labels.set(topics[index]!.id, { element, width: element.offsetWidth, height: element.offsetHeight, lineHeight });
  });
}

function textWidth(element: Element): number {
  const range = document.createRange();
  range.selectNodeContents(element);
  return range.getBoundingClientRect().width;
}

/** A topic with a lesson is more important than one without, and Now is more important than Later. */
function importance(topic: MapTopic): number {
  const own = links.filter((link) => link.from === topic || link.to === topic);
  const isNear = own.some((link) => link.from === selected || link.to === selected);
  return (topic === selected ? 100 : 0) + (isNear ? 50 : 0) + (topic.address ? 10 : 0) + (topic.track === 'now' ? 4 : 0) + own.length / 2 - topic.level;
}

function arrangeNames(shown: MapTopic[], lines: Line[], taken: Box[]): void {
  const names = shown.map((topic): Name => {
    const { width, height, lineHeight } = labels.get(topic.id)!;
    return { id: topic.id, at: place(topic), width, height, lineHeight, importance: importance(topic), lastSide: lastSides.get(topic.id) };
  });
  const { left, top, right, bottom } = startPart;
  const limits = { left: left * view.zoom, top: top * view.zoom, right: right * view.zoom, bottom: bottom * view.zoom };
  const placed = placeNames(names, taken, lines, limits);
  for (const { id, at } of names) {
    const { element } = labels.get(id)!;
    const found = placed.get(id);
    element.classList.toggle('has-no-room', !found);
    if (!found) continue;
    lastSides.set(id, found.side);
    element.dataset.side = found.side;
    put(element, found.box.left - Math.round(at.x), found.box.top - Math.round(at.y));
  }
}
