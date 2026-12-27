// The drawings of the Docker lesson.
//
// The idea of "See it": a change in your code reaches a running container only through
// a new image and a new container. Nothing in this chain updates by itself.
//
// "How it works" plays docker run, step by step.
// "One level deeper" has a small copy of the build: which lines of the Dockerfile are new after a change?

import { html, type Html } from '../../../../site/html.ts';
import { arrow, box, column, group, part, parts, row, seeIt, sequence } from '../../../../site/viz/kit.ts';

// --- See it: from your code to a container -----------------------------------

type Container = { name: string; version: number };

type State = {
  /** The version of the code in your folder. */
  code: number;
  /** The version inside the newest image. */
  image: number;
  containers: Container[];
  /** What happened last. It gets the accent colour and the words. */
  last: 'start' | 'change' | 'change-again' | 'build' | 'nothing-new' | 'run' | 'full' | 'remove' | 'empty';
};

/** The drawing has room for three containers. Each one keeps its name until it is removed. */
const NAMES = ['A', 'B', 'C'];

const isOld = (state: State) => (container: Container) => container.version < state.image;

function draw(state: State) {
  const { code, image, containers, last } = state;
  // An older image stays. The drawing shows the one before the newest, and every one that a container still uses.
  const older = new Set([image - 1, ...containers.map((container) => container.version)]);
  const olderImages = [...older].filter((version) => version > 0 && version < image).sort((a, b) => a - b);

  return column(
    part(
      'Your folder',
      group(
        box({ label: 'Dockerfile', note: 'the steps' }),
        box({ label: 'Your code', note: `version ${code}`, look: last === 'change' || last === 'change-again' ? 'now' : 'quiet', key: 'code' }),
      ),
    ),
    arrow('docker build', last === 'build' ? 'now' : 'quiet'),
    part(
      olderImages.length > 0 ? 'Images' : 'Image',
      group(
        ...olderImages.map((version) => box({ label: `order-service:${version}`, note: 'an older one', key: `image-${version}` })),
        box({
          label: `order-service:${image}`,
          note: 'Node.js, packages, code',
          look: last === 'build' || last === 'nothing-new' ? 'now' : 'topic',
          key: `image-${image}`,
          from: 'code',
        }),
      ),
    ),
    arrow('docker run', last === 'run' ? 'now' : 'quiet'),
    part(
      'Containers',
      group(
        ...NAMES.map((name) => {
          const container = containers.find((item) => item.name === name);
          if (!container) return box({ label: name, note: 'empty', look: 'dashed' });
          const isNewest = last === 'run' && containers.at(-1) === container;
          return box({ label: name, note: `version ${container.version}`, look: isNewest ? 'now' : 'topic', key: `container-${name}`, from: `image-${container.version}` });
        }),
      ),
    ),
  );
}

function words(state: State): string {
  const { code, image, containers, last } = state;
  const newest = containers.at(-1);
  switch (last) {
    case 'start':
      return 'Container A runs version 1 of the order service. Change the code, and watch which boxes stay the same.';
    case 'change':
      return `Only your folder has version ${code}. The image and the containers do not know about it yet.`;
    case 'change-again':
      return `You changed the code once more. Version ${code} is still only in your folder. Build an image to pack it.`;
    case 'build':
      return containers.some(isOld(state))
        ? `Docker packed version ${image} into a new image. The containers that were running still use an older one.`
        : `Docker packed version ${image} into a new image. No container runs it yet.`;
    case 'nothing-new':
      return 'Nothing changed since the last build. So Docker takes its work from last time, and you get the same image again.';
    case 'run':
      if (image < code) return `Container ${newest!.name} starts with version ${image}, because that is what the image holds. For version ${code} you must build first.`;
      return containers.some(isOld(state))
        ? `Container ${newest!.name} runs version ${image}. An older container next to it still runs its old version, until you remove it.`
        : `Container ${newest!.name} runs version ${image}. It is a fresh copy, started from the image.`;
    case 'full':
      return 'This drawing has room for three containers. Remove one first.';
    case 'remove':
      return 'The oldest container is gone, with every file it made. The image is still there, so you can start a new container at any time.';
    case 'empty':
      return 'There is no container to remove. Run one from the image.';
  }
}

