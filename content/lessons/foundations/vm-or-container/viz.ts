// The drawings of this lesson. Their parts are in site/viz/kit.ts, and the look of the copies is in viz.css.
//
// The idea of "See it": copies in VMs and copies in containers do the same work, until a kernel stops.
// The question of the reader: "what stops together, and what does the thicker wall cost?"
//
// All numbers and outputs are real. The server: Debian 13 with 2 GB of memory and nothing else on it.
// On it, the same Alpine Linux 3.25 once as a container and once as a VM with 512 MB. The service: Node.js 26 and Express 5.

import { html, raw, type Html } from '../../../../site/html.ts';
import { lines, part, parts, seeIt, table } from '../../../../site/viz/kit.ts';

// --- "See it" ---------------------------------------------------------------------

/** What the server used before our first program started, and what one order service needs. In MB. */
const SYSTEM = 205;
const SERVICE = 24;
const MOST = 24;

type State = { copies: number; stopped: 'nothing' | 'program' | 'kernel' };

const inWords = (megabytes: number): string => (megabytes < 1000 ? `${megabytes} MB` : `${(megabytes / 1000).toFixed(1)} GB`);

const stop = (isStopped: boolean) => isStopped && raw(' v-stopped');
const program = (isStopped: boolean): Html => html`<span class="v-program${stop(isStopped)}"></span>`;
const kernel = (isStopped: boolean): Html => html`<span class="v-kernel${stop(isStopped)}"></span>`;
/** All places of one side. The first copy is at the bottom, and a free place is there too, so nothing jumps. */
const IN_A_ROW = 6;
const placesFor = (draw: (copy: number) => Html, copies: number): Html =>
  html`<div class="v-copies">${Array.from({ length: MOST }, (_, place) => {
    const row = Math.floor((MOST - 1 - place) / IN_A_ROW);
    const copy = row * IN_A_ROW + (place % IN_A_ROW);
    return html`<span class="v-place${copy >= copies && raw(' v-free')}">${draw(copy)}</span>`;
  })}</div>`;

/** The name of a side stands right under its lines, so it says what a line is. */
const name = (label: string, note: string): Html => html`<div><span class="d-label">${label}</span><span class="d-note">${note}</span></div>`;

export default seeIt<State>({
  kind: 'Break it',
  title: 'What stops together?',
  start: { copies: 12, stopped: 'nothing' },
  draw: ({ copies, stopped }) => {
    const isHit = (copy: number) => stopped !== 'nothing' && copy === 0;
    const left = { nothing: copies, program: copies - 1, kernel: copies - 1 }[stopped];
    const memory = [copies * (SYSTEM + SERVICE), copies * SERVICE].map(inWords);
    return parts(
      html`<div class="v-sides">
        <div class="v-side">${placesFor((copy) => html`${program(isHit(copy))}${kernel(stopped === 'kernel' && copy === 0)}`, copies)}</div>
        <div class="v-side">${placesFor((copy) => program(stopped === 'kernel' || isHit(copy)), copies)}${kernel(stopped === 'kernel')}</div>
        ${name('In VMs', 'one kernel each')}
        ${name('In containers', 'one kernel for all')}
      </div>`,
      table(
        ['', 'VMs', 'Containers'],
        ['Still running', `${left} of ${copies}`, stopped === 'kernel' ? { text: `0 of ${copies}`, look: 'warn' } : `${left} of ${copies}`],
        ['Memory', memory[0]!, memory[1]!],
      ),
    );
  },
  words: ({ copies, stopped }) => {
    if (copies === 1 && stopped !== 'nothing') return 'With only one copy, both sides look the same. Add some more.';
    if (stopped === 'program') return 'The program in one copy stopped. All the others go on, on both sides.';
    if (stopped === 'kernel') return `A kernel stopped, and everything on it stops too. That is one VM, but all ${copies} containers.`;
    return copies === 1 ? 'One copy on each side. The VM started a whole computer for it.' : `Both sides do the same work. But the VMs started ${copies} more kernels for it, each with a whole system around it.`;
  },
  controls: [
    { ask: 'Copies', from: 1, to: MOST, at: ({ copies }) => copies, says: ({ copies }) => String(copies), move: (state, copies) => ({ ...state, copies }) },
    {
      ask: 'What stops?',
      choose: [
        { label: 'Nothing', on: ({ stopped }) => stopped === 'nothing', tap: (state) => ({ ...state, stopped: 'nothing' }) },
        { label: 'One program', on: ({ stopped }) => stopped === 'program', tap: (state) => ({ ...state, stopped: 'program' }) },
        { label: 'One kernel', on: ({ stopped }) => stopped === 'kernel', tap: (state) => ({ ...state, stopped: 'kernel' }) },
      ],
    },
  ],
});

