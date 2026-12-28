// Turns the text of a lesson or a note (Markdown) into HTML.
//
// A lesson is normal Markdown with a few extras:
//
//   [image](term:image)          a term: a tap shows its meaning
//   [npm](topic:npm)             a link to a lesson, or to the map when it is not written yet
//   ::: closed Title ... :::     a closed block that the reader can open
//   ::: guess Question ... :::   the reader guesses first, and then opens the real answer
//   ::: simplified ... :::       the small box "Simplified here"
//   ::: answer ... :::           the model answer under a question (only in part 11)
//   ::drawing name               a drawing from viz.ts of the same lesson, still or to play with
//   ```bash                      a box with code and a copy button. After the language you can
//                                write a title: ```dockerfile Dockerfile, ```text Output,
//                                or ```prompt A task for the agent (its long lines wrap)
//
// Each "## " title starts one of the 11 parts. What belongs in each part is in scripts/lesson-form.ts.

import { Marked, type Tokens } from 'marked';
import { escapeHtml, html, raw, type Html } from '../site/html.ts';
import { icon, mark } from '../site/icons/icons.ts';
import { CONNECTIONS, LEVELS, MISTAKE, PARTS, type PartId } from '../site/names.ts';
import { closedBlock } from '../site/pages/parts.ts';
import { playBox } from '../site/pages/see-it.ts';
import type { Site, Topic } from '../site/types.ts';
import type { Drawing } from '../site/viz/kit.ts';
import { highlight } from './highlight.ts';
import { cutAt, MISTAKE_FORM, QUESTION_FORM, SENIOR_QUESTIONS, withoutClosedBlocks, type Section } from './lesson-form.ts';

export type LessonText = {
  parts: Record<PartId, Html>;
  sources: Html;
  terms: string[];
  words: number;
};

type Options = {
  site: Site;
  topic: Topic;
  drawings: Record<string, Drawing>;
  fail: (text: string) => never;
};

// --- Small helpers -----------------------------------------------------------

export const countWords = (text: string): number => text.split(/\s+/).filter((word) => /[\p{L}\p{N}]/u.test(word)).length;

/** The text that a reader copies into a chat. It always has the same form. */
export function copyText(topic: Topic, question: string): string {
  return [
    `I am learning: ${topic.title} (level ${topic.level} of 3: ${LEVELS[topic.level].toLowerCase()}).`,
    'Story: a small coffee shop app with a menu page, an order service and a database.',
    '',
    `Question: ${question}`,
    '',
    'My answer: (write your answer here)',
    '',
    'Please check my answer. Say what is right, what is missing, and one nuance a senior engineer would add. Use simple English and short sentences.',
  ].join('\n');
}

// --- The renderer ------------------------------------------------------------

