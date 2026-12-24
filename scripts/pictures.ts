// Draws the app icons and the preview pictures: the mark of the site on the colour of the page.
// The build makes them from the design, so they always have the right colours.
//
// A PNG file is simple: some header bytes, and then all pixels, row by row, in a compressed form.

import { crc32, deflateSync } from 'node:zlib';
import { BRAND } from '../site/icons/icons.ts';

type Point = readonly [number, number];
type Colours = { page: string; mark: string };

const toBytes = (hex: string): number[] => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));

/** How far a point is from a line between two points. */
function distance([x, y]: Point, [ax, ay]: Point, [bx, by]: Point): number {
  const [dx, dy] = [bx - ax, by - ay];
  const along = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(x - ax - along * dx, y - ay - along * dy);
}

/** One piece of a PNG file: its length, its name, its data, and a number to check it. */
function piece(name: string, data: Buffer): Buffer {
  const body = Buffer.concat([Buffer.from(name), data]);
  const [length, check] = [Buffer.alloc(4), Buffer.alloc(4)];
  length.writeUInt32BE(data.length);
  check.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, check]);
}

/** Draws the mark in the middle of a picture. "size" is the width of the mark in pixels. */
export function picture(width: number, height: number, size: number, colours: Colours): Buffer {
  const { steps, dot, grid, line } = BRAND;
  const lines: [Point, Point][] = [...steps.slice(1).map((point, index): [Point, Point] => [steps[index]!, point]), [dot, dot]];
  const scale = size / grid;
  const [left, top] = [(width - size) / 2, (height - size) / 2];
  const [page, mark] = [toBytes(colours.page), toBytes(colours.mark)];

  const rows = Buffer.alloc(height * (1 + width * 3));
  let at = 0;
  for (let y = 0; y < height; y += 1) {
    at += 1; // each row starts with a zero: "these are normal pixels"
    for (let x = 0; x < width; x += 1) {
      const point: Point = [(x + 0.5 - left) / scale, (y + 0.5 - top) / scale];
      const isInside = point.every((value) => value > 0 && value < grid);
      const nearest = isInside ? Math.min(...lines.map(([from, to]) => distance(point, from, to))) : grid;
      const share = Math.max(0, Math.min(1, (line / 2 - nearest) * scale + 0.5)); // soft edges
      for (const channel of [0, 1, 2]) rows[at + channel] = Math.round(mark[channel]! * share + page[channel]! * (1 - share));
      at += 3;
    }
  }

  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header.set([8, 2], 8); // 8 bits for each of the three colours
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    piece('IHDR', header),
    piece('IDAT', deflateSync(rows, { level: 9 })),
    piece('IEND', Buffer.alloc(0)),
  ]);
}
