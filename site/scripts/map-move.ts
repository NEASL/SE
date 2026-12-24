// Moves and zooms the map: with fingers, a mouse, a trackpad, the buttons and the keyboard.

import type { Point } from './map-names.ts';
import { moved, show, showAll, size, stage, stopTravel, travelTo, view, zoomAt } from './map-view.ts';

export const ZOOM_STEP = 1.6;
/** A finger that moves less than this is a tap. */
const TAP_ROOM = 6;

export const onStage = (event: { clientX: number; clientY: number }): Point => {
  const box = stage.getBoundingClientRect();
  return { x: event.clientX - box.left, y: event.clientY - box.top };
};
export const distance = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y);
const middle = (a: Point, b: Point): Point => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

// --- Fingers and mouse -------------------------------------------------------

/** Every finger (or the mouse) that is down, and where it is. */
const fingers = new Map<number, Point>();
let firstTouch: Point = { x: 0, y: 0 };
/** Did the finger move the map? Then lifting it is not a tap. */
export let wasDragged = false;
/** How fast the finger moves, in pixels per millisecond. */
let speed = { x: 0, y: 0, time: 0 };

stage.addEventListener('pointerdown', (event) => {
  if (event.pointerType === 'mouse' && event.button !== 0) return;
  stopTravel();
  fingers.set(event.pointerId, onStage(event));
  if (fingers.size > 1) return;
  firstTouch = onStage(event);
  wasDragged = false;
  speed = { x: 0, y: 0, time: event.timeStamp };
});

stage.addEventListener('pointermove', (event) => {
  const before = fingers.get(event.pointerId);
  if (!before) return;
  const now = onStage(event);
  if (!wasDragged) {
    if (fingers.size === 1 && distance(firstTouch, now) < TAP_ROOM) return;
    wasDragged = true;
    stage.classList.add('is-moving');
    for (const finger of fingers.keys()) stage.setPointerCapture(finger);
  }
  const other = [...fingers].find(([id]) => id !== event.pointerId)?.[1];
  if (other) {
    const [from, to] = [middle(before, other), middle(now, other)];
    const zoom = (view.zoom * distance(now, other)) / Math.max(distance(before, other), 1);
    show(moved(to.x - from.x, to.y - from.y, zoomAt(zoom, from)));
  } else {
    const time = Math.max(event.timeStamp - speed.time, 1);
    speed = { x: (now.x - before.x) / time, y: (now.y - before.y) / time, time: event.timeStamp };
    show(moved(now.x - before.x, now.y - before.y));
  }
  fingers.set(event.pointerId, now);
});

function liftFinger(event: PointerEvent): void {
  if (!fingers.delete(event.pointerId) || fingers.size > 0) return;
  stage.classList.remove('is-moving');
  // After a quick push the map glides on for a moment, like paper on a table.
  const isPush = wasDragged && event.timeStamp - speed.time < 60 && Math.hypot(speed.x, speed.y) > 0.3;
  const wantsLessMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (isPush && !wantsLessMotion) travelTo(moved(speed.x * 160, speed.y * 160));
}
stage.addEventListener('pointerup', liftFinger);
stage.addEventListener('pointercancel', liftFinger);

// --- Wheel and trackpad ------------------------------------------------------

stage.addEventListener('wheel', (event) => {
  event.preventDefault();
  // A trackpad sends many small steps, and browsers count three old "wheel" units for each of them.
  const oldUnits = (event as unknown as { wheelDeltaY: number }).wheelDeltaY;
  const isTrackpad = event.deltaMode === 0 && (event.deltaX !== 0 || oldUnits === -3 * event.deltaY);
  const isPinch = event.ctrlKey || event.metaKey;
  if (isTrackpad && !isPinch) return show(moved(-event.deltaX, -event.deltaY));
  const pixels = event.deltaMode === 0 ? event.deltaY : event.deltaY * 33;
  show(zoomAt(view.zoom * Math.exp(-pixels * (isPinch ? 0.01 : 0.002)), onStage(event)));
}, { passive: false });

// Safari tells about a pinch on a trackpad in its own way.
let zoomBefore = 1;
for (const name of ['gesturestart', 'gesturechange']) {
  stage.addEventListener(name, (event) => {
    event.preventDefault();
    if (fingers.size > 0) return; // two fingers on the glass: "pointermove" does that
    if (name === 'gesturestart') zoomBefore = view.zoom;
    else show(zoomAt(zoomBefore * (event as unknown as { scale: number }).scale, onStage(event as MouseEvent)));
  });
}

// --- Buttons and keyboard ----------------------------------------------------

const zoomBy = (factor: number): void => travelTo(zoomAt(view.zoom * factor, { x: size.width / 2, y: size.height / 2 }));

const buttons: Record<string, () => void> = {
  in: () => zoomBy(ZOOM_STEP),
  out: () => zoomBy(1 / ZOOM_STEP),
  all: showAll,
};
for (const button of document.querySelectorAll<HTMLElement>('[data-zoom]')) button.addEventListener('click', buttons[button.dataset.zoom!]!);

addEventListener('keydown', (event) => {
  const isListOpen = stage.clientWidth === 0;
  const isInCard = (event.target as Element).closest('.map-card') !== null;
  if (isListOpen || isInCard || event.ctrlKey || event.metaKey || event.altKey) return;
  const step = Math.min(size.width, size.height) / 4;
  const keys: Record<string, () => void> = {
    ArrowLeft: () => travelTo(moved(step, 0)),
    ArrowRight: () => travelTo(moved(-step, 0)),
    ArrowUp: () => travelTo(moved(0, step)),
    ArrowDown: () => travelTo(moved(0, -step)),
    '+': buttons.in!,
    '=': buttons.in!,
    '-': buttons.out!,
    '0': showAll,
  };
  const action = keys[event.key];
  if (!action) return;
  event.preventDefault();
  action();
});
