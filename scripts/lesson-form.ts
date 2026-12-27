// The form of a lesson. It is the same every time, so the reader always knows the way.
//
//   npm run new      writes an empty lesson from this file, with a hint at each place
//   npm run build    compares every lesson with this file, and names everything that is different
//
// The titles of the parts are in site/names.ts. What makes a lesson good is in docs/LESSONS.md.

import { marked, type Token, type Tokens } from 'marked';
import { CONNECTIONS, PARTS, SUB_TITLES, type PartId } from '../site/names.ts';
import type { Sequence } from '../site/viz/kit.ts';
import { countSentences } from './content.ts';

/** Part 7 asks the same six questions in every lesson. The lesson holds only the answers. */
export const SENIOR_QUESTIONS = [
  'What does it cost in money, time and extra complexity?',
  'When would I not use it?',
  'What breaks first, and how do I notice?',
  'How do I go back?',
  'What about security and secrets?',
  'Who else does it touch?',
];

/** Part 6: one mistake in three pieces. */
export const MISTAKE_FORM = /^You see: ([\s\S]+?)\nWhy: ([\s\S]+?)\nFix: ([\s\S]+)$/;

/** Part 11: a question, and its answer in a closed block. */
export const QUESTION_FORM = /^([\s\S]+?)\n+::: answer\n([\s\S]+?)\n:::$/;

const PICTURE = 'Keep this picture in your head';
const TRY = '::: closed Try it in 15 minutes';
const NUANCE = '**The nuance:**';

// --- Reading a lesson --------------------------------------------------------

export type Section = { title: string; body: string };
type Text = { before: string; sections: Section[] };

const TITLES: Record<string, string> = { ...SUB_TITLES, ...Object.fromEntries(PARTS.map(({ id, title }) => [id, title])) };

/**
 * The title that the page shows. A lesson may still have the first title of a part, like "## See it" for "see-it".
 * So a new title in site/names.ts changes every lesson, and no lesson file needs work.
 */
const titleFor = (title: string): string => TITLES[title.toLowerCase().replaceAll(' ', '-')] ?? title;

