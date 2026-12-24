// All icons of the site. Each one is drawn on a grid of 24 by 24, with lines of 1.75 and round ends.
// An icon takes the colour of the text around it.

import { raw, type Html } from '../html.ts';

const SHAPES = {
  // Tabs
  start: '<path d="M4 11.2 12 4.5l8 6.7"/><path d="M6.2 9.8V19h11.6V9.8"/>',
  path: '<circle cx="6" cy="18.2" r="2.1"/><circle cx="18" cy="5.8" r="2.1"/><path d="M8.1 18.2h6.4a3.1 3.1 0 0 0 0-6.2h-5a3.1 3.1 0 0 1 0-6.2h6.4"/>',
  lessons: '<path d="M12 6.8C10.2 5.4 7.6 4.9 4 5v12.6c3.6-.1 6.2.4 8 1.8 1.8-1.4 4.4-1.9 8-1.8V5c-3.6-.1-6.2.4-8 1.8Z"/><path d="M12 6.8v12.6"/>',
  map: '<circle cx="12" cy="5.4" r="2.1"/><circle cx="5.4" cy="17.2" r="2.1"/><circle cx="18.6" cy="17.2" r="2.1"/><path d="M10.9 7.3 6.5 15.3M13.1 7.3l4.4 8M7.5 17.2h9"/>',
  terms: '<path d="M3.6 17.5 8 6l4.4 11.5M5.1 13.8h5.8"/><path d="M15.6 8.4h4.8M15.6 12.9h4.8M15.6 17.4h4.8"/>',

  // Areas
  layers: '<path d="m12 4.2 8 4.1-8 4.1-8-4.1Z"/><path d="m4.4 12.3 7.6 3.9 7.6-3.9"/><path d="m4.4 16.1 7.6 3.9 7.6-3.9"/>',
  terminal: '<rect x="3.8" y="5" width="16.4" height="14" rx="2.4"/><path d="m7.6 9.6 2.8 2.4-2.8 2.4M12.6 14.6h3.8"/>',
  window: '<rect x="3.8" y="5" width="16.4" height="14" rx="2.4"/><path d="M3.8 9.4h16.4M6.9 7.2h.01M9.4 7.2h.01"/>',
  server: '<rect x="4.4" y="4.6" width="15.2" height="6.2" rx="1.8"/><rect x="4.4" y="13.2" width="15.2" height="6.2" rx="1.8"/><path d="M7.8 7.7h.01M7.8 16.3h.01M12.4 7.7h4M12.4 16.3h4"/>',
  'check-circle': '<circle cx="12" cy="12" r="8"/><path d="m8.6 12.3 2.4 2.4 4.6-5"/>',
  box: '<path d="m12 3.9 7.4 4v8.2L12 20.1l-7.4-4V7.9Z"/><path d="m4.8 8 7.2 3.9L19.2 8M12 11.9v8"/>',
  cloud: '<path d="M7.3 18.2a4 4 0 0 1-.5-8 5.4 5.4 0 0 1 10.4 1.1 3.5 3.5 0 0 1-.4 6.9Z"/>',
  compass: '<circle cx="12" cy="12" r="8"/><path d="m15 9-1.7 4.3L9 15l1.7-4.3Z"/>',

  // Parts of a lesson
  bulb: '<path d="M9.4 16.6c0-1.3-.6-2-1.4-2.9a5.8 5.8 0 1 1 8 0c-.8.9-1.4 1.6-1.4 2.9Z"/><path d="M10.2 19.8h3.6"/>',
  warning: '<path d="M10.6 5.4 3.9 17a1.6 1.6 0 0 0 1.4 2.4h13.4a1.6 1.6 0 0 0 1.4-2.4L13.4 5.4a1.6 1.6 0 0 0-2.8 0Z"/><path d="M12 9.8v3.8M12 16.4h.01"/>',
  eye: '<path d="M3.6 12C5.6 8.4 8.5 6.6 12 6.6s6.4 1.8 8.4 5.4c-2 3.6-4.9 5.4-8.4 5.4S5.6 15.6 3.6 12Z"/><circle cx="12" cy="12" r="2.4"/>',
  gear: '<path d="M10 6.3L10.3 3.8L13.7 3.8L14 6.3L15.9 7.4L18.3 6.4L20 9.3L17.9 10.9L17.9 13.1L20 14.7L18.3 17.6L15.9 16.6L14 17.7L13.7 20.2L10.3 20.2L10 17.7L8.1 16.6L5.7 17.6L4 14.7L6.1 13.1L6.1 10.9L4 9.3L5.7 6.4L8.1 7.4Z"/><circle cx="12" cy="12" r="2.6"/>',
  cup: '<path d="M5.4 9.4h11v5a4.4 4.4 0 0 1-4.4 4.4H9.8a4.4 4.4 0 0 1-4.4-4.4Z"/><path d="M16.4 10.6h1.2a2.4 2.4 0 0 1 0 4.8h-1.3M9 4.4v2M12.8 4.4v2"/>',
  bug: '<path d="M7.6 12.2a4.4 4.4 0 0 1 8.8 0v2.6a4.4 4.4 0 0 1-8.8 0Z"/><path d="M9.8 8.4 8 5.6M14.2 8.4 16 5.6M7.6 12.2h8.8M7.6 13.6H4.2M16.4 13.6h3.4M8.6 17.6 6 19.4M15.4 17.6l2.6 1.8"/>',
  scales: '<path d="M12 4.4v15M8.2 19.4h7.6M5.6 7.2h12.8"/><path d="M3.2 13.4 5.8 7.2l2.6 6.2a2.7 2.7 0 0 1-5.2 0ZM15.6 13.4l2.6-6.2 2.6 6.2a2.7 2.7 0 0 1-5.2 0Z"/>',
  'person-and-robot': '<circle cx="7.4" cy="8" r="2.8"/><path d="M2.8 18.6v-.4a4.6 4.6 0 0 1 6.8-4"/><rect x="12" y="11" width="9" height="7.8" rx="2.2"/><path d="M16.5 11V8.2M14.9 14.8h.01M18.1 14.8h.01"/>',
  bookmark: '<path d="M8.4 4.6h7.2a1.6 1.6 0 0 1 1.6 1.6v13.2L12 15.8l-5.2 3.6V6.2a1.6 1.6 0 0 1 1.6-1.6Z"/>',
  question: '<path d="M6 4.8h12A2.2 2.2 0 0 1 20.2 7v8a2.2 2.2 0 0 1-2.2 2.2h-6.4l-4 2.8v-2.8H6A2.2 2.2 0 0 1 3.8 15V7A2.2 2.2 0 0 1 6 4.8Z"/><path d="M10 9.2a2 2 0 1 1 2.7 1.9c-.5.2-.7.5-.7 1M12 14.2h.01"/>',

  // Controls
  moon: '<path d="M19.4 14.4A7.8 7.8 0 0 1 9.6 4.6a7.8 7.8 0 1 0 9.8 9.8Z"/>',
  sun: '<circle cx="12" cy="12" r="3.9"/><path d="M12 3.6v1.6M12 18.8v1.6M3.6 12h1.6M18.8 12h1.6M6.1 6.1l1.1 1.1M16.8 16.8l1.1 1.1M17.9 6.1l-1.1 1.1M7.2 16.8l-1.1 1.1"/>',
  search: '<circle cx="10.8" cy="10.8" r="6"/><path d="m15.3 15.3 4.4 4.4"/>',
  copy: '<rect x="8.6" y="8.6" width="11" height="11" rx="2.2"/><path d="M15.4 8.6V6.4a2 2 0 0 0-2-2h-7a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h2.2"/>',
  check: '<path d="m5.4 12.6 4.4 4.4 8.8-9.6"/>',
  cross: '<path d="m6.8 6.8 10.4 10.4M17.2 6.8 6.8 17.2"/>',
  plus: '<path d="M12 5.6v12.8M5.6 12h12.8"/>',
  minus: '<path d="M5.6 12h12.8"/>',
  fit: '<path d="M9 4.6H6.6a2 2 0 0 0-2 2V9M15 4.6h2.4a2 2 0 0 1 2 2V9M9 19.4H6.6a2 2 0 0 1-2-2V15M15 19.4h2.4a2 2 0 0 0 2-2V15"/>',
  list: '<path d="M9.2 6.8h10.2M9.2 12h10.2M9.2 17.2h10.2M5 6.8h.01M5 12h.01M5 17.2h.01"/>',
  again: '<path d="M5.4 12a6.6 6.6 0 1 0 2-4.7L5.2 9.4"/><path d="M5.2 5.2v4.2h4.2"/>',
  back: '<path d="m14.4 6.4-5.6 5.6 5.6 5.6"/>',
  next: '<path d="m9.6 6.4 5.6 5.6-5.6 5.6"/>',
  play: '<path d="M8.4 6.2v11.6a1 1 0 0 0 1.5.9l9-5.8a1 1 0 0 0 0-1.8l-9-5.8a1 1 0 0 0-1.5.9Z"/>',
  pause: '<path d="M8.6 6v12M15.4 6v12"/>',
  out: '<path d="M8.4 15.6 16 8M9.8 7.6h6.6v6.6"/>',
} as const;

