// Turns the text of a lesson or a note (Markdown) into HTML.
//
// A lesson is normal Markdown with a few extras:
//
//   [image](term:image)          a term: a tap shows its meaning
//   [npm](topic:npm)             a link to a lesson, or to the map when it is not written yet
//   ::: closed Title ... :::     a closed block that the reader can open
//   ::: simplified ... :::       the small box "Simplified here"
//   ::: answer ... :::           the model answer under a question (only in part 11)
//   ::drawing name               a drawing from viz.ts of the same lesson
//   ```bash                      a box with code and a copy button. After the language you can
//                                write a title: ```dockerfile Dockerfile, ```text Output,
//                                or ```prompt A task for the agent (its long lines wrap)
//
// Each "## " title starts one of the 11 parts.

import { Marked, type Tokens } from 'marked';
import { escapeHtml, html, raw, type Html } from '../site/html.ts';
import { icon, mark } from '../site/icons/icons.ts';
import { CONNECTIONS, LEVELS, MISTAKE, PARTS, SUB_TITLES, type PartId } from '../site/names.ts';
import { closedBlock } from '../site/pages/parts.ts';
import type { Site, Topic } from '../site/types.ts';
import { highlight } from './highlight.ts';

/** Part 2 always goes the same way: the problem, the older ways, and why this one won. */
const PROBLEM_STEPS = [SUB_TITLES['what-people-did-before'], SUB_TITLES['why-this-was-the-solution']];

/** Part 8 says who does what. The reader decides, so this part is never left out. */
const AGENT_STEPS = [SUB_TITLES['what-the-agent-can-do'], SUB_TITLES['what-you-decide'], SUB_TITLES['what-you-check-before-you-accept-it']];

/** The same six questions in every lesson. The lesson holds only the answers. */
const SENIOR_QUESTIONS = [
  'What does it cost in money, time and extra complexity?',
  'When would I not use it?',
  'What breaks first, and how do I notice?',
  'How do I go back?',
  'What about security and secrets?',
  'Who else does it touch?',
];

export type LessonText = {
  parts: Record<PartId, Html>;
  sources: Html;
  terms: string[];
  words: number;
};

type Options = {
  site: Site;
  topic: Topic;
  drawings: Record<string, () => Html>;
  fail: (text: string) => never;
};

// --- Small helpers -----------------------------------------------------------

type Section = { title: string; body: string };

const TITLES: Record<string, string> = { ...SUB_TITLES, ...Object.fromEntries(PARTS.map(({ id, title }) => [id, title])) };

/**
 * The title that the page shows. A lesson may still have the first title of a part, like "## See it" for "see-it".
 * So a new title in site/names.ts changes every lesson, and no lesson file needs work.
 */
const titleFor = (title: string): string => TITLES[title.toLowerCase().replaceAll(' ', '-')] ?? title;

/** Cuts Markdown into pieces at every title of one level. Lines inside a code block do not count. */
function cutAt(level: '##' | '###', text: string): { before: string; sections: Section[] } {
  const pieces: { title: string; lines: string[] }[] = [{ title: '', lines: [] }];
  let inCode = false;
  for (const line of text.split('\n')) {
    if (line.startsWith('```')) inCode = !inCode;
    const isTitle = !inCode && line.startsWith(`${level} `);
    if (isTitle) pieces.push({ title: titleFor(line.slice(level.length + 1).trim()), lines: [] });
    else pieces.at(-1)!.lines.push(line);
  }
  const [before, ...sections] = pieces.map(({ title, lines }) => ({ title, body: lines.join('\n').trim() }));
  return { before: before!.body, sections };
}

const countWords = (text: string): number => text.split(/\s+/).filter((word) => /[\p{L}\p{N}]/u.test(word)).length;