export function createRenderer({ site, topic, drawings, fail }: Options) {
  const { base } = site.config;
  const usedTerms = new Set<string>();
  const marked = new Marked({ gfm: true });

  const renderBlock = (text: string): Html => raw(marked.parse(text, { async: false }));
  const renderLine = (text: string): Html => raw(marked.parseInline(text, { async: false }));

  const findTopic = (id: string): Topic =>
    site.topics.find((item) => item.id === id) ?? fail(`there is a link to the topic "${id}", but that topic does not exist.`);

  const topicAddress = (item: Topic): string =>
    item.status === 'ready' ? `${base}lessons/${item.id}/` : `${base}map/#${item.id}`;

  marked.use({
    renderer: {
      link({ href, tokens }: Tokens.Link) {
        const text = this.parser.parseInline(tokens);
        if (href.startsWith('term:')) {
          const id = href.slice(5);
          if (!site.terms.some((term) => term.id === id)) fail(`there is a link to the term "${id}", but it is not in content/terms.yml.`);
          usedTerms.add(id);
          return `<a class="term" href="${base}terms/#${id}" data-term="${id}">${text}</a>`;
        }
        if (href.startsWith('topic:')) return `<a href="${topicAddress(findTopic(href.slice(6)))}">${text}</a>`;
        if (/^https:\/\//.test(href)) return `<a href="${escapeHtml(href)}" rel="noopener">${text}</a>`;
        return fail(`the link "${href}" must start with "topic:", "term:" or "https://".`);
      },
      // The page itself draws the big titles and the thin lines between the parts, so every lesson looks the same.
      heading({ tokens, depth }: Tokens.Heading) {
        if (depth !== 3) fail(`there is a title that starts with "${'#'.repeat(depth)} ". Inside a part, use only "### ".`);
        return `<h3>${this.parser.parseInline(tokens)}</h3>\n`;
      },
      hr() {
        return fail('there is a line "---" in the text. Take it out: the page draws the lines between the parts by itself.');
      },
      // Only Markdown and our own blocks. So no script and no file from another server can get into a page.
      html({ text }: Tokens.HTML | Tokens.Tag) {
        return fail(`there is HTML in the text: "${text.trim().slice(0, 40)}". Is it a part of a command? Then put it between backticks.`);
      },
      image({ href }: Tokens.Image) {
        return fail(`there is a picture in the text: "${href}". Make a drawing in viz.ts, see site/viz/kit.ts.`);
      },
      // An option like --pull stays in one piece. At the end of a line, a browser would cut it after the hyphens.
      codespan({ text }: Tokens.Codespan) {
        const words = text.split(' ').map((word) => (/^-\S{1,20}$/.test(word) ? `<span class="option">${escapeHtml(word)}</span>` : escapeHtml(word)));
        return `<code>${words.join(' ')}</code>`;
      },
      code({ text, lang }: Tokens.Code) {
        const [language = 'text', ...title] = (lang ?? '').split(' ');
        const name = title.join(' ') || (['bash', 'sh', 'zsh'].includes(language) ? 'Terminal' : 'Code');
        return codeBlock(text, language, name).html;
      },
      table(token: Tokens.Table) {
        const cells = (row: Tokens.TableCell[], tag: string) =>
          row.map((cell) => `<${tag}${tag === 'th' ? ' scope="col"' : ''}>${this.parser.parseInline(cell.tokens)}</${tag}>`).join('');
        const rows = token.rows.map((row) => `<tr>${cells(row, 'td')}</tr>`).join('');
        return `<div class="table"><table><thead><tr>${cells(token.header, 'th')}</tr></thead><tbody>${rows}</tbody></table></div>`;
      },
    },
    extensions: [
      {
        name: 'box',
        level: 'block',
        start: (text) => text.match(/^::: /m)?.index,
        tokenizer(text) {
          const match = /^::: (\w+)(?: ([^\n]*))?\n([\s\S]*?)\n:::(?:\n|$)/.exec(text);
          if (!match) return undefined;
          const [whole, kind, title = '', body = ''] = match;
          return { type: 'box', raw: whole, kind, title, tokens: this.lexer.blockTokens(body, []) };
        },
        renderer(token) {
          const body = raw(this.parser.parse(token.tokens ?? []));
          if (token.kind === 'closed') return closedBlock(renderLine(token.title), body).html;
          if (token.kind === 'guess') return closedBlock(html`<span class="guess-first">Your guess first</span>${renderLine(token.title)}`, body).html;
          if (token.kind === 'simplified') return html`<aside class="simplified"><p class="simplified-title">Simplified here</p>${body}</aside>`.html;
          return fail(`I do not know the block "::: ${token.kind}". Use "closed", "guess", "simplified" or "answer".`);
        },
      },
      {
        name: 'drawing',
        level: 'block',
        start: (text) => text.match(/^::drawing /m)?.index,
        tokenizer(text) {
          const match = /^::drawing ([\w-]+)(?:\n|$)/.exec(text);
          return match ? { type: 'drawing', raw: match[0], name: match[1] } : undefined;
        },
        renderer(token) {
          const draw = drawings[token.name] ?? fail(`viz.ts has no drawing with the name "${token.name}".`);
          if (typeof draw !== 'function') return playBox(draw, site.config.reading_speed, token.name).html;
          const drawing = draw().html;
          if (!drawing.startsWith('<figure')) fail(`in viz.ts, the drawing "${token.name}" must begin with figure(...). It needs one or two sentences that say the same in words.`);
          return drawing;
        },
      },
    ],
  });

  // --- Parts with their own form. The build has compared them with scripts/lesson-form.ts already ---

  /** Parts 2 and 8 have the same sub titles in every lesson. */
  function withSubTitles(body: string): Html {
    const { before, sections } = cutAt('###', body);
    return html`${renderBlock(before)}${sections.map(({ title, body: text }) => html`<h3>${title}</h3>\n${renderBlock(text)}`)}`;
  }

  /** Part 6. Each mistake says what you see, why it happens and how to fix it. */
  function mistakes(body: string): Html {
    const { before, sections } = cutAt('###', body);
    const items = sections.map(({ title, body: text }) => {
      const [, ...pieces] = MISTAKE_FORM.exec(text)!;
      const rows = Object.values(MISTAKE).map((name, index) => html`<div><dt>${name}</dt><dd>${renderBlock(pieces[index]!)}</dd></div>`);
      return html`<section class="mistake"><h3>${renderLine(title)}</h3><dl>${rows}</dl></section>`;
    });
    return html`${renderBlock(before)}${items}`;
  }

  /** Part 7. First the nuance, then the answers to the six senior questions. */
  function senior(body: string): Html {
    const { before, sections } = cutAt('###', body);
    const [nuance, questions] = sections as [Section, Section];
    const answers = marked.lexer(questions.body).find((token): token is Tokens.List => token.type === 'list')!.items;
    return html`${renderBlock(before)}<h3>${renderLine(nuance.title)}</h3>
${renderBlock(nuance.body)}
<h3>${questions.title}</h3>
<ol class="answers">${answers.map((answer, index) => html`<li><p class="answers-question">${SENIOR_QUESTIONS[index]}</p>${renderBlock(answer.text)}</li>`)}</ol>`;
  }

  /**
   * Part 9. Every line starts with a topic, so it can show the mark of that topic.
   * The lines must say the same as topics.yml, because the map shows those.
   * A newer topic may be missing in the text. Then its line comes from topics.yml, so no lesson ever forgets a neighbour.
   */
  function connections(body: string): Html {
    const { before, sections } = cutAt('###', body);
    const linkFrom = (other: Topic) => other.related.find((link) => link.to === topic.id);
    const belongs: Record<string, (other: Topic) => boolean> = {
      [CONNECTIONS['learn-first']]: (other) => topic.needs.includes(other.id),
      [CONNECTIONS['works-together-with']]: (other) => topic.related.some((link) => link.to === other.id) || linkFrom(other) !== undefined,
      [CONNECTIONS['comes-after']]: (other) => other.needs.includes(topic.id),
    };
    const named = new Set<string>();
    const row = (other: Topic, name: string, words: Html) => {
      named.add(other.id);
      return html`<li class="connection area-${other.area}" data-topic="${other.id}">${mark(markOf(other))}<p><a href="${topicAddress(other)}">${name}</a><br>${words}</p></li>`;
    };
    const written = new Map(sections.map(({ title, body: text }) => [title, text.split('\n').filter((line) => line.trim() !== '').map((line) => {
      const match = /^- \[([^\]]+)\]\(topic:([\w-]+)\): (.+)$/.exec(line);
      if (!match) return fail(`in "How it connects", this line must look like "- [Name](topic:id): one sentence": ${line}`);
      const other = findTopic(match[2]!);
      if (!belongs[title]!(other)) fail(`"How it connects" has "${other.id}" under "${title}", but content/topics.yml does not say so.`);
      return row(other, match[1]!, renderLine(match[3]!));
    })]));
    for (const id of [...topic.needs, ...topic.related.map((link) => link.to)]) {
      if (!named.has(id)) fail(`"How it connects" does not name "${id}", but content/topics.yml says that they are connected.`);
    }
    const groups = Object.entries(belongs).map(([title, isNeighbour]) => {
      const newer = site.topics.filter((other) => isNeighbour(other) && !named.has(other.id)).map((other) => row(other, other.title, html`${linkFrom(other)?.why ?? other.short}.`));
      const rows = [...(written.get(title) ?? []), ...newer];
      return rows.length > 0 && html`<h3>${title}</h3><ul class="connections">${rows}</ul>`;
    });
    return html`${renderBlock(before)}${groups}`;
  }

  /** A question as plain text for a chat: a paragraph is one line, and code keeps its lines. */
  function plainText(text: string): string {
    const blocks = marked.lexer(text).filter((token) => token.type !== 'space');
    return blocks.map((token) => {
      if (token.type === 'paragraph') return token.raw.trim().replace(/\s*\n\s*/g, ' ');
      if (token.type !== 'code') return token.raw.trim();
      const title = (token as Tokens.Code).lang?.split(' ').slice(1).join(' ');
      return title ? `${title}:\n${token.text}` : token.text;
    }).join('\n\n');
  }

  /** Part 11. Two questions, each in a block to copy, each with a closed model answer. */
  function questions(body: string): Html {
    const { before, sections } = cutAt('###', body);
    return html`${renderBlock(before)}${sections.map(({ title, body: text }, index) => {
      const [, words, answer] = QUESTION_FORM.exec(text)!;
      return html`<section class="question">
<h3>${index + 1}. ${title}</h3>
<figure class="code copy-block" data-copy-box>
<figcaption>Copy this question</figcaption>
<pre tabindex="0"><code>${copyText(topic, plainText(words!))}</code></pre>
<button class="button copy-big" type="button" data-copy>${icon('copy', 'icon-small')}<span data-copy-word>Copy question</span></button>
</figure>
${closedBlock('See a good answer', renderBlock(answer!))}
</section>`;
    })}`;
  }

  function lesson(text: string): LessonText {
    const { sections } = cutAt('##', text);
    const body = (id: PartId): string => sections[PARTS.findIndex((part) => part.id === id)]!.body;
    const { before: remember, sections: [sources] } = cutAt('###', body('take-it-with-you'));
    const parts = Object.fromEntries(PARTS.map(({ id }) => [id, renderPart(id)])) as Record<PartId, Html>;
    function renderPart(id: PartId): Html {
      if (id === 'the-problem' || id === 'you-and-the-agent') return withSubTitles(body(id));
      if (id === 'common-mistakes') return mistakes(body(id));
      if (id === 'think-like-a-senior') return senior(body(id));
      if (id === 'how-it-connects') return connections(body(id));
      if (id === 'take-it-with-you') return renderBlock(remember);
      if (id === 'two-questions') return questions(body(id));
      return renderBlock(body(id));
    }
    return { parts, sources: renderBlock(sources!.body), terms: [...usedTerms], words: countWords(withoutClosedBlocks(text)) };
  }

  return { lesson, renderBlock, usedTerms };
}

/** The mark of a topic before the browser knows the progress of the reader. */
export const markOf = (topic: Topic): 'now' | 'later' | 'coming' => (topic.status === 'coming' ? 'coming' : topic.track);

/**
 * A box with code. Output of a command has no copy button: there is nothing to run.
 * The language "prompt" is a task for an agent. That is normal text, so long lines wrap.
 */
function codeBlock(code: string, language: string, title: string): Html {
  const isOutput = title.startsWith('Output');
  return html`<figure class="code${language === 'prompt' && ' code-prompt'}" data-copy-box>
<figcaption>${title}</figcaption>
<pre tabindex="0"><code>${raw(highlight(code, language))}</code></pre>
${!isOutput && html`<button class="copy" type="button" data-copy aria-label="Copy: ${title}">${icon('copy', 'icon-small')}<span data-copy-word>Copy</span></button>`}
</figure>`;
}