export default seeIt<State>({
  kind: 'Build it',
  title: 'Bring a new version to your guests',
  start: { code: 1, image: 1, containers: [{ name: 'A', version: 1 }], last: 'start' },
  draw,
  words,
  controls: [
    {
      label: 'Change the code',
      tap: (state) => (state.code === state.image ? { ...state, code: state.code + 1, last: 'change' } : { ...state, last: 'change-again' }),
    },
    {
      label: 'Build an image',
      tap: (state) => ({ ...state, image: state.code, last: state.code === state.image ? 'nothing-new' : 'build' }),
    },
    {
      label: 'Run a container',
      tap: (state) => {
        const name = NAMES.find((item) => !state.containers.some((container) => container.name === item));
        if (!name) return { ...state, last: 'full' };
        return { ...state, containers: [...state.containers, { name, version: state.image }], last: 'run' };
      },
    },
    {
      label: 'Remove the oldest',
      tap: (state) => ({ ...state, containers: state.containers.slice(1), last: state.containers.length > 0 ? 'remove' : 'empty' }),
    },
  ],
});

// --- One level deeper: which lines are new? ----------------------------------

type Change = 'server.js' | 'README.md' | 'package.json' | 'Node.js';
type Order = 'packages first' | 'everything first';

/** A line of the Dockerfile: what it reads, and how many kB its layer has on the way to the server. */
type Line = { text: string; reads: Change[]; kB: number };

const FIRST: Line[] = [
  { text: 'FROM node:26-slim', reads: ['Node.js'], kB: 87_185 },
  { text: 'WORKDIR /app', reads: [], kB: 0.1 },
];
const INSTALL: Line = { text: 'RUN npm ci --omit=dev', reads: [], kB: 2017 };
const EVERYTHING: Change[] = ['server.js', 'README.md', 'package.json'];

/** Both ways to write the Dockerfile. USER and CMD only change settings, so they have no layer and are not here. */
const DOCKERFILES: Record<Order, Line[]> = {
  'packages first': [
    ...FIRST,
    { text: 'COPY package.json package-lock.json ./', reads: ['package.json'], kB: 7.6 },
    INSTALL,
    { text: 'COPY . .', reads: EVERYTHING, kB: 0.7 },
  ],
  'everything first': [...FIRST, { text: 'COPY . .', reads: EVERYTHING, kB: 8 }, INSTALL],
};

const size = (kB: number): string => (kB < 1000 ? `${kB < 10 ? kB.toFixed(1) : Math.round(kB)} kB` : `${kB < 10_000 ? (kB / 1000).toFixed(1) : Math.round(kB / 1000)} MB`);
const weight = (all: Line[]): number => all.reduce((sum, { kB }) => sum + kB, 0);

/** The rule of Docker: the first line with a new input is new, and so is every line after it. */
const firstNew = (all: Line[], change: Change): number => all.findIndex(({ reads }) => reads.includes(change));

const CACHE_WORDS: Record<Order, Record<Change, string>> = {
  'packages first': {
    'server.js': 'Only the last line copies your code, so only this line is new. The server needs less than 1 kB.',
    'README.md': 'No program reads this file, but Docker does not know that. For the last line, it is a new input like any other.',
    'package.json': 'The list of packages is new, so npm must install them again. Your code comes later, so its layer is new as well.',
    'Node.js': 'A newer Node.js changes the first line, so nothing old is left. This is right, because all the rest stands on it.',
  },
  'everything first': {
    'server.js': 'You changed one letter in your code, and npm installs all 65 packages again. Its own line is the same, but the line before it is new.',
    'README.md': 'You changed one sentence in the README, and npm installs all 65 packages again. It does not even read this file.',
    'package.json': 'Here the work is needed, because the packages are different. So this order is only bad when something else changed.',
    'Node.js': 'A newer Node.js changes the first line. Then the order of the other lines does not matter.',
  },
};

const cache = seeIt<{ change: Change; order: Order }>({
  kind: 'Switch',
  title: 'One change: which lines are new?',
  start: { change: 'server.js', order: 'packages first' },
  draw: ({ change, order }) => {
    const all = DOCKERFILES[order];
    const from = firstNew(all, change);
    return parts(
      part(
        'The Dockerfile, at the next build',
        html`<div class="v-build">${all.map(({ text }, index) => html`<div class="v-line${index >= from && ' v-new'}"><span class="v-code">${text}</span><span>${index < from ? 'CACHED' : index === from ? `new, because of ${change}` : 'new, because of the line before'}</span></div>`)}</div>`,
      ),
      part('The server must download', html`<p class="v-size">${size(weight(all.slice(from)))} <span>of ${size(weight(all))}</span></p>`),
    );
  },
  words: ({ change, order }) => CACHE_WORDS[order][change],
  controls: [
    {
      ask: 'What did you change?',
      choose: (['server.js', 'README.md', 'package.json', 'Node.js'] as const).map((change) => ({ label: change, tap: (state) => ({ ...state, change }), on: (state) => state.change === change })),
    },
    {
      ask: 'The order of the lines',
      choose: ([['Packages first', 'packages first'], ['Everything first', 'everything first']] as const).map(([label, order]) => ({ label, tap: (state) => ({ ...state, order }), on: (state) => state.order === order })),
    },
  ],
});