/** Closed blocks are extra reading, so they do not count for the reading time. */
const withoutClosedBlocks = (text: string): string => text.replace(/^::: (?:closed|answer)[\s\S]*?^:::\s*$/gm, '');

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
      // Only Markdown and our own blocks. So no script and no file from another server can get into a page.
      html({ text }: Tokens.HTML | Tokens.Tag) {
        return fail(`there is HTML in the text: "${text.trim().slice(0, 40)}". Is it a part of a command? Then put it between backticks.`);
      },
      image({ href }: Tokens.Image) {
        return fail(`there is a picture in the text: "${href}". Make a drawing in viz.ts, with the parts from site/viz/kit.ts.`);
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
          if (token.kind === 'simplified') return html`<aside class="simplified"><p class="simplified-title">Simplified here</p>${body}</aside>`.html;
          return fail(`I do not know the block "::: ${token.kind}". Use "closed", "simplified" or "answer".`);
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
          return draw().html;
        },
      },
    ],
  });

  // --- Parts with their own form ---

  /** Some parts have the same sub titles in every lesson, so the reader knows the way. */
  function steps(body: string, titles: string[]): Html {
    const { before, sections } = cutAt('###', body);
    const found = sections.filter((section) => section.body !== '').map((section) => section.title);
    if (found.join() !== titles.join()) fail(`there must be these sub titles, in this order: ${titles.map((title) => `"### ${title}"`).join(', ')}.`);
    return html`${renderBlock(before)}${sections.map(({ title, body: text }) => html`<h3>${title}</h3>\n${renderBlock(text)}`)}`;
  }

  /** Part 6. Each mistake says what you see, why it happens and how to fix it. */
  function mistakes(body: string): Html {
    const { before, sections } = cutAt('###', body);
    if (sections.length < 3 || sections.length > 5) fail(`"Common mistakes" has ${sections.length} mistakes. It needs 3 to 5.`);
    const items = sections.map(({ title, body: text }) => {
      const match = /^You see: ([\s\S]+?)\nWhy: ([\s\S]+?)\nFix: ([\s\S]+)$/.exec(text);
      if (!match) return fail(`the mistake "${title}" needs three pieces that start with "You see:", "Why:" and "Fix:".`);
      const rows = Object.values(MISTAKE).map((name, index) => html`<div><dt>${name}</dt><dd>${renderBlock(match[index + 1]!)}</dd></div>`);
      return html`<section class="mistake"><h3>${renderLine(title)}</h3><dl>${rows}</dl></section>`;
    });
    return html`${renderBlock(before)}${items}`;
  }

  /** Part 7. First the nuance, then the answers to the six senior questions. */
  function senior(body: string): Html {
    const { before, sections } = cutAt('###', body);
    const list = sections.at(-1);
    if (list?.title !== SUB_TITLES['the-six-questions']) fail(`"Think like a senior" must end with "### ${SUB_TITLES['the-six-questions']}".`);
    const answers = marked.lexer(list!.body).find((token): token is Tokens.List => token.type === 'list')?.items ?? [];
    if (answers.length !== SENIOR_QUESTIONS.length) fail(`"The six questions" has ${answers.length} answers. It needs exactly six.`);
    const first = [before, ...sections.slice(0, -1).map(({ title, body: text }) => `### ${title}\n\n${text}`)].join('\n\n');
    return html`${renderBlock(first)}
<h3>${list!.title}</h3>
<ol class="answers">${answers.map((answer, index) => html`<li><p class="answers-question">${SENIOR_QUESTIONS[index]}</p>${renderBlock(answer.text)}</li>`)}</ol>`;
  }

  /**
   * Part 9. Every line starts with a topic, so it can show the mark of that topic.
   * The lines must say the same as topics.yml, because the map shows those.
   */
  function connections(body: string): Html {
    const { before, sections } = cutAt('###', body);
    const isTogether = (other: Topic) => topic.related.some((link) => link.to === other.id) || other.related.some((link) => link.to === topic.id);
    const belongs: Record<string, (other: Topic) => boolean> = {
      [CONNECTIONS['learn-first']]: (other) => topic.needs.includes(other.id),
      [CONNECTIONS['works-together-with']]: isTogether,
      [CONNECTIONS['comes-after']]: (other) => other.needs.includes(topic.id),
    };
    const named = new Set<string>();
    const groups = sections.map(({ title, body: text }) => {
      const fits = belongs[title] ?? fail(`"How it connects" has the sub title "${title}". Use only: ${Object.keys(belongs).join(', ')}.`);
      const rows = text.split('\n').filter((line) => line.trim() !== '').map((line) => {
        const match = /^- \[([^\]]+)\]\(topic:([\w-]+)\): (.+)$/.exec(line);
        if (!match) return fail(`in "How it connects", this line must look like "- [Name](topic:id): one sentence": ${line}`);
        const other = findTopic(match[2]!);
        if (!fits(other)) fail(`"How it connects" has "${other.id}" under "${title}", but content/topics.yml does not say so.`);
        named.add(other.id);
        return html`<li class="connection area-${other.area}" data-topic="${other.id}">${mark(markOf(other))}<p><a href="${topicAddress(other)}">${match[1]}</a><br>${renderLine(match[3]!)}</p></li>`;
      });
      return html`<h3>${title}</h3><ul class="connections">${rows}</ul>`;
    });
    for (const id of [...topic.needs, ...topic.related.map((link) => link.to)]) {
      if (!named.has(id)) fail(`"How it connects" does not name "${id}", but content/topics.yml says that they are connected.`);
    }
    return html`${renderBlock(before)}${groups}`;
  }

  /** Part 11. Two questions, each in a block to copy, each with a closed model answer. */
  function questions(body: string): Html {
    const { before, sections } = cutAt('###', body);
    const { understand, decide } = SUB_TITLES;
    if (sections.map((section) => section.title).join() !== `${understand},${decide}`) fail(`"Two questions" must have exactly "### ${understand}" and "### ${decide}".`);
    return html`${renderBlock(before)}${sections.map(({ title, body: text }, index) => {
      const match = /^([\s\S]+?)\n+::: answer\n([\s\S]+?)\n:::$/.exec(text);
      if (!match) return fail(`the question "${title}" must end with a "::: answer" block.`);
      const question = match[1]!.replace(/\s*\n\s*/g, ' ').trim();
      return html`<section class="question">
<h3>${index + 1}. ${title}</h3>
<figure class="code copy-block" data-copy-box>
<figcaption>Copy this question</figcaption>
<pre tabindex="0"><code>${copyText(topic, question)}</code></pre>
<button class="button copy-big" type="button" data-copy>${icon('copy', 'icon-small')}<span data-copy-word>Copy question</span></button>
</figure>
${closedBlock(raw('See a good answer'), renderBlock(match[2]!))}
</section>`;
    })}`;
  }

  function lesson(text: string): LessonText {
    const { sections } = cutAt('##', text);
    const titles = sections.map((section) => section.title);
    PARTS.forEach((part, index) => {
      if (titles[index] !== part.title) fail(`part ${index + 1} must be "## ${part.title}", but I found "${titles[index] ?? 'nothing'}".`);
      if (sections[index]!.body === '') fail(`the part "${part.title}" is empty.`);
    });
    if (sections.length > PARTS.length) fail(`there is an extra part: "${titles[PARTS.length]}".`);
    const hint = /<!--([^>]*)-->/.exec(text);
    if (hint) fail(`there is still a hint in the text. Write the real text there: "${hint[1]!.trim()}"`);

    const body = (id: PartId): string => sections[PARTS.findIndex((part) => part.id === id)]!.body;
    const { before: remember, sections: [sources] } = cutAt('###', body('take-it-with-you'));
    if (sources?.title !== SUB_TITLES.sources) fail(`"Take it with you" must end with "### ${SUB_TITLES.sources}".`);

    const parts = Object.fromEntries(PARTS.map(({ id }) => [id, renderPart(id)])) as Record<PartId, Html>;
    function renderPart(id: PartId): Html {
      if (id === 'the-problem') return steps(body(id), PROBLEM_STEPS);
      if (id === 'you-and-the-agent') return steps(body(id), AGENT_STEPS);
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
  const isOutput = title === 'Output';
  return html`<figure class="code${language === 'prompt' && ' code-prompt'}" data-copy-box>
<figcaption>${title}</figcaption>
<pre tabindex="0"><code>${raw(highlight(code, language))}</code></pre>
${!isOutput && html`<button class="copy" type="button" data-copy aria-label="Copy: ${title}">${icon('copy', 'icon-small')}<span data-copy-word>Copy</span></button>`}
</figure>`;
}
