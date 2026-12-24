// The owner writes wishes in a browser on GitHub, in any words and any form. No wish may get lost.

import { expect, test } from '@playwright/test';
import { checkInbox, Problems, readWishes } from '../scripts/content.ts';
import type { Topic } from '../site/types.ts';

const topics = [
  { id: 'docker', status: 'ready', track: 'now' },
  { id: 'npm', status: 'coming', track: 'now' },
  { id: 'http', status: 'coming', track: 'later' },
] as Topic[];

/** An inbox with one line of the owner in the place to write. */
const inbox = (line: string) => `# Inbox

> **Anything to learn, in any words.** One line is enough.

## New: write here
${line}

> **How?** Write a topic or a whole question. Typing mistakes are fine.

## Now

### Containers
- [x] Docker → docker
- [ ] npm → npm

## Later
- [ ] HTTP → http
`;

const problemsOf = (text: string): string[] => {
  const problems = new Problems();
  checkInbox(text, topics, problems);
  return problems.list;
};

test('every way to write a wish works', () => {
  const lines = [
    'Redis', '- Redis', '* Redis', '1. Redis', '- [ ] Redis', '- [] Redis', '[x] Redis', '  Redis  ', // a word
    '# Redis', '## Redis', '### Redis', '> Redis', '> - Redis', 'Redis\r', // signs that a browser may add
    'waht is a mesage queue and wen do i need it ??', 'Testing in production', 'What is C++', '404', '消息队列是什么', // any words
    'npm → what is this arrow', 'https://redis.io/docs', '**Redis**', '> What is Redis.', // things that look like something else
  ];
  for (const line of lines) {
    const wishes = readWishes(inbox(line), topics).filter((wish) => wish.ids.length === 0);
    expect(wishes, line).toMatchObject([{ line: 6, list: 'new' }]);
    expect(line, line).toContain(wishes[0]!.words);
    expect(problemsOf(inbox(line)), line).toEqual([]);
  }
});

test('a wish in the wrong place counts too', () => {
  const text = `Redis\n${inbox('')}`.replace('### Containers', 'Kafka\n### Containers').replace('## Later', 'Nginx\n## Later\nVim');
  expect(readWishes(text, topics).filter((wish) => wish.ids.length === 0)).toMatchObject([
    { words: 'Redis', list: 'new' },
    { words: 'Kafka', list: 'now' },
    { words: 'Nginx', list: 'now' },
    { words: 'Vim', list: 'later' },
  ]);
});

test('titles, areas and explanations are not wishes', () => {
  expect(readWishes(inbox('\n- [ ]\n---'), topics).map((wish) => wish.ids)).toEqual([['docker'], ['npm'], ['http']]);
});

test('"first:" works with every sign in front of it', () => {
  for (const line of ['first: Redis', '- [ ] First : Redis', '> FIRST: Redis']) expect(readWishes(inbox(line), topics)[0], line).toMatchObject({ isFirst: true });
  expect(readWishes(inbox('what comes first: npm or Docker'), topics)[0]).toMatchObject({ isFirst: false });
});

test('an agent hears about everything that it forgot in the inbox', () => {
  expect(problemsOf(inbox('- [ ] What is a port → http'))).toEqual([expect.stringContaining('line 6: this wish has its topic')]);
  expect(problemsOf(inbox('').replace('→ npm', '→ nmp'))).toEqual([expect.stringContaining('a topic that does not exist')]);
  expect(problemsOf(inbox('').replace('[x] Docker', '[ ] Docker'))).toEqual([expect.stringContaining('so tick this line')]);
  expect(problemsOf(inbox('').replace('[ ] npm', '[x] npm'))).toEqual([expect.stringContaining('take the tick away')]);
  expect(problemsOf(inbox('').replace('## Later\n- [ ] HTTP → http\n', '- [ ] HTTP → http\n## Later\n'))).toEqual([expect.stringContaining('"track: now" at "http"')]);
  expect(problemsOf(inbox('').replace('## Later', '## Some day'))).toEqual([expect.stringContaining('the title "## Later" is gone')]);
  expect(problemsOf(inbox('').replace('→ npm', '→ npm, docker'))).toEqual([]);
});