export type IconName = keyof typeof SHAPES;

export const isIcon = (name: string): name is IconName => name in SHAPES;

/** Draws an icon. It is decoration: the word next to it says the same. */
export function icon(name: IconName, className = 'icon'): Html {
  return raw(`<svg class="${className}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${SHAPES[name]}</svg>`);
}

/** The small arrow at the end of a row or a closed block. */
export const chevron = raw('<svg class="chevron" viewBox="0 0 8 14" aria-hidden="true" focusable="false"><path d="m1.5 1.5 5 5.5-5 5.5"/></svg>');

/** The mark of the site: small steps up, and a dot where they lead. The app icons use the same points. */
export const BRAND = {
  grid: 22,
  /** How thick the lines are in an app icon. */
  line: 2.4,
  steps: [[2.5, 18.5], [8.1, 18.5], [8.1, 13.5], [13.7, 13.5], [13.7, 8.5], [19.5, 8.5]],
  dot: [19.5, 3.6],
} as const;

export const brandMark = raw(`<svg class="brand-mark" viewBox="0 0 ${BRAND.grid} ${BRAND.grid}" aria-hidden="true" focusable="false"><path d="M${BRAND.steps.map((point) => point.join(' ')).join('L')}"/><path d="M${BRAND.dot.join(' ')}h.01"/></svg>`);