// --- How it works: docker run, step by step ----------------------------------

type Place = 'empty' | 'layer' | 'runs' | 'gone';

/** One moment on the server. "now" is the one thing that happens in this step. */
type Moment = { hasImage: boolean; a: Place; b: Place; now?: 'image' | 'layer' | 'program' | 'second' };

/** The three groups of layers in our image, with the newest on top. */
const LAYERS = ['Your code', 'Packages', 'Node.js and a small Linux'];

/** An empty place has the same boxes inside, so nothing moves when they get filled. */
function drawContainer(name: string, place: Place, now?: 'layer' | 'program' | 'all'): Html {
  const empty = (label: string): Html => box({ label, look: 'dashed' });
  if (place === 'empty') return box({ label: name, look: 'dashed', inside: [empty('program'), empty('layer')] });
  if (place === 'gone') return box({ label: name, look: 'dashed', inside: [box({ label: 'stopped', look: 'now' }), box({ label: 'deleted', look: 'now' })] });
  const program = place === 'runs' ? box({ label: 'server.js', look: now === 'program' || now === 'all' ? 'now' : 'quiet' }) : empty('program');
  return box({ label: name, inside: [program, box({ label: 'its layer', look: now === 'layer' || now === 'all' ? 'now' : 'quiet' })] });
}

const drawServer = ({ hasImage, a, b, now }: Moment): Html =>
  parts(
    part(
      'The containers on the server',
      row(
        drawContainer('Container A', a, now === 'layer' || now === 'program' ? now : undefined),
        drawContainer('Container B', b, now === 'second' ? 'all' : undefined),
      ),
    ),
    part(
      'The images on the server',
      hasImage
        ? box({ label: 'order-service:1', note: 'read only', look: now === 'image' ? 'now' : 'topic', key: 'image', from: 'registry', inside: LAYERS.map((label) => box({ label })) })
        : box({ label: 'order-service:1', note: 'not there yet', look: 'now', inside: LAYERS.map((label) => box({ label, look: 'dashed' })) }),
    ),
    part('The registry', box({ label: 'order-service:1', key: 'registry' })),
  );

const run = sequence({
  title: 'What docker run does',
  steps: [
    {
      name: 'Docker looks for the image',
      drawing: drawServer({ hasImage: false, a: 'empty', b: 'empty' }),
      words: 'You type docker run on the server. The image is not there yet, so Docker asks the registry for it.',
    },
    {
      name: 'The layers arrive',
      drawing: drawServer({ hasImage: true, a: 'empty', b: 'empty', now: 'image' }),
      words: 'Docker downloads the layers that the server does not have. For the next container, it can leave out this step.',
    },
    {
      name: 'One empty layer on top',
      drawing: drawServer({ hasImage: true, a: 'layer', b: 'empty', now: 'layer' }),
      words: 'Nobody may write into the image. So container A gets an empty layer of its own, for every file that the app writes.',
    },
    {
      name: 'Your program starts',
      drawing: drawServer({ hasImage: true, a: 'runs', b: 'empty', now: 'program' }),
      words: 'Linux starts node server.js as a normal process, with walls around it. It sees the files of the image and of its own layer, and no others.',
    },
    {
      name: 'You start a second container',
      drawing: drawServer({ hasImage: true, a: 'runs', b: 'runs', now: 'second' }),
      words: 'The image is there already, so this took 0.2 seconds on our server. Both containers read the same layers, and nothing is copied.',
    },
    {
      name: 'You remove container A',
      drawing: drawServer({ hasImage: true, a: 'gone', b: 'runs' }),
      words: 'docker rm also deletes the layer of A, with every file in it. The image and container B do not notice it.',
    },
  ],
});

// --- The drawings in the text ------------------------------------------------

export const drawings = { run, cache };
