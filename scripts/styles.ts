// Turns design/tokens.yml and content/areas.yml into CSS variables, and puts all styles of the site in one file.

import { readdirSync, readFileSync } from 'node:fs';
import type { Area, Theme } from '../site/types.ts';
import { Problems, readYaml } from './content.ts';

type TextStyle = { size: number | string; line: number; weight: number; spacing: number | string; font?: string };

type Tokens = {
  colours: Record<string, Record<Theme, string>>;
  mix: Record<string, string>;
  font: string;
  'code-font': string;
  type: Record<string, TextStyle>;
  strong: number;
  space: number[];
  corners: Record<string, number>;
  lines: Record<string, number>;
  sizes: Record<string, number>;
  breakpoints: { wide: number; narrow: number };
  motion: Record<string, string | number>;
};

const isColour = (value: unknown): boolean => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);
const isSize = (value: unknown): boolean => typeof value === 'number' && value >= 0;

/** What each group in tokens.yml must look like. */
const GROUPS: Record<string, { fits: (value: any) => boolean; like: string }> = {
  colours: { fits: (value) => isColour(value?.dark) && isColour(value?.light), like: '{ dark: "#151412", light: "#F6F4EF" }' },
  mix: { fits: (value) => /^\d+%$/.test(value), like: '12%' },
  type: { fits: (value) => ['size', 'line', 'weight', 'spacing'].every((word) => value?.[word] !== undefined), like: '{ size: 17, line: 1.55, weight: 400, spacing: 0 }' },
  space: { fits: isSize, like: '16' },
  corners: { fits: isSize, like: '8' },
  lines: { fits: isSize, like: '1.5' },
  sizes: { fits: isSize, like: '44' },
  breakpoints: { fits: isSize, like: '720' },
  motion: { fits: (value) => isSize(value) || /^(\d+ms|cubic-bezier\(.+\))$/.test(value), like: '160ms' },
};
const SINGLE = ['font', 'code-font', 'strong'];

export function readTokens(problems: Problems): Tokens {
  const yaml = readYaml('design/tokens.yml', problems);
  const wrong = (path: (string | number)[], text: string) => problems.add(yaml.file, yaml.line(path), text);
  const words = [...SINGLE, ...Object.keys(GROUPS)];

  for (const word of Object.keys(yaml.data ?? {})) {
    if (!words.includes(word)) wrong([word], `I do not know the word "${word}" here. Use one of these: ${words.join(', ')}.`);
  }
  for (const word of words) {
    if (yaml.data?.[word] === undefined) wrong([word], `"${word}" is missing.`);
  }
  for (const [group, { fits, like }] of Object.entries(GROUPS)) {
    if (typeof (yaml.data?.[group] ?? {}) !== 'object') wrong([group], `"${group}" must hold more than one value. Each one must look like this: ${like}.`);
    const isList = Array.isArray(yaml.data?.[group]);
    for (const [name, value] of Object.entries(yaml.data?.[group] ?? {})) {
      const path = [group, isList ? Number(name) : name];
      if (!fits(value)) wrong(path, `"${isList ? group : name}" must look like this: ${like}.`);
    }
  }
  problems.stopIfAny(); // without good tokens there is no design to build
  return yaml.data as Tokens;
}

/** A number means pixels. */
const px = (value: number | string): string => (typeof value === 'number' && value !== 0 ? `${value}px` : String(value));

/** Text sizes follow the text size that a reader sets in the browser. 16 px is the normal size. */
const rem = (value: number | string): string =>
  typeof value === 'number' ? `${value / 16}rem` : value.replace(/(\d+)px/g, (_, size) => `${Number(size) / 16}rem`);

const line = (name: string, value: string | number): string => `  --${name}: ${value};`;

const themeColours = (tokens: Tokens, areas: Area[], theme: Theme): string[] => [
  ...Object.entries(tokens.colours).map(([name, colour]) => line(name, colour[theme])),
  ...areas.map((area) => line(`area-${area.id}`, area.colour[theme])),
];

export function tokensToCss(tokens: Tokens, areas: Area[]): string {
  const shared = [
    line('font', tokens.font),
    line('code-font', tokens['code-font']),
    ...Object.entries(tokens.type).flatMap(([name, style]) => [
      line(`type-${name}`, `${style.weight} ${rem(style.size)}/${style.line} var(--${style.font === 'code' ? 'code-font' : 'font'})`),
      line(`spacing-${name}`, style.spacing),
    ]),
    line('strong', tokens.strong),
    ...tokens.space.map((size) => line(`space-${size}`, px(size))),
    ...Object.entries(tokens.corners).map(([name, size]) => line(`corner-${name}`, px(size))),
    ...Object.entries(tokens.lines).map(([name, size]) => line(`line-${name}`, px(size))),
    ...Object.entries(tokens.sizes).map(([name, size]) => line(`size-${name}`, px(size))),
    ...Object.entries(tokens.mix).map(([name, share]) => line(`mix-${name}`, share)),
    ...Object.entries(tokens.motion).map(([name, value]) => line(`motion-${name}`, px(value))),
  ];
  const light = themeColours(tokens, areas, 'light').join('\n');

  return [
    `:root {\n  color-scheme: dark;\n${[...themeColours(tokens, areas, 'dark'), ...shared].join('\n')}\n}`,
    `:root[data-theme='light'] {\n  color-scheme: light;\n${light}\n}`,
    `@media print {\n:root, :root[data-theme] {\n  color-scheme: light;\n${light}\n}\n}`,
    ...areas.map((area) => `.area-${area.id} { --area: var(--area-${area.id}); }`),
  ].join('\n\n');
}

/**
 * CSS cannot use a variable inside @media. So the styles say (--wide), and this fills in the size:
 * (--wide) is from the breakpoint up, (--phone) is below it, (--narrow) is a very small phone.
 */
function fillBreakpoints(css: string, { wide, narrow }: Tokens['breakpoints']): string {
  return css
    .replaceAll('(--wide)', `(min-width: ${wide}px)`)
    .replaceAll('(--phone)', `(max-width: ${wide - 0.02}px)`)
    .replaceAll('(--narrow)', `(max-width: ${narrow - 0.02}px)`);
}

/** The styles, in the order of the file names. */
export function allStyles(tokens: Tokens, areas: Area[]): string {
  const folder = 'site/styles';
  const files = readdirSync(folder).filter((name) => name.endsWith('.css')).sort();
  const styles = files.map((name) => readFileSync(`${folder}/${name}`, 'utf8')).join('\n');
  return fillBreakpoints(`${tokensToCss(tokens, areas)}\n${styles}`, tokens.breakpoints);
}

/** The styles that one lesson brings along for its drawings. */
export const vizStyles = (file: string, tokens: Tokens): string => fillBreakpoints(readFileSync(file, 'utf8'), tokens.breakpoints);