/**
 * The marks that say Now, Later, not written yet, read and known.
 * They are defined once per page. Every mark on the page points to one of them.
 */
export const markShapes = raw(`<svg class="mark-shapes" aria-hidden="true" focusable="false">
<symbol id="mark-now" viewBox="0 0 11 11"><circle cx="5.5" cy="5.5" r="5.5" fill="currentColor"/></symbol>
<symbol id="mark-later" viewBox="0 0 11 11"><circle cx="5.5" cy="5.5" r="4.75" fill="none" stroke="currentColor" stroke-width="1.5"/></symbol>
<symbol id="mark-coming" viewBox="0 0 11 11"><circle cx="5.5" cy="5.5" r="4.75" fill="none" stroke="currentColor" stroke-width="1.5" stroke-dasharray="2.2 1.53"/></symbol>
<symbol id="mark-read" viewBox="0 0 11 11"><circle cx="5.5" cy="5.5" r="4.75" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M5.5.75a4.75 4.75 0 0 0 0 9.5Z" fill="currentColor"/></symbol>
<symbol id="mark-known" viewBox="0 0 11 11"><path d="m1.2 6 2.9 2.9 5.7-6.6" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/></symbol>
</svg>`);

export type MarkName = 'now' | 'later' | 'coming' | 'read' | 'known';

export const mark = (name: MarkName): Html =>
  raw(`<svg class="mark" aria-hidden="true" focusable="false"><use href="#mark-${name}"/></svg>`);
