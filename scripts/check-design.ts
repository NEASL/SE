// Design check. The design lives in design/tokens.yml and content/areas.yml, and nowhere else.
//
// It finds:
//   - a colour or a size that somebody wrote in a style or a template
//   - a variable that does not exist
//   - text or lines that are hard to see, in the dark or in the light theme
//   - two area colours that look almost the same

import { globSync, readFileSync } from 'node:fs';
import type { Theme } from '../site/types.ts';
import { Problems, readAreas } from './content.ts';
import { readTokens, tokensToCss } from './styles.ts';

const problems = new Problems();
const areas = readAreas(problems);
const tokens = readTokens(problems);
const filesOf = (...patterns: string[]) => globSync(patterns).sort();

function eachLine(file: string, look: (line: string, number: number) => void): void {
  readFileSync(file, 'utf8').split('\n').forEach((line, index) => look(line, index + 1));
}

// --- Only values from the token files ----------------------------------------

const COLOUR = /#[0-9a-f]{3,8}(?=[;,)\s"'])|\b(?:rgba?|hsla?|oklch|oklab|lab|lch)\(|:\s*(?:white|black|red|green|blue|gr[ae]y|orange|purple|pink|yellow)\b/i;
const SIZE = /(?<![\w.-])(?!0px)\d*\.?\d+(?:px|rem|pt|cm|mm)\b/; // "0px" is fine: calc() needs the unit

const own = filesOf('content/lessons/**/viz.css');
const styles = [...filesOf('site/styles/*.css'), ...own];
const known = new Set(tokensToCss(tokens, areas).match(/--[\w-]+(?=:)/g));
for (const file of styles) for (const name of readFileSync(file, 'utf8').match(/--[\w-]+(?=:)/g) ?? []) known.add(name);

for (const file of styles) {
  eachLine(file, (line, number) => {
    if (COLOUR.test(line)) problems.add(file, number, 'there is a colour here. Put it in design/tokens.yml, and use its variable.');
    if (SIZE.test(line)) problems.add(file, number, 'there is a size here. Put it in design/tokens.yml, and use its variable.');
    for (const [, name] of line.matchAll(/var\((--[\w-]+)/g)) {
      if (!known.has(name!)) problems.add(file, number, `the variable "${name}" does not exist. See design/tokens.yml.`);
    }
  });
}
// The styles of a lesson are for its own drawings, and for nothing else on the page. So all their classes begin with "v-".
for (const file of own) {
  eachLine(file, (line, number) => {
    const [, selectors] = /^\s*([^@{}]+?)\s*(?:\{|,$)/.exec(line) ?? [];
    const wrong = selectors?.split(',').map((selector) => selector.trim()).find((selector) => selector && !/^(?:\.v-|&)/.test(selector));
    if (wrong) problems.add(file, number, `"${wrong}" could change other things on the page. Begin with a class of this lesson, like ".v-screen".`);
  });
}
for (const file of filesOf('site/{pages,viz,scripts,icons}/*.ts', 'content/lessons/**/*.ts')) {
  eachLine(file, (line, number) => {
    if (/#[0-9a-f]{6}\b|style="/i.test(line)) problems.add(file, number, 'there is a colour or a style here. Use a class, and write the style in site/styles/.');
  });
}

// --- Easy to see -------------------------------------------------------------

type Rgb = [number, number, number];

const toRgb = (hex: string): Rgb => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255) as Rgb;
const linear = (value: number): number => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);

/** How different the brightness of two colours is, from 1 (the same) to 21 (black and white). */
function contrast(a: Rgb, b: Rgb): number {
  const [light, dark] = [a, b].map((colour) => {
    const [red, green, blue] = colour.map(linear) as Rgb;
    return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
  }).sort((x, y) => y - x) as [number, number];
  return (light + 0.05) / (dark + 0.05);
}

/** The same as color-mix() in CSS: a little of one colour over another. */
const mix = (top: Rgb, share: string, below: Rgb): Rgb => top.map((value, at) => (value * parseInt(share, 10) + below[at]! * (100 - parseInt(share, 10))) / 100) as Rgb;

const TEXT = 4.5;
const LINE = 3;

/** Which colour stands on which background. */
const PAIRS: [front: string, backs: string[], least: number][] = [
  ['text', ['bg', 'surface', 'surface-2', 'accent-soft', 'warn-soft'], TEXT],
  ['muted', ['bg', 'surface', 'surface-2'], TEXT],
  ['accent', ['bg', 'surface', 'surface-2', 'accent-soft'], TEXT],
  ['on-accent', ['accent'], TEXT],
  ['warn', ['bg', 'warn-soft'], TEXT],
  ['control', ['bg', 'surface'], LINE],
];

for (const theme of ['dark', 'light'] as Theme[]) {
  const colour = (name: string): Rgb => toRgb(tokens.colours[name]![theme]);
  const check = (file: string, front: Rgb, back: Rgb, least: number, words: string) => {
    const found = contrast(front, back);
    if (found < least) problems.add(file, undefined, `${words} is hard to see in the ${theme} theme: ${found.toFixed(2)} to 1. It needs ${least} to 1.`);
  };
  for (const [front, backs, least] of PAIRS) {
    for (const back of backs) check('design/tokens.yml', colour(front), colour(back), least, `"${front}" on "${back}"`);
  }
  for (const area of areas) {
    const own = toRgb(area.colour[theme]);
    for (const back of ['bg', 'surface']) {
      check('content/areas.yml', own, colour(back), TEXT, `the colour of "${area.name}" on "${back}"`);
      const soft = mix(own, tokens.mix['area-shape']!, colour(back));
      for (const front of ['text', 'muted']) check('content/areas.yml', colour(front), soft, TEXT, `"${front}" on the soft shape of "${area.name}"`);
    }
  }
}

// --- Easy to tell apart ------------------------------------------------------

/** The colour as the eye sees it (OKLab): how light it is, and where it stands between green and red, and blue and yellow. */
function seen(rgb: Rgb): Rgb {
  const [r, g, b] = rgb.map(linear) as Rgb;
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

/** Two colours closer than this look almost the same on a small mark. */
const LEAST_DISTANCE = 0.07;

for (const theme of ['dark', 'light'] as Theme[]) {
  const all = [...areas.map((area) => ({ name: area.name, hex: area.colour[theme] })), { name: 'the accent of the site', hex: tokens.colours.accent![theme] }];
  all.forEach((one, index) => {
    for (const other of all.slice(index + 1)) {
      const [a, b] = [seen(toRgb(one.hex)), seen(toRgb(other.hex))];
      const distance = Math.hypot(...a.map((value, at) => value - b[at]!));
      if (distance < LEAST_DISTANCE) problems.add('content/areas.yml', undefined, `"${one.name}" and "${other.name}" look almost the same in the ${theme} theme. Choose a colour that is further away.`);
    }
  });
}

problems.stopIfAny();
console.log(`Design check: ${styles.length} style files use only tokens, and all colours are easy to see.`);
