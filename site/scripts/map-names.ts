// Finds a place for every name on the map, so that no name covers another one.
// There is no screen in this file, only numbers. That makes it easy to test.

export type Point = { x: number; y: number };
export type Box = { left: number; top: number; right: number; bottom: number };
export type Line = { from: Point; to: Point };
export type Side = 'right' | 'left' | 'below' | 'above';

export type Name = {
  id: string;
  /** The middle of the mark that this name belongs to. */
  at: Point;
  width: number;
  height: number;
  /** The height of the first line. Next to a mark, this line is level with the mark. */
  lineHeight: number;
  /** The most important names choose first. */
  importance: number;
  /** Where the name was before. It stays there when it can, so names do not jump. */
  lastSide: Side | undefined;
};

export type Placed = { side: Side; box: Box };

/** From the middle of a mark to its name. */
const GAP = 10;
/** The free space that stays between two names. */
const AIR = 3;

const overlap = (a: Box, b: Box): boolean => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
const grow = (box: Box, by: number): Box => ({ left: box.left - by, top: box.top - by, right: box.right + by, bottom: box.bottom + by });
const around = ({ x, y }: Point, width: number, height: number): Box => ({ left: x - width / 2, top: y - height / 2, right: x + width / 2, bottom: y + height / 2 });
const isSame = (a: Point, b: Point): boolean => a.x === b.x && a.y === b.y;
const isFree = (box: Box, taken: Box[]): boolean => !taken.some((other) => overlap(grow(box, AIR), other));

/** Does the line go through the box? */
export function crosses({ from, to }: Line, box: Box): boolean {
  let enter = 0;
  let leave = 1;
  const directions = [
    [from.x, to.x - from.x, box.left, box.right],
    [from.y, to.y - from.y, box.top, box.bottom],
  ] as const;
  for (const [start, step, low, high] of directions) {
    if (step === 0) {
      if (start < low || start > high) return false;
      continue;
    }
    const [a, b] = [(low - start) / step, (high - start) / step];
    enter = Math.max(enter, Math.min(a, b));
    leave = Math.min(leave, Math.max(a, b));
  }
  return enter < leave;
}

/** The four places around a mark, the best one first. A place outside the limits is not in the list. */
function sides({ at, width, height, lineHeight, lastSide }: Name, lines: Line[], limits: Box): Placed[] {
  const beside = at.y - lineHeight / 2;
  const box = (left: number, top: number): Box => ({ left, top, right: left + width, bottom: top + height });
  const all: Placed[] = [
    { side: 'right', box: box(at.x + GAP, beside) },
    { side: 'left', box: box(at.x - GAP - width, beside) },
    { side: 'below', box: box(at.x - width / 2, at.y + GAP) },
    { side: 'above', box: box(at.x - width / 2, at.y - GAP - height) },
  ];
  const cost = (place: Placed): number => {
    const behind = lines.filter((line) => crosses(line, place.box));
    const own = behind.filter((line) => isSame(line.from, at) || isSame(line.to, at)); // the name would hide its own arrow
    return all.indexOf(place) + 2 * behind.length + 2 * own.length - (place.side === lastSide ? 2 : 0);
  };
  return all
    .filter(({ box }) => box.left >= limits.left && box.top >= limits.top && box.right <= limits.right && box.bottom <= limits.bottom)
    .map((place) => ({ place, cost: cost(place) }))
    .sort((a, b) => a.cost - b.cost)
    .map(({ place }) => place);
}

/**
 * Gives every name a place next to its mark. A name that has no room is not in the result.
 * It prefers a place where no line runs behind the name.
 * "taken" holds the boxes that are in use. Every new name goes in there too.
 */