/** Cuts Markdown into pieces at every title of one level. Lines inside a code block do not count. */
export function cutAt(level: '##' | '###', text: string): Text {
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

/** The text that everybody sees. What is inside a closed block is extra. */
export const withoutClosedBlocks = (text: string): string => text.replace(/^::: (?:closed|answer)[\s\S]*?^:::\s*$/gm, '');

/** The pieces of a text, like a paragraph, a list or a box with code. */
const piecesOf = (text: string): Token[] => marked.lexer(withoutClosedBlocks(text)).filter((token) => token.type !== 'space');

const isParagraph = (text: string): boolean => piecesOf(text).map((piece) => piece.type).join() === 'paragraph';

const listsIn = (text: string): Tokens.List[] => piecesOf(text).filter((piece): piece is Tokens.List => piece.type === 'list');

/** How many points all lists of a text have together. */
const countPoints = (text: string): number => listsIn(text).flatMap((list) => list.items).length;

const isBetween = (least: number, most: number, count: number): boolean => count >= least && count <= most;

// --- The 11 parts ------------------------------------------------------------

/** What must be true for a part, in words, and how the build finds out. */
type Rule = [must: string, isTrue: (part: Text & { text: string; under: (title: string) => string }) => boolean];

type Part = {
  /** What stands in an empty lesson. */
  empty: string;
  rules: Rule[];
};

/** Some parts have the same sub titles in every lesson. */
const subTitles = (...titles: string[]): Rule => [
  `have these sub titles in this order, with a text under each one: ${titles.map((title) => `"### ${title}"`).join(', ')}`,
  ({ sections }) => sections.map((section) => section.title).join() === titles.join() && sections.every((section) => section.body !== ''),
];

const S = SUB_TITLES;
const connections = Object.values(CONNECTIONS);

const FORM: Record<PartId, Part> = {
  'in-short': {
    empty: `<!-- What it is, what goes in and what comes out. Then one thing that the reader can see or run, with its real name. -->`,
    rules: [
      ['be one paragraph of 2 to 4 sentences: the exact answer, and one real thing that you can see or run', ({ text }) => isParagraph(text) && isBetween(2, 4, countSentences(text))],
    ],
  },

  'the-problem': {
    empty: `<!-- What hurts without it, in the app of the coffee shop. Show the real thing: a message, a log, a number. -->

### ${S['what-people-did-before']}

<!-- One to three older ways, and what was wrong with each. -->

### ${S['why-this-was-the-solution']}

<!-- What it does in another way, and what it costs. -->

${PICTURE}:

<!-- One short line for each thing in the picture. -->`,
    rules: [
      ['begin with what hurts in the coffee shop, before the first sub title', ({ before }) => before !== ''],
      subTitles(S['what-people-did-before'], S['why-this-was-the-solution']),
      [`give the picture that stays, with the words "${PICTURE}" under "${S['why-this-was-the-solution']}"`, ({ under }) => under(S['why-this-was-the-solution']).includes(PICTURE)],
    ],
  },

  'see-it': {
    empty: `<!-- One to four short sentences that make the reader want to try. The drawing itself is in viz.ts. -->`,
    rules: [
      ['be one paragraph of at most 4 sentences, because the drawing comes right after it', ({ text }) => isParagraph(text) && countSentences(text) <= 4],
    ],
  },

  'how-it-works': {
    empty: `<!-- What really happens, step by step, with one clear drawing: ::drawing name. It can also be one to play with. -->

### ${S['one-level-deeper']}

<!-- How it really does that, under the first picture. Then the proof: a command and its real output, or a drawing. -->

::: guess <!-- A question about something new that the reader can answer now, like "What does this line print?" -->
<!-- The real answer, and why. -->
:::`,
    rules: [
      ['have at least one drawing that is not in a closed block, like "::drawing layers"', ({ text }) => /^::drawing /m.test(withoutClosedBlocks(text))],
      [`end with "### ${S['one-level-deeper']}"`, ({ sections }) => sections.at(-1)?.title === S['one-level-deeper']],
      [`give a proof under "${S['one-level-deeper']}": a box with a command and its output, or a drawing`, ({ under }) => /^(?:```|::drawing )/m.test(withoutClosedBlocks(under(S['one-level-deeper'])))],
      ['let the reader guess at least once, with a block "::: guess A question?"', ({ text }) => /^::: guess \S.*\?$/m.test(text)],
    ],
  },

  example: {
    empty: `<!-- The app of the coffee shop gets one new piece, or a question gets its answer. Real code, data or logs that you ran yourself. -->

${TRY}
<!-- Small steps that work on a new computer, and how to clean up at the end. -->
:::`,
    rules: [
      ['have a box with code, commands, or a text to copy', ({ text }) => piecesOf(text).some((piece) => piece.type === 'code')],
      [`end with the closed block "${TRY}"`, ({ text }) => text.includes(`${TRY}\n`) && withoutClosedBlocks(text.slice(text.indexOf(TRY))).trim() === ''],
    ],
  },

  'common-mistakes': {
    empty: `### <!-- The mistake in the words of the reader. Make 3 to 5 of these. -->

You see:
Why:
Fix:`,
    rules: [
      ['have 3 to 5 mistakes, each one under its own "### " title', ({ sections }) => isBetween(3, 5, sections.length)],
      ['have three pieces for each mistake, on new lines that start with "You see:", "Why:" and "Fix:"', ({ sections }) => sections.every((section) => MISTAKE_FORM.test(section.body))],
    ],
  },

  'think-like-a-senior': {
    empty: `### <!-- The one nuance that most people miss, as a title. -->

<!-- What surprises people, and why it is so. This is the one stretch of the lesson. -->

### ${S['the-six-questions']}

${SENIOR_QUESTIONS.map((question, index) => `${index + 1}. <!-- ${question} -->`).join('\n')}`,
    rules: [
      [`have one nuance under its own "### " title, and then "### ${S['the-six-questions']}"`, ({ sections }) => sections.length === 2 && sections[0]!.body !== '' && sections[1]!.title === S['the-six-questions']],
      [`have only one list under "${S['the-six-questions']}", with six answers, from 1 to 6`, ({ under }) => {
        const text = under(S['the-six-questions']);
        return piecesOf(text).length === 1 && listsIn(text)[0]?.items.length === SENIOR_QUESTIONS.length;
      }],
    ],
  },

  'you-and-the-agent': {
    empty: `### ${S['what-the-agent-can-do']}

<!-- The typing work, in one or two sentences. Then a good task to copy, with the limits. -->

\`\`\`prompt A task for the agent
<!-- The task. -->
\`\`\`

### ${S['what-you-decide']}

- <!-- 2 to 5 choices with a price. This is the heart of the lesson: the reader decides, the agent types. -->

### ${S['what-you-check-before-you-accept-it']}

1. <!-- 2 to 5 real checks, with commands or places to look. -->`,
    rules: [
      subTitles(S['what-the-agent-can-do'], S['what-you-decide'], S['what-you-check-before-you-accept-it']),
      [`give a task to copy under "${S['what-the-agent-can-do']}", in a box that starts with "\`\`\`prompt A task for the agent"`, ({ under }) => /^```prompt \S/m.test(under(S['what-the-agent-can-do']))],
      [`have a list of 2 to 5 choices under "${S['what-you-decide']}"`, ({ under }) => isBetween(2, 5, countPoints(under(S['what-you-decide'])))],
      [`have a list of 2 to 5 checks under "${S['what-you-check-before-you-accept-it']}"`, ({ under }) => isBetween(2, 5, countPoints(under(S['what-you-check-before-you-accept-it'])))],
    ],
  },

  'how-it-connects': {
    empty: connections.map((title) => `### ${title}\n\n- <!-- [Name](topic:id): one sentence. No topic here? Then take the sub title out. -->`).join('\n\n'),
    rules: [
      [`have only these sub titles, in this order, and none of them empty: ${connections.map((title) => `"### ${title}"`).join(', ')}`, ({ sections }) => {
        const titles = sections.map((section) => section.title);
        return sections.length > 0 && titles.join() === connections.filter((title) => titles.includes(title)).join() && sections.every((section) => section.body !== '');
      }],
    ],
  },

  'take-it-with-you': {
    empty: `- <!-- Three lines to remember, each in one or two short sentences. -->

### ${S.sources}

- <!-- 2 to 5 official pages, each like this: [Name](https://address), who wrote it -->

<!-- The versions that you used, in one sentence. -->`,
    rules: [
      [`have exactly 3 lines to remember, as a list, and then "### ${S.sources}"`, ({ before, sections }) => countPoints(before) === 3 && sections.length === 1 && sections[0]!.title === S.sources],
      [`have 2 to 5 sources, each on a line like "- [Name](https://address), who wrote it"`, ({ under }) => {
        const good = under(S.sources).match(/^- \[[^\]]+\]\(https:\/\/[^)\s]+\), \S.*$/gm)?.length ?? 0;
        return isBetween(2, 5, good) && good === countPoints(under(S.sources));
      }],
    ],
  },

  'two-questions': {
    empty: `### ${S.understand}

<!-- "Explain why ..." or "What happens when ..." -->

::: answer
<!-- A short model answer. -->

${NUANCE} <!-- What most people forget. -->
:::

### ${S.decide}

<!-- A small real situation in the coffee shop, with a choice that has a price. -->

::: answer
<!-- What you do first, what you do next, and why. -->

${NUANCE} <!-- What most people forget. -->
:::`,
    rules: [
      subTitles(S.understand, S.decide),
      ['have a "::: answer" block at the end of each question', ({ sections }) => sections.every((section) => QUESTION_FORM.test(section.body))],
      [`end each answer with a paragraph that starts with "${NUANCE}"`, ({ sections }) => sections.every((section) => QUESTION_FORM.exec(section.body)?.[2]!.split(/\n\s*\n/).at(-1)!.startsWith(NUANCE))],
    ],
  },
};

/** An empty lesson, with a hint at each place. */
export const EMPTY_LESSON = `${PARTS.map(({ id, title }) => `## ${title}\n\n${FORM[id].empty}`).join('\n\n')}\n`;

/** The drawings of an empty lesson. */
export const EMPTY_VIZ = `// The drawings of this lesson. All parts are in site/viz/kit.ts.
//
// The idea of "See it": <one sentence>
// <the question that the reader can ask the drawing, like "what happens when I type another line?">
//
// Show the real thing: real text, a real small page, real numbers. Better than five answers that you wrote
// is a small model of the thing, so the reader can try an own idea. See "Drawings" in docs/DESIGN.md.
// <the controls: a tap, a choice, a slider, a field to type in, or boxes to tap. Do things happen one after the other? Then use "sequence">

import { arrow, box, figure, flow, seeIt } from '../../../../site/viz/kit.ts';

type State = { isOn: boolean };

export default seeIt<State>({
  kind: 'Switch',
  title: '<a short title>',
  start: { isOn: false },
  draw: ({ isOn }) => flow(box({ label: 'Before' }), arrow(), box({ label: isOn ? 'With' : 'Without', look: isOn ? 'topic' : 'dashed' })),
  words: ({ isOn }) => (isOn ? '<what the reader sees after a tap>' : '<what the reader sees first>'),
  controls: [
    { label: 'Without', tap: () => ({ isOn: false }), on: ({ isOn }) => !isOn },
    { label: 'With', tap: () => ({ isOn: true }), on: ({ isOn }) => isOn },
  ],
});

/** Drawings for the text. "::drawing steps" in lesson.md shows this one. A seeIt or a sequence works here too. */
export const drawings = {
  steps: () => figure(flow(box({ label: '<first>' }), arrow(), box({ label: '<then>' })), '<one or two sentences that say the same>'),
};
`;

/** Every hint must be gone when the lesson is ready. */
const hintLeft = (text: string, hints: string[]): string[] => {
  const hint = hints.find((item) => text.includes(item));
  return hint ? [`there is still a hint in the file. Write the real text there: ${hint}`] : [];
};

/** The types check the form of the drawings. So here we only look for hints. */
export const vizProblems = (code: string): string[] => hintLeft(code, EMPTY_VIZ.match(/<[a-z][^<>]*>/g)!);

/** The reader wants to keep a sequence in the head. So it has a few steps, and each one shows something new. */
export function sequenceProblems({ steps }: Sequence): string[] {
  const problems = isBetween(3, 7, steps.length) ? [] : [`the sequence has ${steps.length} steps. It needs 3 to 7, so the reader can keep them in the head.`];
  steps.forEach(({ name, drawing, words }, index) => {
    const step = `step ${index + 1}, "${name}"`;
    if (/[.!?:]$/.test(name)) problems.push(`${step}: write the name without a sign at the end. The page adds a full stop.`);
    if (countSentences(words) > 2) problems.push(`${step}: the words have more than two sentences. Keep the two best ones, or make two steps.`);
    if (index > 0 && drawing.html === steps[index - 1]!.drawing.html) problems.push(`${step}: the drawing is the same as in the step before. The reader must see what happens.`);
  });
  return problems;
}

/** These lessons get "One level deeper" next. Until then, only their old rules count. Take a name out when its lesson is ready. */
const NEXT: readonly string[] = ['docker', 'npm', 'html-and-css', 'http-and-apis', 'work-with-agents', 'postman', 'bootstrap', 'zshrc'];

/** Compares lesson.md with the form. Returns everything that is different, in words. */
export function lessonProblems(text: string, lesson: string): string[] {
  const { before, sections } = cutAt('##', text);
  if (before !== '') return [`the first line must be "## ${PARTS[0].title}", but there is a text before it. The page writes the title by itself.`];

  const titles = sections.map((section) => section.title);
  const wrongTitle = PARTS.findIndex((part, index) => part.title !== titles[index]);
  if (wrongTitle >= 0) return [`part ${wrongTitle + 1} must be "## ${PARTS[wrongTitle]!.title}", but I found "${titles[wrongTitle] ?? 'nothing'}".`];
  if (sections.length > PARTS.length) return [`there is an extra part: "${titles[PARTS.length]}".`];

  const hint = hintLeft(text, EMPTY_LESSON.match(/<!--.*?-->/g)!);
  if (hint.length > 0) return hint;

  return PARTS.flatMap(({ id, title }, index) => {
    const { body } = sections[index]!;
    if (body === '') return [`the part "${title}" is empty.`];
    const pieces = cutAt('###', body);
    const under = (name: string) => pieces.sections.find((section) => section.title === name)?.body ?? '';
    const rules = id === 'how-it-works' && NEXT.includes(lesson) ? FORM[id].rules.slice(0, 1) : FORM[id].rules;
    return rules.filter(([, isTrue]) => !isTrue({ ...pieces, text: body, under })).map(([must]) => `"${title}" must ${must}.`);
  });
}
