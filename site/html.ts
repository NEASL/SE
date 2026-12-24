// A small helper to write HTML in a safe way.
//
//   html`<p>${name}</p>`
//
// A normal value is made harmless first, so "<" becomes "&lt;".
// HTML that comes out of another html`...` stays as it is.
// In a text, false shows nothing. In an attribute it is a word: aria-pressed="false".

export type Html = { readonly html: string };

const HARMLESS: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export const escapeHtml = (text: string): string => text.replace(/[&<>"']/g, (sign) => HARMLESS[sign]!);

/** Marks text as finished HTML. Use it only for text that this repo made itself. */
export const raw = (text: string): Html => ({ html: text });

function toHtml(value: unknown): string {
  if (value === null || value === undefined || value === false) return '';
  if (Array.isArray(value)) return value.map(toHtml).join('');
  if (typeof value === 'object' && 'html' in value) return (value as Html).html;
  return escapeHtml(String(value));
}

export function html(parts: TemplateStringsArray, ...values: unknown[]): Html {
  let text = parts[0]!;
  values.forEach((value, index) => {
    const isAttribute = parts[index]!.endsWith('="');
    text += (isAttribute && value === false ? 'false' : toHtml(value)) + parts[index + 1]!;
  });
  return { html: text };
}