// --- Drawing to play with in the text: the same Linux, once as a container and once as a VM ---

type Question = 'kernel' | 'files' | 'programs' | 'memory';

const SERVER_KERNEL = '6.12.122+deb13-amd64';
const ALPINE = 'Alpine Linux v3.25';

/** What each place answers. "same" marks an answer that comes from the server. */
const ANSWERS: Record<Question, { command: string; server: string[]; container: string[]; vm: string[]; isShared: boolean; words: string }> = {
  kernel: {
    command: 'uname -r',
    server: [SERVER_KERNEL],
    container: [SERVER_KERNEL],
    vm: ['7.3.9-0-virt'],
    isShared: true,
    words: 'The container has no kernel, so the one of the server answers. The VM started its own, and here it is even newer.',
  },
  files: {
    command: 'grep PRETTY /etc/os-release',
    server: ['PRETTY_NAME="Debian GNU/Linux 13 (trixie)"'],
    container: [`PRETTY_NAME="${ALPINE}"`],
    vm: [`PRETTY_NAME="${ALPINE}"`],
    isShared: false,
    words: 'Both brought their own files. So a container can say "Alpine" on a Debian server, although the kernel is from Debian.',
  },
  programs: {
    command: 'ps',
    server: ['1 systemd', '2 kthreadd', '... and 122 more'],
    container: ['1 ps'],
    vm: ['1 /sbin/init', '2 [kthreadd]', '... and 81 more'],
    isShared: false,
    words: 'The container has only what you started, and here this is "ps" itself. The VM started a whole system before it could answer.',
  },
  memory: {
    command: 'grep MemTotal /proc/meminfo',
    server: ['MemTotal:        2020656 kB'],
    container: ['MemTotal:        2020656 kB'],
    vm: ['MemTotal:         478172 kB'],
    isShared: true,
    words: 'The VM has the 512 MB that we gave it. The container shows the memory of the whole server, although its limit was 256 MB.',
  },
};

const ask = (label: string, question: Question) => ({ label, on: (state: { question: Question }) => state.question === question, tap: () => ({ question }) });

const sameQuestion = seeIt<{ question: Question }>({
  kind: 'Switch',
  title: 'The same Linux, once as a container and once as a VM',
  start: { question: 'kernel' },
  draw: ({ question }) => {
    const { command, server, container, vm, isShared } = ANSWERS[question];
    const show = (answer: string[], isFromServer: boolean) => lines(...answer.map((text) => ({ text, ...(isFromServer && { look: 'topic' as const }) })));
    return parts(
      part('You ask everywhere', lines(`$ ${command}`)),
      part('The server, with Debian', show(server, isShared)),
      part('Alpine in a container on it', show(container, isShared)),
      part('Alpine in a VM on it', show(vm, false)),
    );
  },
  words: ({ question }) => ANSWERS[question].words,
  controls: [{ ask: 'What do you want to know?', choose: [ask('Which kernel?', 'kernel'), ask('Which Linux?', 'files'), ask('What is running?', 'programs'), ask('How much memory?', 'memory')] }],
});

export const drawings = { 'same-question': sameQuestion };