export function placeNames(names: Name[], taken: Box[], lines: Line[], limits: Box): Map<string, Placed> {
  const places = new Map(names.map((name) => [name.id, sides(name, lines, limits)]));
  const result = new Map<string, Placed>();
  const isOpen = ({ box }: Placed): boolean => isFree(box, taken) && isFree(box, [...result.values()].map((other) => other.box));

  /** Maybe there is room after all, when one neighbour goes to another side of its mark. */
  const askNeighbour = (id: string): void => {
    for (const place of places.get(id)!.filter(({ box }) => isFree(box, taken))) {
      const inTheWay = [...result].filter(([, other]) => !isFree(place.box, [other.box]));
      if (inTheWay.length > 1) continue;
      const [neighbour, before] = inTheWay[0]!;
      result.delete(neighbour);
      result.set(id, place);
      const other = places.get(neighbour)!.find(isOpen);
      result.set(neighbour, other ?? before);
      if (other) return;
      result.delete(id);
    }
  };

  for (const { id } of [...names].sort((a, b) => b.importance - a.importance)) {
    const place = places.get(id)!.find(isOpen);
    if (place) result.set(id, place);
    else askNeighbour(id);
  }
  taken.push(...[...result.values()].map(({ box }) => box));
  return result;
}

/** Finds a free place for a word on its line, as close to the middle as possible. */
export function placeWord({ from, to }: Line, width: number, height: number, taken: Box[]): Box | undefined {
  for (const part of [0.5, 0.42, 0.58, 0.34, 0.66]) {
    const box = around({ x: from.x + (to.x - from.x) * part, y: from.y + (to.y - from.y) * part }, width, height);
    if (isFree(box, taken)) {
      taken.push(box);
      return box;
    }
  }
  return undefined;
}

/** Far away there is little room. Names that touch each other step aside, one up and one down. */
export function stepAside(boxes: Box[]): void {
  for (let round = 0; round < 30; round += 1) {
    let isCalm = true;
    boxes.forEach((a, index) => boxes.slice(index + 1).forEach((b) => {
      if (!overlap(grow(a, AIR), b)) return;
      isCalm = false;
      const [upper, lower] = a.top + a.bottom <= b.top + b.bottom ? [a, b] : [b, a];
      const by = (upper.bottom + AIR + 1 - lower.top) / 2;
      upper.top -= by;
      upper.bottom -= by;
      lower.top += by;
      lower.bottom += by;
    }));
    if (isCalm) return;
  }
}

/** The shortest way from a point to a piece of the band. */
function distanceToPiece(point: Point, from: Point, to: Point): number {
  const [x, y] = [to.x - from.x, to.y - from.y];
  const part = Math.min(Math.max(((point.x - from.x) * x + (point.y - from.y) * y) / (x * x + y * y || 1), 0), 1);
  return Math.hypot(point.x - from.x - x * part, point.y - from.y - y * part);
}

/** Is a point inside the soft shape? The shape is a band around the topics, with round corners. */
function isInShape(point: Point, band: Point[], room: number): boolean {
  const pieces = band.map((from, index) => ({ from, to: band[(index + 1) % band.length]! }));
  const turns = pieces.map(({ from, to }) => (to.x - from.x) * (point.y - from.y) - (to.y - from.y) * (point.x - from.x));
  const isInBand = band.length > 2 && (turns.every((turn) => turn >= 0) || turns.every((turn) => turn <= 0));
  return isInBand || pieces.some(({ from, to }) => distanceToPiece(point, from, to) <= room);
}

/**
 * Finds the middle of an area name: high in the shape, not on a mark, and with few lines behind it.
 * The place stays good when the map grows, because the marks only move away from the name.
 */
export function placeAreaName(band: Point[], room: number, width: number, height: number, marks: Box[], lines: Line[]): Point {
  const [xs, ys] = [band.map((point) => point.x), band.map((point) => point.y)];
  const [left, right, top, bottom] = [Math.min(...xs), Math.max(...xs), Math.min(...ys) - room, Math.max(...ys) + room];
  let best = { x: (left + right) / 2, y: top };
  let bestCost = Infinity;
  for (let y = top; y < bottom; y += 4) {
    for (let x = left - room; x <= right + room; x += 4) {
      let cost = y - top + Math.abs(x - (left + right) / 2) / 10;
      if (cost >= bestCost) continue;
      const box = around({ x, y }, width, height);
      if (!isFree(box, marks)) continue;
      const corners = [box.left, box.right].flatMap((side) => [box.top, box.bottom].map((end) => ({ x: side, y: end })));
      cost += 40 * corners.filter((corner) => !isInShape(corner, band, room - AIR)).length;
      cost += 6 * lines.filter((line) => crosses(line, box)).length;
      if (cost < bestCost) [best, bestCost] = [{ x, y }, cost];
    }
  }
  return best;
}
