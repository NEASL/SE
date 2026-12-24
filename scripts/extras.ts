// The small files around the pages: search index, feed, sitemap, manifest and icon.

import { escapeHtml, html } from '../site/html.ts';
import { BRAND, brandMark } from '../site/icons/icons.ts';
import { KINDS, STATES } from '../site/names.ts';
import type { NoteView } from '../site/pages/lessons.ts';
import type { TopicView } from '../site/pages/parts.ts';
import type { SearchEntry } from '../site/scripts/search.ts';
import type { Config, Site, Term, Theme } from '../site/types.ts';

type Colours = Record<string, Record<Theme, string>>;

/**
 * Everything that the search can find. The browser loads this file on Lessons and Terms only.
 * "used" holds the terms of each lesson and note. So a search for "SIGTERM" also finds the note that explains it.
 */
export function searchIndex({ config, topics, terms }: Site, views: TopicView[], notes: NoteView[], used: Map<string, Term[]>): SearchEntry[] {
  const { base } = config;
  const wordsOf = (id: string) => (used.get(id) ?? []).flatMap((term) => [term.name, ...term.also]);
  return [
    ...views.map((view): SearchEntry => ({
      kind: view.address ? KINDS.lesson : STATES.coming,
      title: view.title,
      text: view.short,
      also: [...topics.find((topic) => topic.id === view.id)!.also, ...wordsOf(view.id)].join(' '),
      address: view.address ?? `${base}map/#${view.id}`,
    })),
    ...notes.map((note): SearchEntry => ({ kind: KINDS.note, title: note.title, text: `Goes with ${note.lessonTitle}`, also: wordsOf(note.id).join(' '), address: note.address })),
    ...terms.map((term): SearchEntry => ({ kind: KINDS.term, title: term.name, text: term.meaning, also: term.also.join(' '), address: `${base}terms/#${term.id}` })),
  ];
}

/** A feed (Atom) with the newest lessons first. A feed reader can follow it. */
export function feed({ config, topics }: Site, origin: string): string {
  const home = origin + config.base;
  const lessons = topics.filter((topic) => topic.status === 'ready').sort((a, b) => b.added!.localeCompare(a.added!)).slice(0, 30);
  const time = (day: string) => `${day}T00:00:00Z`;
  return html`${{ html: '<?xml version="1.0" encoding="utf-8"?>' }}
<feed xmlns="http://www.w3.org/2005/Atom">
<title>${config.name}</title>
<subtitle>${config.description}</subtitle>
<id>${home}</id>
<link href="${home}"/>
<link rel="self" href="${home}feed.xml"/>
<updated>${time(lessons[0]?.added ?? '2026-01-01')}</updated>
<author><name>${config.name}</name></author>
${lessons.map((topic) => html`<entry>
<title>${topic.title}</title>
<id>${home}lessons/${topic.id}/</id>
<link href="${home}lessons/${topic.id}/"/>
<updated>${time(topic.added!)}</updated>
<summary>${topic.short}.</summary>
</entry>
`)}</feed>
`.html;
}

export const sitemap = (addresses: string[]): string => `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${addresses.map((address) => `<url><loc>${escapeHtml(address)}</loc></url>`).join('\n')}
</urlset>
`;

/** Search engines may visit every page. They look for this file only at the start of a domain, so it works when the site has its own domain. */
export const robots = (home: string): string => `User-agent: *\nAllow: /\nSitemap: ${home}sitemap.xml\n`;

/** With this file, a phone can put the site on its home screen like an app. */
export const manifest = (config: Config, colours: Colours): string =>
  JSON.stringify({
    name: config.name,
    short_name: config.name,
    description: config.description,
    start_url: config.base,
    scope: config.base,
    display: 'standalone',
    background_color: colours.bg![config.default_theme],
    theme_color: colours.bg![config.default_theme],
    icons: [
      { src: `${config.base}icon-192.png`, sizes: '192x192', type: 'image/png' },
      { src: `${config.base}icon-512.png`, sizes: '512x512', type: 'image/png' },
      { src: `${config.base}icon-512.png`, sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  }, null, 2);

/** The small icon in the browser tab: the brand mark. It follows the theme of the computer. */
export const favicon = ({ accent }: Colours): string =>
  brandMark.html
    .replace(/<svg [^>]*>/, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${BRAND.grid} ${BRAND.grid}"><style>path{fill:none;stroke:${accent!.light};stroke-width:${BRAND.line};stroke-linecap:round;stroke-linejoin:round}@media (prefers-color-scheme:dark){path{stroke:${accent!.dark}}}</style>`);

/** A page for an old address. It leads to the new one. */
export const movedPage = (to: string): string => html`${{ html: '<!DOCTYPE html>' }}
<html lang="en">
<head>
<meta charset="utf-8">
<title>This page has moved</title>
<link rel="canonical" href="${to}">
<meta http-equiv="refresh" content="0; url=${to}">
</head>
<body><p>This page has moved. <a href="${to}">Go to the new address</a></p></body>
</html>
`.html;
