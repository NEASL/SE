// Which part of the map is on the screen. There are two kinds of places:
//   on the map      the numbers from content/topics.yml. They never change
//   on the screen   the same place after moving and zooming
// "view" is the link between them: the place of the map that is in the middle, and the zoom.

import { SHAPE_ROOM, type MapTopic } from '../pages/map.ts';
import type { Box, Point } from './map-names.ts';

export type View = Point & { zoom: number };

/** Below this zoom you see only the areas. */
export const FAR = 0.42;
/** From this zoom each topic also shows its meaning, and the lines get words. */
export const CLOSE = 1.4;
const MOST_ZOOM = 2.6;

export const find = <T extends Element = HTMLElement>(selector: string): T => document.querySelector<T>(selector)!;

export const stage = find('[data-map-stage]');
export const topics = JSON.parse(find('#map-data').textContent!) as MapTopic[];

const topBar = find('.map-top');
const bottomBar = find('.map-bottom');
const zoomButtons = find('.map-buttons');
const lessMotion = matchMedia('(prefers-reduced-motion: reduce)');

/** The part of the map around some topics, with room for their soft shape. */
export function partAround(some: MapTopic[]): Box {
  const xs = some.map((topic) => topic.place[0]);
  const ys = some.map((topic) => topic.place[1]);
  return {
    left: Math.min(...xs) - SHAPE_ROOM,
    top: Math.min(...ys) - SHAPE_ROOM,
    right: Math.max(...xs) + SHAPE_ROOM,
    bottom: Math.max(...ys) + SHAPE_ROOM,
  };
}

const wholeMap = partAround(topics);

export let view: View = { x: 0, y: 0, zoom: 1 };
export let size = { width: 0, height: 0 };
/** The part of the map that is on the screen at the start. Names stay inside it, so none is cut off. */
export let startPart: Box = wholeMap;
let leastZoom = FAR;
/** True until the reader moves the map. Until then, the whole map always fits the screen. */
let isUntouched = true;

// --- Which view is the right one? --------------------------------------------

const between = (value: number, least: number, most: number): number => Math.min(Math.max(value, least), most);
const width = (box: Box): number => box.right - box.left;
const height = (box: Box): number => box.bottom - box.top;
/** The biggest zoom that still shows the whole part. */
const biggestZoom = (part: Box, space: Box): number => Math.min(width(space) / width(part), height(space) / height(part));

/** The part of the screen that nothing covers: above the buttons, or left of them. The bigger one wins. */
export function openSpace(air = parseFloat(getComputedStyle(bottomBar).paddingBottom)): Box {
  const box = stage.getBoundingClientRect();
  const all = { left: air, top: topBar.getBoundingClientRect().bottom - box.top + air, right: size.width - air, bottom: size.height - air };
  const above = { ...all, bottom: bottomBar.getBoundingClientRect().top - box.top - air };
  const beside = { ...all, right: zoomButtons.getBoundingClientRect().left - box.left - air };
  return biggestZoom(wholeMap, above) > biggestZoom(wholeMap, beside) ? above : beside;
}

/** The view that puts a part of the map in the middle of the open space. */
export function viewOn(part: Box, zoom: number): View {
  const space = openSpace();
  return {
    zoom,
    x: (part.left + part.right) / 2 + (size.width - space.left - space.right) / 2 / zoom,
    y: (part.top + part.bottom) / 2 + (size.height - space.top - space.bottom) / 2 / zoom,
  };
}

/** The view that shows a part of the map as big as it fits, but not bigger than normal. */
export const fit = (part: Box): View => viewOn(part, Math.min(biggestZoom(part, openSpace()), 1));

/** Zooms, and keeps the place under the finger where it is. */
export function zoomAt(zoom: number, at: Point, from = view): View {
  const next = between(zoom, leastZoom, MOST_ZOOM);
  const share = 1 / from.zoom - 1 / next;
  return { zoom: next, x: from.x + (at.x - size.width / 2) * share, y: from.y + (at.y - size.height / 2) * share };
}

/** The map goes along with a finger that moves this many pixels. */
export const moved = (x: number, y: number, from = view): View => ({ ...from, x: from.x - x / from.zoom, y: from.y - y / from.zoom });

// --- Showing it --------------------------------------------------------------

let draw = (): void => {};
let frame = 0;
let travel = 0;

/** Says which function draws the map. */
export const onShow = (listener: () => void): void => { draw = listener; };

/** Draws the map again with the next frame of the screen. */
export function redraw(): void {
  frame ||= requestAnimationFrame(() => {
    frame = 0;
    draw();
  });
}

function change(next: View): void {
  view = {
    zoom: between(next.zoom, leastZoom, MOST_ZOOM),
    x: between(next.x, wholeMap.left, wholeMap.right),
    y: between(next.y, wholeMap.top, wholeMap.bottom),
  };
  redraw();
}

export const stopTravel = (): void => cancelAnimationFrame(travel);

/** Goes to a view at once. */
export function show(next: View): void {
  stopTravel();
  isUntouched = false;
  change(next);
}

/** Goes to a view in a calm way. When the device asks for less motion, it goes there at once. */
export function travelTo(target: View): void {
  if (lessMotion.matches) return show(target);
  stopTravel();
  isUntouched = false;

  const from = view;
  const zoomTo = between(target.zoom, leastZoom, MOST_ZOOM);
  const started = performance.now();
  const duration = parseFloat(getComputedStyle(stage).getPropertyValue('--motion-drawing'));
  const step = (now: number): void => {
    const time = between((now - started) / duration, 0, 1);
    const eased = 1 - (1 - time) ** 3;
    const zoom = from.zoom * (zoomTo / from.zoom) ** eased;
    // While zooming, this keeps one place of the map still. So the eye does not get lost.
    const share = zoomTo === from.zoom ? eased : (1 / from.zoom - 1 / zoom) / (1 / from.zoom - 1 / zoomTo);
    change({ zoom, x: from.x + (target.x - from.x) * share, y: from.y + (target.y - from.y) * share });
    if (time < 1) travel = requestAnimationFrame(step);
  };
  travel = requestAnimationFrame(step);
}

export function showAll(): void {
  travelTo(fit(wholeMap));
  isUntouched = true;
}

/** Looks how big the screen is. While the list is open there is no map, so there is nothing to do. */
export function measure(): void {
  if (stage.clientWidth === 0) return;
  size = { width: stage.clientWidth, height: stage.clientHeight };
  const start = fit(wholeMap);
  const space = openSpace(4);
  leastZoom = Math.min(start.zoom, FAR * 0.8);
  startPart = {
    left: start.x + (space.left - size.width / 2) / start.zoom,
    top: start.y + (space.top - size.height / 2) / start.zoom,
    right: start.x + (space.right - size.width / 2) / start.zoom,
    bottom: start.y + (space.bottom - size.height / 2) / start.zoom,
  };
  change(isUntouched ? start : view);
}
