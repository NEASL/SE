// The page for an address that does not exist.

import { html, type Html } from '../html.ts';
import { icon } from '../icons/icons.ts';
import { TABS } from '../names.ts';

export const notFoundPage = (base: string): Html => html`<div class="empty">
<span class="empty-circle">${icon('compass', 'icon-empty')}</span>
<h1 class="empty-title" tabindex="-1">This page does not exist</h1>
<p class="empty-text">Maybe the address has a typing mistake. Your progress is still here.</p>
<p class="button-row"><a class="button button-main" href="${base}">Go to ${TABS.start}</a><a class="button" href="${base}lessons/">See all lessons</a></p>
</div>`;
