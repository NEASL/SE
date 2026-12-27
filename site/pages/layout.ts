// The frame around every page: head, header with the five tabs, and footer.

import { createHash } from 'node:crypto';
import { html, raw, type Html } from '../html.ts';
import { brandMark, icon, markShapes } from '../icons/icons.ts';
import { TABS } from '../names.ts';
import { KEYS } from '../scripts/storage.ts';
import type { Config } from '../types.ts';

export type Tab = keyof typeof TABS;

const addressOf = (tab: Tab): string => (tab === 'start' ? '' : `${tab}/`);

/** The files that the build made. Their names change when their content changes. */
export type Assets = {
  styles: string;
  main: string;
  map: string;
  search: string;
  font: string;
  themeColours: { dark: string; light: string };
};

export type Page = {
  /** The address after the base, like "lessons/docker/". */
  address: string;
  title: string;
  description: string;
  tab?: Tab;
  /** Extra class for the body, for a page with its own layout. */
  className?: string;
  /** Extra scripts and styles for this page only. */
  scripts?: string[];
  styles?: string[];
  /** The preview picture in chats and on social media. */
  picture?: string;
  type?: 'website' | 'article';
  body: Html;
};

/**
 * Runs before the page is drawn, so the right theme is there from the start.
 * It also tells the styles that JavaScript works.
 */
const themeScript = (assets: Assets): string =>
  `(function(d){d.classList.add('js');try{var t=localStorage.getItem('${KEYS.theme}');if(t==='dark'||t==='light')d.dataset.theme=t}catch(e){}document.querySelector('meta[name=theme-color]').content=${JSON.stringify(assets.themeColours)}[d.dataset.theme]})(document.documentElement)`;

/**
 * Tells the browser: load only files of this site, and run only our own scripts.
 * So nothing from another server gets into a page, also when somebody makes a mistake later.
 * The one script inside the page gets a fingerprint, so the browser knows that it is ours.
 */
const allowed = (script: string): string =>
  [
    "default-src 'none'",
    `script-src 'self' 'sha256-${createHash('sha256').update(script).digest('base64')}'`,
    "style-src 'self'",
    "img-src 'self'",
    "font-src 'self'",
    "connect-src 'self'",
    "manifest-src 'self'",
    "base-uri 'none'",
    "form-action 'none'",
  ].join('; ');

export function layout(page: Page, config: Config, assets: Assets, origin: string): string {
  const { base, name } = config;
  const title = page.address === '' ? name : `${page.title} · ${name}`;
  const address = `${origin}${base}${page.address}`;
  const script = themeScript(assets);

  return html`${raw('<!DOCTYPE html>')}
<html lang="en" data-theme="${config.default_theme}">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${allowed(script)}">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${title}</title>
<meta name="description" content="${page.description}">
<meta name="theme-color" content="${assets.themeColours[config.default_theme]}">
<script>${raw(script)}</script>
<link rel="preload" href="${assets.font}" as="font" type="font/woff2" crossorigin>
${[assets.styles, ...(page.styles ?? [])].map((file) => html`<link rel="stylesheet" href="${file}">\n`)}<link rel="canonical" href="${address}">
<link rel="icon" href="${base}favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="${base}apple-touch-icon.png">
<link rel="manifest" href="${base}manifest.webmanifest">
<link rel="alternate" href="${base}feed.xml" type="application/atom+xml" title="${name}: new lessons">
<meta property="og:site_name" content="${name}">
<meta property="og:type" content="${page.type ?? 'website'}">
<meta property="og:title" content="${page.title}">
<meta property="og:description" content="${page.description}">
<meta property="og:url" content="${address}">
<meta property="og:image" content="${origin}${base}previews/${page.picture ?? 'site'}.png">
<meta property="og:image:alt" content="${page.title}. ${page.description}">
<meta name="twitter:card" content="summary_large_image">
<script type="module" src="${assets.main}"></script>
${(page.scripts ?? []).map((script) => html`<script type="module" src="${script}"></script>\n`)}</head>
<body${page.className ? html` class="${page.className}"` : ''} data-base="${base}">
<a class="skip" href="#content">Skip to the text</a>
${markShapes}
<header class="header">
<div class="header-inner">
<a class="brand" href="${base}">${brandMark}<span>${name}</span></a>
<nav class="tabs" aria-label="Tabs">
${(Object.keys(TABS) as Tab[]).map((tab) => html`<a class="tab" href="${base}${addressOf(tab)}"${tab === page.tab ? raw(' aria-current="page"') : ''}><span class="tab-pill">${icon(tab)}</span><span class="tab-name">${TABS[tab]}</span></a>\n`)}</nav>
<button class="theme needs-js" type="button" data-theme-button aria-label="Switch between dark and light"><span class="theme-circle">${icon('moon', 'icon-small theme-dark')}${icon('sun', 'icon-small theme-light')}</span></button>
</div>
</header>
<main id="content">
${page.body}
</main>
<footer class="footer"><p><a href="${base}feed.xml">New lessons feed</a><span>Texts: <a href="${base}licences/texts.txt">CC BY 4.0</a></span><span>Code: <a href="${base}licences/code.txt">MIT</a></span><span>Font: <a href="${base}licences/inter-font.txt">Inter, OFL</a></span></p></footer>
</body>
</html>
`.html;
}
